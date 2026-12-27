// ---------------------------------------------------------------------------
// shell.ts — the shell: variable/glob expansion, AST execution, job control,
// plus the interactive layer (prompt, line editing, history, tab completion,
// pager mode). Tests drive ShellSession directly; the UI drives InteractiveShell.
// ---------------------------------------------------------------------------

import {
  Fs,
  FsError,
  expandTilde,
  joinPath,
  parentPath,
  permOf,
  userHome,
  basename,
  USERS,
} from './fs'
import { expandGlob, hasWild } from './glob'
import {
  AstNode,
  ParseIncompleteError,
  ParseSyntaxError,
  parse,
  Word,
} from './parse'
import { COMMANDS, CmdCtx } from './commands'
import { GitRepo, GhRepo, emptyGithub, newRepo } from './gitcore'

export class CmdError extends Error {
  rc: number
  constructor(message: string, rc = 1) {
    super(message)
    this.rc = rc
  }
}

export interface Io {
  stdin: string
  out: (s: string) => void
  err: (s: string) => void
  tty: boolean
  user: string
}

export interface CommandEvent {
  line: string
  rc: number
  stdout: string
  stderr: string
}

interface Job {
  id: number
  pid: number
  cmdline: string
  state: 'running' | 'done' | 'killed'
  timer: ReturnType<typeof setTimeout>
  resolve?: () => void
  rc?: number
}

interface Frame {
  name: string
  args: string[]
  vars: Record<string, string>
}

/** A (simulated) system process, for ps/top/kill lessons and scenarios. */
export interface SysProc {
  pid: number
  user: string
  cmd: string
  cpu: number
  mem: number
  state: 'running' | 'killed'
}

/** What `df` reports while a mission is loaded. `used` is computed live:
 *  baselineMb + the island's declared file sizes, so cleaning the hog
 *  actually lets the disk breathe. Absent = the default big island disk. */
export interface DiskSpec {
  totalMb: number
  baselineMb: number
}

const MAX_WHILE_ITERS = 5000

export class ShellSession {
  fs: Fs
  cwd = userHome('tako')
  user = 'tako'
  env: Record<string, string> = {}
  vars: Record<string, string> = {}
  exportedVars = new Set<string>()
  lastRc = 0
  history: string[] = []
  jobs: Job[] = []
  cols = 80
  rows = 24
  pidCounter = 1000
  sudoLectureShown = false
  exitRequested = false
  activeCancel: (() => void) | null = null
  /** packages installed via the simulated apt (chapter 7) */
  installedPkgs: string[] = []
  /** simulated ufw firewall state (networking & security course) */
  fwEnabled = false
  /** canonical rule strings, e.g. "allow 22/tcp", "deny from 203.0.113.66" */
  fwRules: string[] = []
  /** files copied to simulated remote machines via scp: host -> name -> content */
  remoteFiles: Record<string, Record<string, string>> = {}
  /** hosts where ssh-copy-id installed our public key */
  sshKeyAuth: Record<string, boolean> = {}
  /** simulated systemd units, e.g. nginx/sshd: active + enabled-on-boot */
  services: Record<string, { active: boolean; enabled: boolean }> = {}
  /** ssh -L local forwards: local port -> remote host:port */
  tunnels: Record<string, { host: string; port: string }> = {}
  /** the user's crontab (crontab - / FILE) */
  crontab = ''
  /** df sizes the mission declares (scenario disks); mission-static, so it is
   *  re-applied on every mount instead of living in the snapshot */
  disk: DiskSpec | null = null
  /** apt upgrade ran once this session (the catalog is "up to date" after) */
  aptUpgraded = false
  /** simulated git repositories, keyed by their absolute root (git course) */
  repos: Record<string, GitRepo> = {}
  /** repositories hosted on the simulated github, keyed 'owner/name' */
  github: Record<string, GhRepo> = emptyGithub()
  /** gh CLI has completed its (simulated) login */
  ghAuthed = false
  /** fake system processes (chapter 6); missions may seed their own */
  systemProcs: SysProc[] = [
    { pid: 1, user: 'root', cmd: '/sbin/init', cpu: 0.1, mem: 12, state: 'running' },
    { pid: 118, user: 'root', cmd: '/usr/sbin/sshd', cpu: 0.0, mem: 8, state: 'running' },
    { pid: 233, user: 'root', cmd: '/usr/sbin/fishd', cpu: 0.3, mem: 22, state: 'running' },
    { pid: 412, user: 'www-data', cmd: 'nginx: worker process', cpu: 0.7, mem: 41, state: 'running' },
    { pid: 555, user: 'tako', cmd: '-bash', cpu: 0.0, mem: 6, state: 'running' },
  ]
  private frames: Frame[] = []

  constructor(fs?: Fs) {
    this.fs = fs ?? new Fs()
    this.env = {
      HOME: userHome('tako'),
      USER: 'tako',
      SHELL: '/bin/takoshell',
      PATH: '/usr/local/bin:/usr/bin:/bin',
      HOSTNAME: 'takoshell',
      TERM: 'xterm-256color',
      LANG: 'en_US.UTF-8',
    }
  }

  // ---- state (de)hydration for mid-mission resume ------------------------

  serializeState(): string {
    return JSON.stringify({
      vm: this.fs.serialize(),
      cwd: this.cwd,
      env: this.env,
      vars: this.vars,
      exported: [...this.exportedVars],
      history: this.history.slice(-200),
      lastRc: this.lastRc,
      sudo: this.sudoLectureShown,
      pkgs: this.installedPkgs,
      procs: this.systemProcs,
      fw: { enabled: this.fwEnabled, rules: this.fwRules },
      remote: this.remoteFiles,
      keyauth: this.sshKeyAuth,
      services: this.services,
      tunnels: this.tunnels,
      crontab: this.crontab,
      aptUpgraded: this.aptUpgraded,
      repos: this.repos,
      github: this.github,
      ghAuthed: this.ghAuthed,
    })
  }

  static restoreState(json: string): ShellSession {
    const s = JSON.parse(json)
    const sess = new ShellSession(Fs.hydrate(s.vm))
    sess.cwd = s.cwd
    sess.env = s.env
    sess.vars = s.vars
    sess.exportedVars = new Set(s.exported)
    sess.history = s.history ?? []
    sess.lastRc = s.lastRc ?? 0
    sess.sudoLectureShown = s.sudo ?? false
    sess.installedPkgs = s.pkgs ?? []
    sess.systemProcs = s.procs ?? sess.systemProcs
    sess.fwEnabled = s.fw?.enabled ?? false
    sess.fwRules = s.fw?.rules ?? []
    sess.remoteFiles = s.remote ?? {}
    sess.sshKeyAuth = s.keyauth ?? {}
    sess.services = s.services ?? {}
    sess.tunnels = s.tunnels ?? {}
    sess.crontab = s.crontab ?? ''
    sess.aptUpgraded = s.aptUpgraded ?? false
    sess.repos = s.repos ?? {}
    sess.github = s.github ?? emptyGithub()
    sess.ghAuthed = s.ghAuthed ?? false
    return sess
  }

  // ---- variables ----------------------------------------------------------

  lookupVar(name: string): string {
    if (name === '?') return String(this.lastRc)
    if (name === '!') return this.jobs.length ? String(this.jobs[this.jobs.length - 1].pid) : ''
    if (name === '$') return String(this.pidCounter)
    if (name === '#') return String(this.frames.length ? this.frames[this.frames.length - 1].args.length - 1 : 0)
    if (name === 'RANDOM') return String(Math.floor(Math.random() * 32768))
    if (/^[0-9]+$/.test(name)) {
      const frame = this.frames[this.frames.length - 1]
      if (!frame) return ''
      const idx = parseInt(name, 10)
      return frame.args[idx] ?? ''
    }
    if (name === '0') return this.frames.length ? this.frames[this.frames.length - 1].name : 'takoshell'
    const frame = this.frames[this.frames.length - 1]
    if (frame && name in frame.vars) return frame.vars[name]
    if (name in this.vars) return this.vars[name]
    if (this.exportedVars.has(name) && name in this.env) return this.env[name]
    if (name in this.env) return this.env[name]
    return ''
  }

  setVar(name: string, value: string) {
    if (this.frames.length && !name.match(/^[A-Z_]/)) {
      this.frames[this.frames.length - 1].vars[name] = value
    } else {
      this.vars[name] = value
      if (this.exportedVars.has(name)) this.env[name] = value
    }
  }

  exportVar(name: string, value?: string) {
    if (value !== undefined) this.vars[name] = value
    this.exportedVars.add(name)
    this.env[name] = this.vars[name] ?? ''
  }

  unsetVar(name: string) {
    delete this.vars[name]
    delete this.env[name]
    this.exportedVars.delete(name)
  }

  // ---- expansion ----------------------------------------------------------

  private async captureCmd(ast: AstNode, io: Io): Promise<string> {
    const buf: string[] = []
    const sub: Io = { ...io, stdin: '', out: (x) => buf.push(x), err: () => {} }
    await this.execNode(ast, sub)
    return buf.join('').replace(/\n+$/, '')
  }

  async expandParts(parts: Word['parts'], io: Io): Promise<string> {
    let s = ''
    for (const p of parts) {
      if (p.t === 'lit') s += p.v
      else if (p.t === 'arith') s += String(evalArithmetic(p.expr, this))
      else if (p.t === 'var') {
        const v = this.lookupVar(p.name)
        s += v !== '' ? v : p.def ?? ''
      } else {
        // $(cmd) — capture stdout, strip trailing newlines
        s += await this.captureCmd(p.ast, io)
      }
    }
    return s
  }

  async expandWord(w: Word, io: Io): Promise<string[]> {
    let s = await this.expandParts(w.parts, io)
    // tilde expansion when the word starts with an unquoted literal ~
    const first = w.parts[0]
    if (s.startsWith('~') && first && first.t === 'lit' && first.v.startsWith('~')) {
      try {
        s = expandTilde(s, userHome(io.user))
      } catch {
        /* leave as-is; command will error honestly */
      }
    }
    if (!w.quotedAll && hasWild(s)) {
      const matches = expandGlob(this.fs, this.cwd, s, io.user)
      return matches.length ? matches : [s]
    }
    if (s === '' && !w.hadQuotes) return []
    return [s]
  }

  async expandWords(words: Word[], io: Io): Promise<string[]> {
    const out: string[] = []
    for (const w of words) out.push(...(await this.expandWord(w, io)))
    return out
  }

  // ---- execution ----------------------------------------------------------

  makeIo(overrides: Partial<Io> = {}): Io {
    const chunks: string[] = []
    return {
      stdin: overrides.stdin ?? '',
      out: overrides.out ?? ((s) => chunks.push(s)),
      err: overrides.err ?? (() => {}),
      tty: overrides.tty ?? false,
      user: overrides.user ?? this.user,
    }
  }

  /** Run one command line; returns exit code. Throws ParseSyntaxError. */
  async runLine(line: string, ioOverrides: Partial<Io> = {}): Promise<number> {
    const ast = parse(line)
    const io = this.makeIo(ioOverrides)
    const rc = await this.execNode(ast, io)
    this.lastRc = rc
    return rc
  }

  async execNode(node: AstNode, io: Io): Promise<number> {
    switch (node.type) {
      case 'list': {
        let rc = 0
        for (const item of node.items) rc = await this.execNode(item, io)
        return rc
      }
      case 'bg':
        return await this.execBackground(node.inner, io)
      case 'andor': {
        const rc = await this.execNode(node.left, io)
        if (node.op === '&&' && rc === 0) return this.execNode(node.right, io)
        if (node.op === '||' && rc !== 0) return this.execNode(node.right, io)
        return rc
      }
      case 'pipeline':
        return this.execPipeline(node.cmds, io)
      case 'simple':
        if (node.bg) return await this.execBackground(node, io)
        return await this.execSimple(node, io)
      case 'if': {
        const c = await this.execNode(node.cond, io)
        if (c === 0) return this.execNode(node.then, io)
        for (const el of node.elifs) {
          const e = await this.execNode(el.cond, io)
          if (e === 0) return this.execNode(el.then, io)
        }
        if (node.elseAst) return this.execNode(node.elseAst, io)
        return 0
      }
      case 'for': {
        const items = await this.expandWords(node.items, io)
        let rc = 0
        for (const item of items) {
          this.setVar(node.varName, item)
          rc = await this.execNode(node.body, io)
        }
        return rc
      }
      case 'while': {
        let rc = 0
        let n = 0
        for (;;) {
          const c = await this.execNode(node.cond, io)
          if (c !== 0) break
          if (++n > MAX_WHILE_ITERS) {
            io.err('takoshell: while loop ran too long — stopped for your safety\n')
            return 1
          }
          rc = await this.execNode(node.body, io)
        }
        return rc
      }
    }
  }

  async execBackground(inner: AstNode, io: Io): Promise<number> {
    // Job control is real for `sleep` (the curriculum's background job);
    // everything else simply runs to completion.
    if (inner.type === 'simple' && inner.words.length > 0) {
      const name = inner.words[0].parts[0]
      if (name && name.t === 'lit' && name.v === 'sleep') {
        return this.spawnSleepJob(inner, io)
      }
    }
    void this.execNode(inner, io)
    return 0
  }

  private async spawnSleepJob(cmd: any, io: Io): Promise<number> {
    const argv = await this.expandWords(cmd.words, io)
    const secs = parseFloat(argv[1] ?? '1')
    const pid = ++this.pidCounter
    const job: Job = {
      id: this.jobs.length + 1,
      pid,
      cmdline: argv.join(' '),
      state: 'running',
      timer: setTimeout(() => {}, Math.max(0, secs * 1000)),
      rc: 0,
    }
    const doneP = new Promise<void>((res) => {
      job.resolve = res
      job.timer = setTimeout(() => {
        if (job.state === 'running') {
          job.state = 'done'
          res()
        }
      }, Math.max(0, secs * 1000))
    })
    this.jobs.push(job)
    job.pid = pid
    if (io.tty) io.out(`[1] ${pid}\n`)
    void doneP
    return 0
  }

  async execPipeline(cmds: AstNode[], io: Io): Promise<number> {
    let stdin = io.stdin
    let rc = 0
    for (let i = 0; i < cmds.length; i++) {
      const isLast = i === cmds.length - 1
      const buf: string[] = []
      const segIo: Io = {
        stdin,
        out: isLast ? io.out : (s) => buf.push(s),
        err: io.err,
        tty: isLast ? io.tty : false,
        user: io.user,
      }
      rc = await this.execNode(cmds[i], segIo)
      stdin = buf.join('')
    }
    return rc
  }

  private async resolveRedirectTarget(word: Word, io: Io): Promise<string> {
    const parts = await this.expandWord(word, io)
    if (parts.length !== 1) throw new CmdError(`ambiguous redirect`, 1)
    const raw = parts[0]
    if (raw.startsWith('/')) return raw
    if (raw.startsWith('~')) return expandTilde(raw, userHome(io.user))
    return joinPath(this.cwd, raw)
  }

  private async openRedirects(
    redirects: { fd: number; op: string; target: Word }[],
    io: Io,
  ): Promise<{
    stdin: string
    out: (s: string) => void
    err: (s: string) => void
    cleanup: () => void
  }> {
    let stdin = io.stdin
    const outChunks: string[] = []
    const errChunks: string[] = []
    const writes: { path: string; content: string; append: boolean; fd: number }[] = []
    let outFn = io.out
    let errFn = io.err

    for (const r of redirects) {
      const path = await this.resolveRedirectTarget(r.target, io)
      if (r.op === '<') {
        if (path === '/dev/null') {
          stdin = ''
        } else {
          const node = this.fs.get(path, io.user)
          if (node.kind === 'dir') throw new CmdError(`${r.target.parts[0]?.t === 'lit' ? r.target.parts[0].v : path}: Is a directory`, 1)
          if (!permOf(node, io.user).r) throw new CmdError(`${path}: Permission denied`, 1)
          stdin = node.content
        }
        continue
      }
      const isErr = r.fd === 2
      if (path === '/dev/null') {
        if (isErr) errFn = () => {}
        else outFn = () => {}
        continue
      }
      let base = ''
      const existing = this.fs.tryGet(path, io.user)
      if (r.op === '>>' && existing && existing.kind === 'file') {
        if (!permOf(existing, io.user).w) throw new CmdError(`${path}: Permission denied`, 1)
        base = existing.content
      }
      writes.push({ path, content: base, append: r.op === '>>', fd: r.fd })
      const idx = writes.length - 1
      if (isErr) errFn = (s) => (writes[idx].content += s)
      else outFn = (s) => (writes[idx].content += s)
    }

    // capture chunks into the write buffers as the command emits them
    const outWrapped = (s: string) => {
      outFn(s)
    }

    return {
      stdin,
      out: outWrapped,
      err: errFn,
      cleanup: () => {
        for (const w of writes) {
          if (w.fd === 2) errChunks.push(w.content)
          else outChunks.push(w.content)
          this.fs.createFile(w.path, w.content, { user: io.user })
        }
      },
    }
  }

  private async execSimple(node: any, io: Io): Promise<number> {
    // assignments: persist into shell vars (simpler than bash scoping; fine here)
    for (const a of node.assigns) {
      const val = await this.expandParts(a.value.parts, io)
      this.setVar(a.name, val)
    }

    const argv = await this.expandWords(node.words, io)

    const red = await this.openRedirects(node.redirects, io)
    let user = io.user
    try {
      if (argv.length === 0) return 0
      let cmdName = argv[0]
      let rest = argv.slice(1)

      if (cmdName === 'sudo') {
        // strip sudo (and simple flags) — the rest runs as root
        const pre = this.sessionSudo()
        if (pre) {
          io.err(pre)
          io.err('\n')
        }
        while (rest.length && rest[0].startsWith('-') && rest[0] !== '--') rest = rest.slice(1)
        if (rest.length === 0) {
          io.err('usage: sudo <command>\n')
          return 1
        }
        cmdName = rest[0]
        rest = rest.slice(1)
        user = 'root'
      }

      const segIo: Io = { ...io, stdin: red.stdin, out: red.out, err: red.err, user }

      if (cmdName === 'exit') {
        this.exitRequested = true
        const rc = rest.length ? parseInt(rest[0], 10) : this.lastRc
        return isNaN(rc) ? this.lastRc : rc
      }

      const def = COMMANDS[cmdName]
      if (def) {
        const ctx: CmdCtx = {
          sess: this,
          io: segIo,
          argv: [cmdName, ...rest],
          bg: !!node.bg,
        }
        try {
          const rc = await def.run(ctx)
          this.lastRc = rc
          return rc
        } catch (e) {
          if (e instanceof CmdError) {
            segIo.err(`${cmdName}: ${e.message}\n`)
            this.lastRc = e.rc
            return e.rc
          }
          if (e instanceof FsError) {
            segIo.err(`${cmdName}: ${e.message}\n`)
            this.lastRc = 1
            return 1
          }
          throw e
        }
      }

      // a path to something executable?
      if (cmdName.includes('/')) {
        const abs = cmdName.startsWith('/') ? cmdName : joinPath(this.cwd, cmdName)
        const node2 = this.fs.tryGet(abs, user)
        if (!node2) {
          segIo.err(`bash: ${cmdName}: No such file or directory\n`)
          return 127
        }
        if (node2.kind === 'dir') {
          segIo.err(`bash: ${cmdName}: Is a directory\n`)
          return 126
        }
        if (!(node2.mode & 0o111)) {
          segIo.err(`bash: ${cmdName}: Permission denied\n`)
          return 126
        }
        return await this.runScriptFile(node2.content, rest, segIo, basename(abs))
      }

      segIo.err(`bash: ${cmdName}: command not found${suggest(cmdName)}\n`)
      return 127
    } finally {
      red.cleanup()
    }
  }

  private sessionSudo(): string | null {
    if (this.sudoLectureShown) return null
    this.sudoLectureShown = true
    return (
      'We trust you have received the usual lecture from the local System\n' +
      'Administrator. It boils down to these three things:\n' +
      '    #1) Respect the privacy of others.\n' +
      '    #2) Think before you type.\n' +
      '    #3) With great power comes great responsibility.'
    )
  }

  /** Execute a script's source with positional args (awaited by the dispatcher). */
  async runScriptFile(source: string, args: string[], io: Io, name: string): Promise<number> {
    const firstLineEnd = source.indexOf('\n')
    const firstLine = firstLineEnd === -1 ? source : source.slice(0, firstLineEnd)
    const body = firstLine.startsWith('#!')
      ? firstLineEnd === -1
        ? ''
        : source.slice(firstLineEnd + 1)
      : source
    const frame: Frame = { name, args: [name, ...args], vars: {} }
    this.frames.push(frame)
    try {
      let rc = 0
      let pending = ''
      for (const l of body.split('\n')) {
        const t = l.trim()
        if (t === '' || t.startsWith('#')) continue
        pending = pending ? pending + '\n' + l : l
        try {
          const ast = parse(pending)
          pending = ''
          rc = await this.execNode(ast, io)
        } catch (e) {
          if (e instanceof ParseIncompleteError) continue
          if (e instanceof ParseSyntaxError) {
            io.err(`bash: syntax error: ${e.message}\n`)
            return 2
          }
          throw e
        }
      }
      return rc
    } finally {
      this.frames.pop()
    }
  }

  // ---- jobs ---------------------------------------------------------------

  killJob(spec: string, io: Io): number {
    const job = this.findJob(spec)
    if (!job) {
      io.err(`kill: ${spec}: No such process\n`)
      return 1
    }
    if (job.state === 'running') {
      clearTimeout(job.timer)
      job.state = 'killed'
      job.rc = 143
    }
    job.resolve?.()
    return 0
  }

  findJob(spec: string): Job | null {
    if (spec.startsWith('%')) {
      const id = parseInt(spec.slice(1), 10)
      return this.jobs.find((j) => j.id === id) ?? null
    }
    const pid = parseInt(spec, 10)
    return this.jobs.find((j) => j.pid === pid) ?? null
  }

  /** Wait for a job (fg). Returns its rc. */
  async waitForJob(job: Job): Promise<number> {
    await new Promise<void>((res) => {
      const check = setInterval(() => {
        if (job.state !== 'running') {
          clearInterval(check)
          res()
        }
      }, 50)
    })
    return job.rc ?? 0
  }
}

/** Tiny integer arithmetic evaluator for $(( ... )) — the safe subset. */
function evalArithmetic(expr: string, sess: ShellSession): number {
  let pos = 0
  const ws = () => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++
  }
  function primary(): number {
    ws()
    const c = expr[pos]
    if (c === '(') {
      pos++
      const v = cmp()
      ws()
      if (expr[pos] === ')') pos++
      return v
    }
    if (c === '-') {
      pos++
      return -primary()
    }
    if (c === '+') {
      pos++
      return primary()
    }
    const start = pos
    while (pos < expr.length && /[A-Za-z0-9_]/.test(expr[pos])) pos++
    const tok = expr.slice(start, pos)
    if (tok === '') return 0
    if (/^[0-9]+$/.test(tok)) return parseInt(tok, 10)
    return parseInt(sess.lookupVar(tok), 10) || 0
  }
  function mul(): number {
    let v = primary()
    for (;;) {
      ws()
      const c = expr[pos]
      if (c === '*') {
        pos++
        v *= primary()
      } else if (c === '/') {
        pos++
        const d = primary()
        v = d === 0 ? 0 : Math.trunc(v / d)
      } else if (c === '%') {
        pos++
        const d = primary()
        v = d === 0 ? 0 : v % d
      } else return v
    }
  }
  function add(): number {
    let v = mul()
    for (;;) {
      ws()
      const c = expr[pos]
      if (c === '+') {
        pos++
        v += mul()
      } else if (c === '-') {
        pos++
        v -= mul()
      } else return v
    }
  }
  function cmp(): number {
    let v = add()
    for (;;) {
      ws()
      if (expr.startsWith('<=', pos)) {
        pos += 2
        v = v <= add() ? 1 : 0
      } else if (expr.startsWith('>=', pos)) {
        pos += 2
        v = v >= add() ? 1 : 0
      } else if (expr.startsWith('==', pos)) {
        pos += 2
        v = v === add() ? 1 : 0
      } else if (expr.startsWith('!=', pos)) {
        pos += 2
        v = v !== add() ? 1 : 0
      } else if (expr[pos] === '<') {
        pos++
        v = v < add() ? 1 : 0
      } else if (expr[pos] === '>') {
        pos++
        v = v > add() ? 1 : 0
      } else return v
    }
  }
  return cmp()
}

function suggest(cmd: string): string {
  let best: string | null = null
  let bestDist = 3
  for (const name of Object.keys(COMMANDS)) {
    const d = levenshtein(cmd, name)
    if (d < bestDist) {
      bestDist = d
      best = name
    }
  }
  return best ? ` (did you mean '${best}'?)` : ''
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(
        dp[j] + 1,
        dp[j - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      prev = tmp
    }
  }
  return dp[n]
}

export { ParseIncompleteError, ParseSyntaxError }
