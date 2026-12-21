// ---------------------------------------------------------------------------
// editors.ts — full-screen terminal apps: nano (friendly editor), vim (modal,
// survival subset) and top (process watcher). Each consumes raw keystrokes and
// repaints the screen; InteractiveShell hosts them while they're open.
// ---------------------------------------------------------------------------

import { joinPath, permOf } from './fs'
import { ShellSession } from './shell'

export interface App {
  feed(data: string): void
  done: boolean
  /** true when the app painted a full screen and needs clear-on-exit */
  fullscreen: boolean
}

const CLEAR = '\x1b[2J\x1b[H'

function paint(sess: ShellSession, body: string, cursorRow: number, cursorCol: number): string {
  const out =
    CLEAR +
    body +
    `\x1b[${cursorRow + 1};${cursorCol + 1}H`
  void sess
  return out
}

// ---- nano -------------------------------------------------------------------

export class NanoApp implements App {
  done = false
  fullscreen = true
  private lines: string[]
  private cy = 0
  private cx = 0
  private modified = false
  private asking: 'none' | 'save' = 'none'
  private status = ''
  private wrote = false
  private scroll = 0
  // Ctrl+K cutbuffer: consecutive cuts accumulate (real nano behavior), so a
  // multi-line strip can be Ctrl+U'd back in one go. Any other key breaks the streak.
  private cutBuf: string[] = []
  private lastWasCut = false

  constructor(
    private sess: ShellSession,
    private path: string,
    private user: string,
    initialContent: string,
  ) {
    this.lines = initialContent === '' ? [''] : initialContent.split('\n')
  }

  private abs(): string {
    const p = this.path
    if (p.startsWith('/')) return p
    if (p.startsWith('~')) return p === '~' ? this.sess.env.HOME : this.sess.env.HOME + p.slice(1)
    return joinPath(this.sess.cwd, p)
  }

  private write(): boolean {
    const node = this.sess.fs.tryGet(this.abs(), this.user)
    if (node && !permOf(node, this.user).w) {
      this.status = `[ Permission denied — file is read-only ]`
      return false
    }
    try {
      this.sess.fs.createFile(this.abs(), this.lines.join('\n'), { user: this.user })
      this.modified = false
      this.wrote = true
      this.status = `[ Wrote ${this.lines.length} lines ]`
      return true
    } catch (e) {
      this.status = `[ ${(e as Error).message} ]`
      return false
    }
  }

  feed(data: string): void {
    if (this.asking === 'save') {
      const k = data.toLowerCase()
      if (k === 'y') {
        if (this.write()) this.done = true
        else this.asking = 'none'
      } else if (k === 'n') {
        this.done = true
      }
      return
    }
    // any keystroke other than another Ctrl+K starts a fresh cutbuffer
    if (!data.includes('\x0b')) this.lastWasCut = false
    // consume escape sequences first
    const m = /^(\x1b\[)([A-D])/.exec(data)
    if (m) {
      if (m[2] === 'A' && this.cy > 0) this.cy--
      if (m[2] === 'B' && this.cy < this.lines.length - 1) this.cy++
      if (m[2] === 'C') this.cx = Math.min(this.cx + 1, this.lines[this.cy].length)
      if (m[2] === 'D') this.cx = Math.max(0, this.cx - 1)
      return
    }
    for (const ch of data) {
      if (ch === '\r') {
        const rest = this.lines[this.cy].slice(this.cx)
        this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx)
        this.lines.splice(this.cy + 1, 0, rest)
        this.cy++
        this.cx = 0
        this.modified = true
      } else if (ch === '\x7f') {
        if (this.cx > 0) {
          this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx - 1) + this.lines[this.cy].slice(this.cx)
          this.cx--
          this.modified = true
        } else if (this.cy > 0) {
          this.cx = this.lines[this.cy - 1].length
          this.lines[this.cy - 1] += this.lines[this.cy]
          this.lines.splice(this.cy, 1)
          this.cy--
          this.modified = true
        }
      } else if (ch === '\x0b') {
        // Ctrl+K cut the whole line under the cursor
        if (!this.lastWasCut) this.cutBuf = []
        this.lastWasCut = true
        this.cutBuf.push(this.lines[this.cy])
        this.lines.splice(this.cy, 1)
        if (this.lines.length === 0) this.lines = ['']
        if (this.cy > this.lines.length - 1) this.cy = this.lines.length - 1
        this.cx = Math.min(this.cx, this.lines[this.cy].length)
        this.modified = true
        return
      } else if (ch === '\x15') {
        // Ctrl+U uncut: paste the cut lines back in above the cursor line
        if (this.cutBuf.length > 0) {
          this.lines.splice(this.cy, 0, ...this.cutBuf)
          this.cutBuf = []
          this.lastWasCut = false
          this.modified = true
        }
        return
      } else if (ch === '\x18') {
        // Ctrl+X
        if (this.modified && !this.wrote) {
          this.asking = 'save'
          this.status = 'Save modified buffer?  Y = yes, N = no'
        } else {
          this.done = true
        }
        return
      } else if (ch === '\x0f') {
        // Ctrl+O write out
        this.write()
        return
      } else if (ch >= ' ') {
        this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx) + ch + this.lines[this.cy].slice(this.cx)
        this.cx++
        this.modified = true
      }
    }
  }

  render(): string {
    // screen budget: 1 header + `rows` buffer lines + 1 hints + 1 status.
    // The joined screen must NEVER end in a newline — a trailing \r\n scrolls
    // the whole TUI one line up and the header/text drift out of view.
    const rows = Math.max(1, this.sess.rows - 3)
    if (this.cy < this.scroll) this.scroll = this.cy
    if (this.cy >= this.scroll + rows) this.scroll = this.cy - rows + 1
    const header = `  GNU nano (TakoShell edition) — ${this.path}${this.modified ? '  [modified]' : ''}`
    const shown = this.lines
      .slice(this.scroll, this.scroll + rows)
      .map((l) => l || '')
    const pad = new Array<string>(Math.max(0, rows - shown.length)).fill('')
    const hints = '\x1b[2m^O Write Out   ^X Exit   ^K Cut line   (arrows move, Enter newline)\x1b[0m'
    const status = this.status ? `\x1b[1;33m${this.status}\x1b[0m` : ''
    const viewRow = this.cy - this.scroll
    const screen = [header, ...shown, ...pad, hints, status].join('\r\n')
    // buffer line k sits at screen row k+2 (header above it), 1-indexed cols
    return paint(this.sess, screen, viewRow + 1, this.cx)
  }
}

// ---- vim (survival subset) -----------------------------------------------------

export class VimApp implements App {
  done = false
  fullscreen = true
  private lines: string[]
  private cy = 0
  private cx = 0
  private modified = false
  private mode: 'normal' | 'insert' = 'normal'
  private pending = '' // for dd / gg
  private cmdline: string | null = null
  private status = ''
  private scroll = 0
  private everSaved = false

  constructor(
    private sess: ShellSession,
    private path: string,
    private user: string,
    initialContent: string,
  ) {
    this.lines = initialContent === '' ? [''] : initialContent.split('\n')
  }

  private abs(): string {
    const p = this.path
    if (p.startsWith('/')) return p
    if (p.startsWith('~')) return p === '~' ? this.sess.env.HOME : this.sess.env.HOME + p.slice(1)
    return joinPath(this.sess.cwd, p)
  }

  private write(): void {
    try {
      this.sess.fs.createFile(this.abs(), this.lines.join('\n'), { user: this.user })
      this.modified = false
      this.everSaved = true
      this.status = `"${this.path}" ${this.lines.length}L written`
    } catch (e) {
      this.status = `E212: ${(e as Error).message}`
    }
  }

  private runCmdline(cmd: string): void {
    const c = cmd.trim()
    if (c === 'wq' || c === 'w' || c === 'x') {
      this.write()
      if (c !== 'w') this.done = true
    } else if (c === 'q!') {
      this.done = true
    } else if (c === 'q') {
      if (this.modified) this.status = 'E37: No write since last change (use :q! to quit without saving)'
      else this.done = true
    } else if (c !== '') {
      this.status = `E492: Not an editor command: ${c}`
    }
  }

  feed(data: string): void {
    // cmdline mode first
    if (this.cmdline !== null) {
      for (const ch of data) {
        if (ch === '\r') {
          const cmd = this.cmdline.slice(1)
          this.cmdline = null
          this.runCmdline(cmd)
          return
        }
        if (ch === '\x1b') {
          this.cmdline = null
          return
        }
        if (ch === '\x7f') {
          this.cmdline = this.cmdline.slice(0, -1)
          if (this.cmdline === '') this.cmdline = null
          return
        }
        if (ch >= ' ') this.cmdline += ch
      }
      return
    }

    const m = /^(\x1b\[)([ABCD])/.exec(data)
    if (m && this.mode === 'normal') {
      if (m[2] === 'A') this.cy = Math.max(0, this.cy - 1)
      if (m[2] === 'B') this.cy = Math.min(this.lines.length - 1, this.cy + 1)
      if (m[2] === 'C') this.cx = Math.min(this.cx + 1, Math.max(0, this.lines[this.cy].length - 1))
      if (m[2] === 'D') this.cx = Math.max(0, this.cx - 1)
      return
    }

    for (const ch of data) {
      if (this.mode === 'insert') {
        if (ch === '\x1b') {
          this.mode = 'normal'
          this.cx = Math.max(0, this.cx - 1)
          continue
        }
        if (ch === '\r') {
          const rest = this.lines[this.cy].slice(this.cx)
          this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx)
          this.lines.splice(this.cy + 1, 0, rest)
          this.cy++
          this.cx = 0
          this.modified = true
          continue
        }
        if (ch === '\x7f') {
          if (this.cx > 0) {
            this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx - 1) + this.lines[this.cy].slice(this.cx)
            this.cx--
            this.modified = true
          }
          continue
        }
        if (ch >= ' ') {
          this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx) + ch + this.lines[this.cy].slice(this.cx)
          this.cx++
          this.modified = true
        }
        continue
      }

      // NORMAL mode
      if (ch === '\x1b') continue
      const key = this.pending + ch
      this.pending = ''
      if (key === 'h') this.cx = Math.max(0, this.cx - 1)
      else if (key === 'l') this.cx = Math.min(this.cx + 1, Math.max(0, this.lines[this.cy].length - 1))
      else if (key === 'j') this.cy = Math.min(this.lines.length - 1, this.cy + 1)
      else if (key === 'k') this.cy = Math.max(0, this.cy - 1)
      else if (key === '0') this.cx = 0
      else if (key === '$') this.cx = Math.max(0, this.lines[this.cy].length - 1)
      else if (key === 'G') {
        this.cy = this.lines.length - 1
        this.cx = 0
      } else if (key === 'g') {
        this.pending = 'g'
      } else if (key === 'gg') {
        this.cy = 0
        this.cx = 0
      } else if (key === 'x') {
        this.lines[this.cy] = this.lines[this.cy].slice(0, this.cx) + this.lines[this.cy].slice(this.cx + 1)
        this.cx = Math.min(this.cx, Math.max(0, this.lines[this.cy].length - 1))
        this.modified = true
      } else if (key === 'd') {
        this.pending = 'd'
      } else if (key === 'dd') {
        this.lines.splice(this.cy, 1)
        if (this.lines.length === 0) this.lines = ['']
        this.cy = Math.min(this.cy, this.lines.length - 1)
        this.cx = 0
        this.modified = true
      } else if (key === 'i') {
        this.mode = 'insert'
      } else if (key === 'a') {
        this.cx = Math.min(this.cx + 1, this.lines[this.cy].length)
        this.mode = 'insert'
      } else if (key === 'o') {
        this.lines.splice(this.cy + 1, 0, '')
        this.cy++
        this.cx = 0
        this.mode = 'insert'
        this.modified = true
      } else if (ch === ':') {
        this.cmdline = ':'
      }
      this.cx = Math.min(this.cx, Math.max(0, this.lines[this.cy].length - 1))
      if (this.cx < 0) this.cx = 0
    }
  }

  render(): string {
    // screen budget: `rows` guttered buffer lines + 1 mode line + 1 hints line
    // + 1 status/cmdline line. No trailing newline — see NanoApp.render.
    const rows = Math.max(1, this.sess.rows - 3)
    if (this.cy < this.scroll) this.scroll = this.cy
    if (this.cy >= this.scroll + rows) this.scroll = this.cy - rows + 1
    const gutter = (i: number) => `${String(i + 1).padStart(3)}  `
    const shown = this.lines
      .slice(this.scroll, this.scroll + rows)
      .map((l, i) => gutter(this.scroll + i) + (l || ''))
    const pad = new Array<string>(Math.max(0, rows - shown.length)).fill('')
    const modeLabel = this.mode === 'insert' ? '\x1b[1;32m-- INSERT --\x1b[0m' : '\x1b[1;36m-- NORMAL --\x1b[0m'
    const statusLine =
      `${modeLabel}  "${this.path}"${this.modified ? ' [+]' : ''}${this.everSaved ? '' : '  [not saved yet]'}` +
      (this.cmdline !== null ? `  \x1b[1m${this.cmdline}\x1b[0m` : '')
    const hintsLine = '\x1b[2mi: type   Esc: command   :wq write & quit   :q! bail out\x1b[0m'
    const msgLine = this.status ? `\x1b[1;33m${this.status}\x1b[0m` : ''
    const viewRow = this.cy - this.scroll
    const screen = [...shown, ...pad, statusLine, hintsLine, msgLine].join('\r\n')
    // no header: buffer line k sits at screen row k+1
    return paint(this.sess, screen, viewRow, gutter(this.cy).length + this.cx)
  }
}

// ---- top ------------------------------------------------------------------------

export class TopApp implements App {
  done = false
  fullscreen = true
  /** the synthetic command line reported to game hooks when this app closes */
  exitCommand = 'q'

  constructor(private sess: ShellSession) {}

  feed(data: string): void {
    if (data === 'q' || data === 'Q' || data.includes('\x03')) this.done = true
  }

  render(): string {
    const procs = [...this.sess.systemProcs]
      .filter((p) => p.state === 'running')
      .sort((a, b) => b.cpu - a.cpu)
    const up = Math.floor((Date.now() / 1000) % 86400 / 60)
    let s = CLEAR
    s += `top — TakoShell (penguin processes only, we do not count fish)\r\n`
    s += `up ${up} min,  1 user,  load average: penguin\r\n\r\n`
    s += `  PID USER      %CPU %MEM  COMMAND\r\n`
    for (const p of procs) {
      s += `${String(p.pid).padStart(5)} ${p.user.padEnd(9)}${String(p.cpu).padStart(4)} ${String(p.mem).padStart(4)}  ${p.cmd}\r\n`
    }
    s += `\r\n\x1b[2mq quits · for real killing, use ps + kill\x1b[0m`
    return paint(this.sess, s, 0, 0) + '\x1b[?25l'
  }
}
