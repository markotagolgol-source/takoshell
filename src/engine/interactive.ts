// ---------------------------------------------------------------------------
// interactive.ts — the terminal experience layer: colored prompt, line
// editing with cursor, history navigation, tab completion, pager (man),
// Ctrl-key conveniences, and paste handling. xterm.js is the view; this is
// the brain.
// ---------------------------------------------------------------------------

import { basename, joinPath, permOf, userHome } from './fs'
import { NanoApp, TopApp, VimApp } from './editors'
import { commandNames, renderManPlain } from './commands'
import { MAN_PAGES } from './manpages'
import { ParseIncompleteError, ParseSyntaxError, parse } from './parse'
import { CommandEvent, ShellSession } from './shell'

function stripAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')
}

const CTRL = {
  A: '\x01',
  C: '\x03',
  D: '\x04',
  E: '\x05',
  K: '\x0b',
  L: '\x0c',
  U: '\x15',
  W: '\x17',
}

interface PagerState {
  title: string
  lines: string[]
  top: number
}

export interface ModeInfo {
  kind: 'shell' | 'pager' | 'app'
  label?: string
  app?: 'nano' | 'vim' | 'top' | 'other'
}

export interface InteractiveOpts {
  motd?: string[]
  onCommand?: (evt: CommandEvent) => void
  /** fired when a full-screen mode (pager/editor/top) opens or closes */
  onModeChange?: (m: ModeInfo) => void
  /** e.g. nano/vim registered by a later chapter pack */
  appIntercept?: (argv: string[]) => boolean
}

export class InteractiveShell {
  sess: ShellSession
  private opts: InteractiveOpts
  emit: (s: string) => void = () => {}
  private buf = ''
  private cursor = 0
  private histIdx: number | null = null
  private draft = ''
  private pending = ''
  private lastPrompt = ''
  private mode: 'line' | 'pager' = 'line'
  private pager: PagerState | null = null
  private executing = false
  private queue: string[] = []
  private app: { feed(data: string): void; render(): string; done: boolean; fullscreen: boolean } | null = null
  private appKind: 'nano' | 'vim' | 'top' | 'other' = 'other'
  private modeLabel = ''
  onModeChange: ((m: ModeInfo) => void) | null = null
  exitedOnce = false
  /** fired whenever the learner presses Tab (for the Tab Slasher badge) */
  onTab: (() => void) | null = null

  constructor(sess: ShellSession, opts: InteractiveOpts = {}) {
    this.sess = sess
    this.opts = opts
  }

  attach(emit: (s: string) => void) {
    this.emit = emit
    this.boot()
  }

  boot() {
    // the box is measured, not hand-drawn: the borders derive from the title,
    // so the corners can never drift apart again (they once did — the right
    // │ stuck out two columns past the ┐/┘)
    const title = 'TAKOSHELL OS 1.0 · octopus-power terminal'
    const bar = '─'.repeat(title.length + 4) // 2 spaces of padding per side
    const lines = [
      '',
      `\x1b[1;36m  ┌${bar}┐`,
      `  │  ${title}  │`,
      `  └${bar}┘\x1b[0m`,
      '',
    ]
    if (this.opts.motd?.length) {
      for (const m of this.opts.motd) lines.push('\x1b[1m' + m + '\x1b[0m')
      lines.push('')
    }
    lines.push('\x1b[2mLost? Type `help`. Curious? `man <command>`. Lazy? Tab completes.\x1b[0m')
    lines.push('')
    this.emit(lines.join('\r\n'))
    this.showPrompt()
  }

  private notifyMode(kind: ModeInfo['kind']) {
    this.onModeChange?.(
      kind === 'shell'
        ? { kind: 'shell' }
        : { kind, label: this.modeLabel, app: kind === 'app' ? this.appKind : undefined },
    )
  }

  /** Leave any full-screen mode. Works without terminal keyboard focus. */
  exitMode(): 'exited' | 'none' {
    if (this.mode === 'pager') {
      this.mode = 'line'
      this.pager = null
      this.emit('\x1b[2J\x1b[H\x1b[?25h')
      this.notifyMode('shell')
      this.showPrompt()
      return 'exited'
    }
    if (this.app) {
      if (this.appKind === 'nano') {
        this.app.feed('\x18') // Ctrl+X
        this.app.feed('n') // don't save, if asked
      } else if (this.appKind === 'vim') {
        this.app.feed('\x1b')
        this.app.feed(':q!\r')
      } else {
        this.app.feed('q')
      }
      if (this.app.done) this.closeApp()
      return 'exited'
    }
    return 'none'
  }

  setTermSize(cols: number, rows: number) {
    this.sess.cols = cols
    this.sess.rows = rows
    if (this.mode === 'pager') this.renderPager()
    // a full-screen app drawn for the old size must re-fit too (e.g. the mode
    // banner appears, the pane shrinks, and nano would keep the stale layout)
    else if (this.app) this.emit(this.app.render())
  }

  /**
   * True when Enter would do nothing but re-prompt: nothing typed, no pending
   * continuation (unclosed quote), no command executing, no full-screen app
   * open. The mission UI borrows that bare Enter as "continue to next step".
   */
  get atIdlePrompt(): boolean {
    return this.buf.trim() === '' && this.pending === '' && this.mode === 'line' && !this.app && !this.executing
  }

  private showPrompt() {
    this.lastPrompt = this.buildPrompt()
    this.emit(this.lastPrompt)
  }

  private buildPrompt(): string {
    const user = this.sess.user
    const home = userHome(user)
    let path = this.sess.cwd
    if (path === home) path = '~'
    else if (path.startsWith(home + '/')) path = '~' + path.slice(home.length)
    if (this.pending !== '') return '> '
    const host = this.sess.env.HOSTNAME || 'takoshell'
    return `\x1b[1;32m${user}@${host}\x1b[0m:\x1b[1;34m${path}\x1b[0m$ `
  }

  private promptWidth(): number {
    return stripAnsi(this.lastPrompt).length
  }

  private redrawLine() {
    this.emit(`\r\x1b[K${this.lastPrompt}${this.buf}`)
    if (this.cursor < this.buf.length) this.emit(`\x1b[${this.buf.length - this.cursor}D`)
  }

  // ---- input --------------------------------------------------------------

  feed(data: string) {
    if (this.app) {
      this.app.feed(data)
      if (this.app.done) this.closeApp()
      else this.emit(this.app.render()) // echo: repaint the editor after every key
      return
    }
    if (this.mode === 'pager') return this.feedPager(data)
    if (this.executing) {
      if (data.includes(CTRL.C)) this.interrupt()
      return
    }

    // bracketed paste or pasted newlines: queue lines, execute one at a time.
    // A bare '\r' (a real Enter keypress from xterm) also lands here — echo the
    // newline BEFORE running, exactly like the single-key path does.
    let text = data.replace(/\x1b\[200~/g, '').replace(/\x1b\[201~/g, '')
    if (text.includes('\n') || text.includes('\r')) {
      const parts = text.split(/\r?\n|\r/)
      const first = parts.shift() ?? ''
      this.queue.push(...parts.filter((p) => p.length > 0))
      if (first.length > 0) this.insertText(first)
      this.emit('\r\n')
      this.submit()
      return
    }
    this.feedKeys(text)
  }

  private feedKeys(data: string) {
    let i = 0
    while (i < data.length) {
      const ch = data[i]
      if (ch === '\x1b') {
        const m = /^(\x1b\[)([0-9;]*)([A-Za-z~])/.exec(data.slice(i))
        if (m) {
          this.escapeSeq(m[2], m[3])
          i += m[0].length
          continue
        }
        i++
        continue
      }
      if (ch === '\r') {
        this.emit('\r\n')
        this.submit()
        i++
        continue
      }
      if (ch === '\x7f') {
        this.backspace()
        i++
        continue
      }
      if (ch === '\t') {
        this.complete()
        i++
        continue
      }
      if (ch < ' ') {
        this.ctrlKey(ch)
        i++
        continue
      }
      this.insertText(ch)
      i++
    }
  }

  private insertText(s: string) {
    this.buf = this.buf.slice(0, this.cursor) + s + this.buf.slice(this.cursor)
    this.cursor += s.length
    if (this.cursor === this.buf.length) this.emit(s)
    else this.emit(s + '\x1b[K' + this.buf.slice(this.cursor) + `\x1b[${this.buf.length - this.cursor}D`)
    this.histIdx = null
  }

  private backspace() {
    if (this.cursor === 0) return
    this.buf = this.buf.slice(0, this.cursor - 1) + this.buf.slice(this.cursor)
    this.cursor--
    this.redrawLine()
  }

  private deleteAtCursor() {
    if (this.cursor >= this.buf.length) return
    this.buf = this.buf.slice(0, this.cursor) + this.buf.slice(this.cursor + 1)
    this.redrawLine()
  }

  private ctrlKey(ch: string) {
    switch (ch) {
      case CTRL.C:
        this.interrupt()
        break
      case CTRL.D:
        if (this.buf === '') {
          this.sess.exitRequested = true
          this.submit('')
        }
        break
      case CTRL.L:
        this.emit('\x1b[2J\x1b[3J\x1b[H')
        this.redrawLine()
        break
      case CTRL.A:
        this.cursor = 0
        this.emit(`\r\x1b[${this.promptWidth()}G`)
        break
      case CTRL.E:
        this.cursor = this.buf.length
        this.emit(`\r\x1b[${this.promptWidth() + this.buf.length}G`)
        break
      case CTRL.U:
        this.buf = this.buf.slice(this.cursor)
        this.cursor = 0
        this.redrawLine()
        break
      case CTRL.K:
        this.buf = this.buf.slice(0, this.cursor)
        this.redrawLine()
        break
      case CTRL.W: {
        const before = this.buf.slice(0, this.cursor)
        const m = before.match(/\S+\s*$/)
        const cut = m ? m[0].length : 0
        this.buf = before.slice(0, before.length - cut) + this.buf.slice(this.cursor)
        this.cursor -= cut
        this.redrawLine()
        break
      }
      default:
        break
    }
  }

  private escapeSeq(params: string, final: string) {
    if (final === 'A') this.historyNav(-1)
    else if (final === 'B') this.historyNav(1)
    else if (final === 'C') {
      if (this.cursor < this.buf.length) {
        this.cursor++
        this.emit('\x1b[C')
      }
    } else if (final === 'D') {
      if (this.cursor > 0) {
        this.cursor--
        this.emit('\x1b[D')
      }
    } else if (final === 'H' || (params === '1' && final === '~')) {
      this.cursor = 0
      this.emit(`\r\x1b[${this.promptWidth()}G`)
    } else if (final === 'F' || (params === '4' && final === '~')) {
      this.cursor = this.buf.length
      this.emit(`\r\x1b[${this.promptWidth() + this.buf.length}G`)
    } else if (params === '3' && final === '~') {
      this.deleteAtCursor()
    }
  }

  private historyNav(dir: -1 | 1) {
    const hist = this.sess.history
    if (hist.length === 0) return
    if (this.histIdx === null) {
      if (dir === 1) return
      this.draft = this.buf
      this.histIdx = hist.length - 1
    } else {
      this.histIdx += dir
      if (this.histIdx >= hist.length) {
        this.histIdx = null
        this.buf = this.draft
        this.cursor = this.buf.length
        this.redrawLine()
        return
      }
      if (this.histIdx < 0) this.histIdx = 0
    }
    this.buf = hist[this.histIdx]
    this.cursor = this.buf.length
    this.redrawLine()
  }

  private interrupt() {
    if (this.sess.activeCancel) {
      this.sess.activeCancel()
      this.sess.activeCancel = null
      this.sess.lastRc = 130
      return
    }
    this.buf = ''
    this.cursor = 0
    this.pending = ''
    this.sess.lastRc = 130
    this.emit('^C\r\n')
    this.showPrompt()
  }

  // ---- completion ----------------------------------------------------------

  private complete() {
    this.onTab?.()
    const before = this.buf.slice(0, this.cursor)
    const wordMatch = /(^|\s)(\S*)$/.exec(before)
    const wordStart = before.length - (wordMatch ? wordMatch[2].length : 0)
    const word = wordMatch ? wordMatch[2] : ''
    const isFirstWord = before.slice(0, wordStart).trim() === ''

    let candidates: string[] = []
    let replaceFrom = wordStart

    if (isFirstWord) {
      candidates = commandNames().filter((c) => c.startsWith(word) && c !== word)
      if (word === 'ma') {
        // prioritize man topics lightly — command names already include man
      }
    } else {
      const afterMan = before.trim().split(/\s+/)[0] === 'man'
      if (afterMan && before.trim().split(/\s+/).length === 1 && !word.includes('/')) {
        candidates = Object.keys(MAN_PAGES).filter((c) => c.startsWith(word) && c !== word)
      } else {
        const slashIdx = word.lastIndexOf('/')
        const dirPart = slashIdx === -1 ? '.' : word.slice(0, slashIdx + 1) || '/'
        const prefix = slashIdx === -1 ? word : word.slice(slashIdx + 1)
        const dirPath =
          dirPart === '.' ? this.sess.cwd : dirPart === '/' ? '/' : joinPath(this.sess.cwd, dirPart)
        const node = this.sess.fs.tryGet(dirPath, this.sess.user)
        if (node && node.kind === 'dir' && permOf(node, this.sess.user).r) {
          const showHidden = prefix.startsWith('.')
          for (const child of node.children) {
            if (!showHidden && child.name.startsWith('.')) continue
            if (child.name.startsWith(prefix)) {
              candidates.push(child.name + (child.kind === 'dir' ? '/' : ''))
            }
          }
          candidates.sort()
          replaceFrom = this.cursor - prefix.length
        }
      }
    }

    if (candidates.length === 0) return

    if (candidates.length === 1) {
      const extra = candidates[0]
      this.buf = this.buf.slice(0, replaceFrom) + extra + this.buf.slice(this.cursor)
      this.cursor = replaceFrom + extra.length
      if (!extra.endsWith('/')) {
        this.buf += ' '
        this.cursor++
      }
      this.redrawLine()
      return
    }

    // try common prefix
    let common = candidates[0]
    for (const c of candidates) {
      while (!c.startsWith(common)) common = common.slice(0, -1)
    }
    if (common.length > word.length && common.length > 0) {
      this.buf = this.buf.slice(0, replaceFrom) + common + this.buf.slice(this.cursor)
      this.cursor = replaceFrom + common.length
      this.redrawLine()
      return
    }

    // list the options like bash does
    const shown = candidates.length > 40 ? candidates.slice(0, 40) : candidates
    this.emit('\r\n' + columnsFor(shown, this.sess.cols) + '\r\n')
    this.redrawLine()
  }

  // ---- submission & execution ------------------------------------------------

  private submit(lineOverride?: string) {
    const line = lineOverride ?? this.buf
    if (!lineOverride) {
      this.buf = ''
      this.cursor = 0
    }
    this.histIdx = null

    if (line.trim() === '' && this.pending === '') {
      this.showPrompt()
      this.drainQueue()
      return
    }
    const combined = this.pending + line
    let ast
    try {
      ast = parse(combined)
    } catch (e) {
      if (e instanceof ParseIncompleteError) {
        this.pending = combined + '\n'
        this.showPrompt()
        return
      }
      if (e instanceof ParseSyntaxError) {
        this.pending = ''
        this.emit(`bash: syntax error: ${e.message}\r\n`)
        this.showPrompt()
        this.drainQueue()
        return
      }
      throw e
    }
    this.pending = ''

    // app intercepts (pager now; nano/vim later chapters)
    const firstWord = firstLiteral(ast)
    const argv = literalArgs(ast)
    // `sudo nano FILE` is a real editor too — it opens as root, so root-owned
    // files (like the ch5 website) edit fine. Other sudo targets fall through
    // to the engine's sudo wrapper below.
    const sudoPrefix = firstWord === 'sudo' && ['nano', 'vim', 'vi', 'top'].includes(argv[1])
    const prog = sudoPrefix ? (argv[1] as string) : firstWord
    const editUser = sudoPrefix ? 'root' : this.sess.user
    const arg = sudoPrefix ? (argv[2] as string) : literalArg(ast, 1)
    // full-screen apps: nano / vim / top
    if (prog === 'nano' || prog === 'vim' || prog === 'vi' || prog === 'top') {
      // report the LAUNCH like man does — mission checks (cmdRan nano FILE)
      // must tick while the editor is on screen, not only after it closes
      const reportLaunch = () => {
        if (combined.trim() !== '') this.sess.history.push(combined)
        this.opts.onCommand?.({ line: combined, rc: 0, stdout: '', stderr: '' })
      }
      if (prog === 'top') {
        reportLaunch()
        this.openApp(new TopApp(this.sess), 'top', 'top')
        this.drainQueue()
        return
      }
      if (arg) {
        const abs = arg.startsWith('/')
          ? arg
          : arg.startsWith('~')
            ? userHome(this.sess.user) + arg.slice(1)
            : joinPath(this.sess.cwd, arg)
        const node = this.sess.fs.tryGet(abs, editUser)
        const content = node && node.kind === 'file' ? node.content : ''
        // an EXISTING file needs write on the FILE only (matching the fs layer
        // and real nano) — creating a NEW file is what needs the parent dir
        const editable = !node || permOf(node, editUser).w
        if (!editable) {
          this.emit(`\r\n\x1b[31m"${arg}" is read-only for you\x1b[0m\r\n\r\n`)
          this.showPrompt()
          this.drainQueue()
          return
        }
        const app =
          prog === 'nano' ? new NanoApp(this.sess, arg, editUser, content) : new VimApp(this.sess, arg, editUser, content)
        reportLaunch()
        this.emit('\r\n')
        this.openApp(app, `${prog} ${arg}`, prog === 'nano' ? 'nano' : 'vim')
        this.drainQueue()
        return
      }
      this.emit(`\r\n${prog}: missing filename — usage: ${prog} FILE\r\n\r\n`)
      this.showPrompt()
      this.drainQueue()
      return
    }
    if (firstWord === 'man') {
      // man topics never need expansion — literal args suffice for the pager
      const topic = literalArg(ast, 1)
      if (topic && MAN_PAGES[topic]) {
        // still report the command so game hooks (badges) see it
        this.opts.onCommand?.({ line: combined, rc: 0, stdout: '', stderr: '' })
        this.enterPager(`man ${topic}`, renderManPlain(MAN_PAGES[topic], topic))
        this.drainQueue()
        return
      }
    }
    if (this.opts.appIntercept && firstWord && this.opts.appIntercept(literalArgs(ast))) {
      this.drainQueue()
      return
    }

    if (combined.trim() !== '') this.sess.history.push(combined)
    this.executeAst(ast, combined)
  }

  private makeInteractiveIo() {
    const cap: string[] = []
    const capErr: string[] = []
    return {
      io: {
        stdin: '',
        out: (s: string) => {
          this.emit(s)
          cap.push(s)
        },
        err: (s: string) => {
          this.emit(s)
          capErr.push(s)
        },
        tty: true,
        user: this.sess.user,
      } as any,
      cap,
      capErr,
    }
  }

  private executeAst(ast: any, line: string) {
    this.executing = true
    const { io, cap, capErr } = this.makeInteractiveIo()
    void this.sess
      .execNode(ast, io)
      .catch(() => 1)
      .then((rc: number) => {
        this.executing = false
        this.sess.lastRc = rc ?? 1
        this.opts.onCommand?.({
          line,
          rc: rc ?? 1,
          stdout: cap.join(''),
          stderr: capErr.join(''),
        })
        if (this.sess.exitRequested) {
          this.sess.exitRequested = false
          this.rebootAfterExit()
          return
        }
        this.showPrompt()
        this.drainQueue()
      })
  }

  private rebootAfterExit() {
    this.emit('\x1b[2mlogout\r\n\r\nThere is no leaving the island — but the shell reboots for you.\x1b[0m\r\n\r\n')
    this.boot()
    this.drainQueue()
  }

  private drainQueue() {
    if (this.executing || this.queue.length === 0) return
    const next = this.queue.shift()!
    if (next.trim() === '') {
      this.emit('\r\n')
      this.drainQueue()
      return
    }
    this.insertText(next)
    this.emit('\r\n')
    this.submit()
  }

  private appExitLine: string | null = null

  private openApp(app: { feed(data: string): void; render(): string; done: boolean; fullscreen: boolean }, exitLine?: string, kind: 'nano' | 'vim' | 'top' | 'other' = 'other') {
    this.app = app
    this.appKind = kind
    this.modeLabel = exitLine ?? ''
    this.appExitLine = exitLine ?? null
    this.notifyMode('app')
    this.emit(app.render())
  }

  private closeApp() {
    // an app may report a different closer line than its opener (top quits
    // with `q`) — checks like cmdRan ^q need THAT line, not the launch line
    const quitLine = (this.app as { exitCommand?: string } | null)?.exitCommand
    this.app = null
    this.notifyMode('shell')
    // report the app's command so mission checks (cmdRan nano FILE, etc.) fire
    const report = quitLine ?? this.appExitLine
    if (report) {
      this.opts.onCommand?.({ line: report, rc: 0, stdout: '', stderr: '' })
      this.appExitLine = null
    }
    if (this.sess.exitRequested) {
      this.sess.exitRequested = false
      this.rebootAfterExit()
      return
    }
    this.emit('\x1b[?25h\x1b[2J\x1b[H')
    this.showPrompt()
    this.drainQueue()
  }

  // ---- pager ------------------------------------------------------------------

  private enterPager(title: string, text: string) {
    this.mode = 'pager'
    this.modeLabel = title
    this.notifyMode('pager')
    this.pager = { title, lines: text.replace(/\n/g, '\r\n').split('\r\n'), top: 0 }
    this.emit('\x1b[?25l') // hide cursor
    this.renderPager()
  }

  private renderPager() {
    if (!this.pager) return
    const { lines, top, title } = this.pager
    const viewRows = Math.max(3, this.sess.rows - 2)
    const slice = lines.slice(top, top + viewRows)
    const from = top + 1
    const to = Math.min(top + viewRows, lines.length)
    this.emit(
      `\x1b[2J\x1b[H` +
        slice.join('\r\n') +
        `\r\n\x1b[2m  ${title} · lines ${from}–${to} of ${lines.length} · j/k or arrows scroll · q quits\x1b[0m\x1b[?25l`,
    )
  }

  private feedPager(data: string) {
    if (!this.pager) return
    const viewRows = Math.max(3, this.sess.rows - 2)
    if (data === 'q' || data === 'Q' || data === '\x1b' || data.includes(CTRL.C)) {
      this.mode = 'line'
      this.pager = null
      this.emit('\x1b[2J\x1b[H\x1b[?25h')
      this.notifyMode('shell')
      this.showPrompt()
      return
    }
    if (data === 'j' || data.includes('\x1b[B') || data === ' ') {
      this.pager.top = Math.min(this.pager.top + 1, Math.max(0, this.pager.lines.length - viewRows))
      this.renderPager()
    } else if (data === 'k' || data.includes('\x1b[A')) {
      this.pager.top = Math.max(0, this.pager.top - 1)
      this.renderPager()
    }
  }
}

function firstLiteral(ast: any): string | null {
  if (!ast) return null
  if (ast.type === 'simple' && ast.words.length > 0) {
    const p = ast.words[0].parts[0]
    return p && p.t === 'lit' ? p.v : null
  }
  return null
}

/** Literal (unexpanded) argument n of a simple command, for pre-dispatch checks. */
function literalArg(ast: any, n: number): string | null {
  if (!ast || ast.type !== 'simple') return null
  const w = ast.words[n]
  if (!w) return null
  return w.parts.every((p: any) => p.t === 'lit')
    ? w.parts.map((p: any) => p.v).join('')
    : null
}

function literalArgs(ast: any): string[] {
  if (!ast || ast.type !== 'simple') return []
  return ast.words.map((w: any) =>
    w.parts.every((p: any) => p.t === 'lit')
      ? w.parts.map((p: any) => p.v).join('')
      : '',
  )
}

function columnsFor(items: string[], cols: number): string {
  const width = Math.max(...items.map((i) => i.length)) + 2
  const perRow = Math.max(1, Math.floor(cols / width))
  let text = ''
  for (let i = 0; i < items.length; i += perRow) {
    text +=
      items
        .slice(i, i + perRow)
        .map((s) => s + ' '.repeat(Math.max(1, width - s.length)))
        .join('')
        .trimEnd() + '\r\n'
  }
  return text.trimEnd()
}

// re-export for UI convenience
export { basename, joinPath, permOf }
