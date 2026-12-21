// ---------------------------------------------------------------------------
// commands.ts — the built-in command set. Each command behaves like its real
// Linux counterpart for the flags the curriculum teaches; unsupported
// invocations fail honestly with bash-style errors.
// ---------------------------------------------------------------------------

import {
  FsError,
  userHome,
  FsNode,
  basename,
  joinPath,
  modeString,
  permOf,
  USERS,
} from './fs'
import { CmdError, Io, ShellSession } from './shell'
import { ManPage } from './manpages'
import { EXTRA_COMMANDS, killCmdEx } from './commands-extra'
import { NETSEC_COMMANDS } from './commands-netsec'

export interface CmdCtx {
  sess: ShellSession
  io: Io
  argv: string[]
  bg: boolean
}

export interface CmdDef {
  brief: string // one-liner for help
  run: (ctx: CmdCtx) => number | Promise<number>
}

export const S = (ctx: CmdCtx) => ctx.sess
export const out = (ctx: CmdCtx, s: string) => ctx.io.out(s)
export const err = (ctx: CmdCtx, s: string) => ctx.io.err(s)

/** Parse flags: `-abc` → a,b,c ; `--all` → all ; `-n 5` → n=5 */
export function parseFlags(
  argv: string[],
  valueFlags: string[] = [],
): { flags: Set<string>; opts: Record<string, string>; rest: string[] } {
  const flags = new Set<string>()
  const opts: Record<string, string> = {}
  const rest: string[] = []
  let i = 0
  while (i < argv.length) {
    const a = argv[i]
    if (a === '--') {
      rest.push(...argv.slice(i + 1))
      break
    }
    if (a.startsWith('--')) {
      flags.add(a.slice(2))
      i++
      continue
    }
    if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) {
      const letters = a.slice(1)
      let consumed = false
      for (let k = 0; k < letters.length; k++) {
        const ch = letters[k]
        if (valueFlags.includes(ch)) {
          const val = letters.slice(k + 1) || argv[++i]
          opts[ch] = val ?? ''
          consumed = true
          break
        }
        flags.add(ch)
      }
      void consumed
      i++
      continue
    }
    if (/^-[nchlm]$/.test(a) && ['n', 'c', 'h', 'l', 'm'].includes(a[1])) {
      // value-taking flag written separately: -n 5
      opts[a[1]] = argv[++i] ?? ''
      i++
      continue
    }
    if (/^-\d+$/.test(a)) {
      // legacy `head -5`
      opts['n'] = a.slice(1)
      i++
      continue
    }
    rest.push(a)
    i++
  }
  return { flags, opts, rest }
}

export function absResolve(sess: ShellSession, p: string): string {
  if (p.startsWith('/')) return p
  return joinPath(sess.cwd, p)
}

export function readTextFile(sess: ShellSession, path: string, user: string): string {
  const node = sess.fs.get(path, user)
  if (node.kind === 'dir') throw new FsError(`${path}: Is a directory`)
  if (!permOf(node, user).r) throw new FsError(`${path}: Permission denied`)
  return node.content
}

function splitLines(s: string): string[] {
  const lines = s.split('\n')
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
  return lines
}

// ---- ls -------------------------------------------------------------------

function humanSize(n: number): string {
  if (n < 1024) return String(n)
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(/\.0$/, '')}K`
  return `${(n / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')}M`
}

function fmtMtime(ms: number): string {
  const d = new Date(ms)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const mon = months[d.getMonth()]
  const day = d.getDate()
  const now = new Date()
  const sixMonths = 183 * 24 * 3600 * 1000
  if (now.getTime() - ms > sixMonths || ms > now.getTime() + sixMonths) {
    return `${mon} ${String(day).padStart(2)}  ${d.getFullYear()}`
  }
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${mon} ${String(day).padStart(2)} ${hh}:${mm}`
}

function colorFor(node: FsNode): string | null {
  if (node.kind === 'dir') return '\x1b[1;34m'
  if (node.mode & 0o111) return '\x1b[1;32m'
  return null
}

function colorize(node: FsNode, name: string, tty: boolean): string {
  const c = tty ? colorFor(node) : null
  if (!c) return name
  return `${c}${name}\x1b[0m`
}

const ls: CmdDef = {
  brief: 'list directory contents',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const all = flags.has('a') || flags.has('A')
    const long = flags.has('l')
    const human = flags.has('h')
    const tty = ctx.io.tty
    const operands = rest.length ? rest : ['.']
    const showHeader = operands.length > 1
    let rc = 0
    const errorsFirst: string[] = []

    for (const op of operands) {
      const path = absResolve(S(ctx), op)
      let node: FsNode
      try {
        node = S(ctx).fs.get(path, ctx.io.user)
      } catch (e) {
        errorsFirst.push(`ls: cannot access '${op}': ${(e as Error).message.replace(`${path}: `, '')}`)
        rc = 2
        continue
      }
      if (node.kind === 'file') {
        if (long) printLong(ctx, [node], human, operands.length > 1)
        else out(ctx, colorize(node, basename(path), tty) + '\n')
        continue
      }
      if (!permOf(node, ctx.io.user).r) {
        errorsFirst.push(`ls: cannot open directory '${op}': Permission denied`)
        rc = 2
        continue
      }
      const entries = [...node.children]
        .filter((c) => all || !c.name.startsWith('.'))
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      const dotEntries = all ? dotAndDotDot(node) : []
      const list = [...dotEntries, ...entries]

      if (showHeader) out(ctx, `${op === '.' ? '' : op}${op.endsWith('/') || op === '.' ? '' : ''}:\n`)
      if (showHeader) {
        // bash prints the operand path as given
        void 0
      }
      if (long) {
        const blocks = list.reduce((acc, c) => acc + Math.max(1, Math.ceil(c.content.length / 4096)), 0)
        out(ctx, `total ${blocks}\n`)
        printLong(ctx, list, human, false)
      } else {
        const names = list.map((c) => colorize(c, c.name, tty))
        if (tty && !flags.has('1')) {
          out(ctx, columns(names, S(ctx).cols) + '\n')
        } else {
          for (const n of names) out(ctx, n + '\n')
        }
      }
      if (showHeader) out(ctx, '\n')
    }
    for (const e of errorsFirst) err(ctx, e + '\n')
    return rc
  },
}

function dotAndDotDot(node: FsNode): FsNode[] {
  const dot = { ...node, name: '.', content: '', children: [] }
  const parent = { ...node, name: '..', content: '', children: [] }
  return [dot as FsNode, parent as FsNode]
}

function printLong(ctx: CmdCtx, list: FsNode[], human: boolean, headerPath?: boolean) {
  void headerPath
  const widthSize = Math.max(1, ...list.map((c) => (human ? humanSize(c.content.length) : String(c.content.length)).length))
  const widthUser = Math.max(3, ...list.map((c) => c.uid.length))
  const widthGroup = Math.max(4, ...list.map((c) => c.gid.length))
  const tty = ctx.io.tty
  for (const c of list) {
    const size = human ? humanSize(c.content.length) : String(c.content.length)
    const line =
      `${modeString(c)}  1 ${c.uid.padEnd(widthUser)} ${c.gid.padEnd(widthGroup)} ` +
      `${size.padStart(widthSize)} ${fmtMtime(c.mtime)} `
    out(ctx, line + colorize(c, c.name, tty) + '\n')
  }
}

function columns(items: string[], cols: number): string {
  if (items.length === 0) return ''
  const visible = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '')
  const width = Math.max(...items.map((s) => visible(s).length)) + 2
  const perRow = Math.max(1, Math.floor(cols / width))
  let text = ''
  for (let i = 0; i < items.length; i += perRow) {
    text += items
      .slice(i, i + perRow)
      .map((s) => s + ' '.repeat(Math.max(1, width - visible(s).length)))
      .join('')
      .trimEnd() + '\n'
  }
  return text.trimEnd()
}

// ---- file ops --------------------------------------------------------------

const pwd: CmdDef = {
  brief: 'print working directory',
  run: (ctx) => {
    out(ctx, S(ctx).cwd + '\n')
    return 0
  },
}

const cd: CmdDef = {
  brief: 'change directory',
  run: (ctx) => {
    const target = ctx.argv[1] ?? S(ctx).env.HOME
    let dest: string
    if (target === '-') {
      const old = S(ctx).env.OLDPWD
      if (!old) {
        err(ctx, 'cd: OLDPWD not set\n')
        return 1
      }
      dest = old
    } else {
      dest = absResolve(S(ctx), target)
    }
    const node = S(ctx).fs.get(dest, ctx.io.user)
    if (node.kind !== 'dir') throw new FsError(`${target}: Not a directory`)
    if (!permOf(node, ctx.io.user).x) throw new FsError(`${target}: Permission denied`)
    S(ctx).env.OLDPWD = S(ctx).cwd
    S(ctx).cwd = dest
    if (target === '-') out(ctx, S(ctx).cwd + '\n')
    return 0
  },
}

const cat: CmdDef = {
  brief: 'print a file to the screen',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const files = rest
    if (files.length === 0) {
      if (ctx.io.stdin) out(ctx, ctx.io.stdin)
      else {
        err(ctx, 'cat: missing operand (try: cat FILENAME)\n')
        return 1
      }
      return 0
    }
    let rc = 0
    for (const f of files) {
      try {
        const content = readTextFile(S(ctx), absResolve(S(ctx), f), ctx.io.user)
        if (flags.has('n')) {
          const lines = splitLines(content)
          lines.forEach((l, i) => out(ctx, `${String(i + 1).padStart(6)}  ${l}\n`))
        } else {
          out(ctx, content)
        }
      } catch (e) {
        err(ctx, `cat: ${f}: ${(e as Error).message.replace(`${absResolve(S(ctx), f)}: `, '')}\n`)
        rc = 1
      }
    }
    return rc
  },
}

const mkdir: CmdDef = {
  brief: 'make a directory',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    if (rest.length === 0) {
      err(ctx, 'mkdir: missing operand\n')
      return 1
    }
    for (const d of rest) {
      S(ctx).fs.mkdir(absResolve(S(ctx), d), { recursive: flags.has('p'), user: ctx.io.user })
      if (flags.has('v')) out(ctx, `mkdir: created directory '${d}'\n`)
    }
    return 0
  },
}

const rmdir: CmdDef = {
  brief: 'remove an empty directory',
  run: (ctx) => {
    let rc = 0
    for (const d of ctx.argv.slice(1)) {
      const abs = absResolve(S(ctx), d)
      const node = S(ctx).fs.tryGet(abs, ctx.io.user)
      if (!node) {
        err(ctx, `rmdir: failed to remove '${d}': No such file or directory\n`)
        rc = 1
        continue
      }
      if (node.kind === 'file') {
        err(ctx, `rmdir: failed to remove '${d}': Not a directory\n`)
        rc = 1
        continue
      }
      if (node.children.length > 0) {
        err(ctx, `rmdir: failed to remove '${d}': Directory not empty\n`)
        rc = 1
        continue
      }
      S(ctx).fs.unlink(abs, { user: ctx.io.user })
    }
    return rc
  },
}

const touch: CmdDef = {
  brief: 'create an empty file (or update its timestamp)',
  run: (ctx) => {
    for (const f of ctx.argv.slice(1)) {
      S(ctx).fs.touch(absResolve(S(ctx), f), ctx.io.user)
    }
    return 0
  },
}

const rm: CmdDef = {
  brief: 'remove files or directories',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const recursive = flags.has('r') || flags.has('R')
    const force = flags.has('f')
    const verbose = flags.has('v')
    if (rest.length === 0 && !force) {
      err(ctx, 'rm: missing operand\n')
      return 1
    }
    let rc = 0
    for (const target of rest) {
      const abs = absResolve(S(ctx), target)
      const name = basename(abs)
      if (name === '.' || name === '..') {
        if (!force) err(ctx, `rm: refusing to remove '.' or '..' directory: skipping '${target}'\n`)
        rc = 1
        continue
      }
      if (S(ctx).fs.isCwdOrAncestor(abs, S(ctx).cwd)) {
        if (!force)
          err(ctx, `rm: cannot remove '${target}': it is the directory you are standing in (cd out first)\n`)
        rc = 1
        continue
      }
      try {
        S(ctx).fs.unlink(abs, { recursive, user: ctx.io.user })
        if (verbose) out(ctx, `removed '${target}'\n`)
      } catch (e) {
        if (!force) err(ctx, `rm: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    return rc
  },
}

function targetFor(sess: ShellSession, srcs: string[], dst: string, verb: string): string | null {
  // returns resolved dst, or null on error (message printed by caller)
  const dstAbs = absResolve(sess, dst)
  const dstNode = sess.fs.tryGet(dstAbs)
  if (srcs.length > 1) {
    if (!dstNode || dstNode.kind !== 'dir') {
      return null
    }
    return dstAbs
  }
  if (dstNode && dstNode.kind === 'dir') return joinPath(dstAbs, basename(absResolve(sess, srcs[0])))
  return dstAbs
}

const cp: CmdDef = {
  brief: 'copy files and directories',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const recursive = flags.has('r') || flags.has('R') || flags.has('-recursive')
    if (rest.length < 2) {
      err(ctx, 'cp: missing destination operand\n')
      return 1
    }
    const srcs = rest.slice(0, -1)
    const dstArg = rest[rest.length - 1]
    const dstAbs = absResolve(S(ctx), dstArg)
    const dstNode = S(ctx).fs.tryGet(dstAbs)
    if (srcs.length > 1 && (!dstNode || dstNode.kind !== 'dir')) {
      err(ctx, `cp: target '${dstArg}' is not a directory\n`)
      return 1
    }
    let rc = 0
    for (const src of srcs) {
      const srcAbs = absResolve(S(ctx), src)
      const dest =
        dstNode && dstNode.kind === 'dir' ? joinPath(dstAbs, basename(srcAbs)) : dstAbs
      try {
        S(ctx).fs.copy(srcAbs, dest, { recursive, user: ctx.io.user })
        if (flags.has('v')) out(ctx, `'${src}' -> '${dstArg}'\n`)
      } catch (e) {
        err(ctx, `cp: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    void targetFor
    return rc
  },
}

const mv: CmdDef = {
  brief: 'move (rename) files and directories',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    if (rest.length < 2) {
      err(ctx, 'mv: missing destination operand\n')
      return 1
    }
    const srcs = rest.slice(0, -1)
    const dstArg = rest[rest.length - 1]
    const dstAbs = absResolve(S(ctx), dstArg)
    const dstNode = S(ctx).fs.tryGet(dstAbs)
    if (srcs.length > 1 && (!dstNode || dstNode.kind !== 'dir')) {
      err(ctx, `mv: target '${dstArg}' is not a directory\n`)
      return 1
    }
    let rc = 0
    for (const src of srcs) {
      const srcAbs = absResolve(S(ctx), src)
      const dest =
        dstNode && dstNode.kind === 'dir' ? joinPath(dstAbs, basename(srcAbs)) : dstAbs
      try {
        S(ctx).fs.move(srcAbs, dest, ctx.io.user)
        if (flags.has('v')) out(ctx, `'${src}' -> '${dstArg}'\n`)
      } catch (e) {
        err(ctx, `mv: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    return rc
  },
}

// ---- text-fu ----------------------------------------------------------------

const echo: CmdDef = {
  brief: 'print text to the screen',
  run: (ctx) => {
    let args = ctx.argv.slice(1)
    let newline = true
    let escapes = false
    while (args.length && (args[0] === '-n' || args[0] === '-e' || args[0] === '-ne' || args[0] === '-en')) {
      if (args[0].includes('n')) newline = false
      if (args[0].includes('e')) escapes = true
      args = args.slice(1)
    }
    let text = args.join(' ')
    if (escapes) {
      text = text
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\\\\/g, '\\')
    }
    out(ctx, text + (newline ? '\n' : ''))
    return 0
  },
}

function grepWalk(sess: ShellSession, path: string, user: string): string[] {
  const node = sess.fs.tryGet(path, user)
  if (!node) return []
  if (node.kind === 'file') return [path]
  const files: string[] = []
  for (const c of node.children) {
    if (c.kind === 'dir') files.push(...grepWalk(sess, joinPath(path, c.name), user))
    else files.push(joinPath(path, c.name))
  }
  return files
}

const grep: CmdDef = {
  brief: 'search for lines matching a pattern',
  run: (ctx) => {
    const { flags, opts, rest } = parseFlags(ctx.argv.slice(1), ["A", "B"])
    const invert = flags.has('v')
    const ignoreCase = flags.has('i')
    const showNum = flags.has('n')
    const countOnly = flags.has('c')
    const quiet = flags.has('q')
    const recursive = flags.has('r')
    if (rest.length === 0) {
      err(ctx, 'grep: usage: grep [OPTION]... PATTERN [FILE]...\n')
      return 2
    }
    const pattern = rest[0]
    let re: RegExp
    try {
      re = new RegExp(pattern, ignoreCase ? 'i' : '')
    } catch {
      err(ctx, `grep: invalid regular expression: ${pattern}\n`)
      return 2
    }
    let filePaths: { display: string; path: string | null }[] = []
    if (rest.length > 1) {
      for (const f of rest.slice(1)) {
        if (recursive) {
          const abs = absResolve(S(ctx), f)
          for (const p of grepWalk(S(ctx), abs, ctx.io.user)) {
            filePaths.push({ display: p === abs ? f : f + p.slice(abs.length), path: p })
          }
        } else {
          filePaths.push({ display: f, path: absResolve(S(ctx), f) })
        }
      }
    } else {
      filePaths.push({ display: '', path: null })
    }

    let found = false
    let rc = 0
    const prefixNames = filePaths.length > 1 || (recursive && filePaths.length > 0)
    for (const fp of filePaths) {
      let content: string
      if (fp.path === null) {
        content = ctx.io.stdin
      } else {
        try {
          content = readTextFile(S(ctx), fp.path, ctx.io.user)
        } catch (e) {
          err(ctx, `grep: ${fp.display}: ${(e as Error).message.replace(`${fp.path}: `, '')}\n`)
          rc = 2
          continue
        }
      }
      const lines = splitLines(content)
      let count = 0
      lines.forEach((line, idx) => {
        const hit = re.test(line)
        if (hit === invert) return
        found = true
        count++
        if (quiet || countOnly) return
        const prefix = prefixNames && fp.display ? `${fp.display}:` : ''
        const num = showNum && !countOnly ? `${idx + 1}:` : ''
        out(ctx, `${prefix}${num}${line}\n`)
      })
      if (countOnly) {
        const prefix = prefixNames && fp.display ? `${fp.display}:` : ''
        out(ctx, `${prefix}${count}\n`)
      }
    }
    if (!found) rc = rc === 2 ? 2 : 1
    return rc
  },
}

const head: CmdDef = {
  brief: 'print the first lines of a file',
  run: (ctx) => {
    const { opts, rest } = parseFlags(ctx.argv.slice(1), ['n'])
    const n = parseInt(opts['n'] ?? '10', 10) || 10
    const files = rest
    const emit = (content: string) => out(ctx, splitLines(content).slice(0, n).join('\n') + (splitLines(content).length ? '\n' : ''))
    if (files.length === 0) {
      emit(ctx.io.stdin)
      return 0
    }
    let rc = 0
    for (const f of files) {
      if (files.length > 1) out(ctx, `==> ${f} <==\n`)
      try {
        emit(readTextFile(S(ctx), absResolve(S(ctx), f), ctx.io.user))
      } catch (e) {
        err(ctx, `head: ${f}: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    return rc
  },
}

const tail: CmdDef = {
  brief: 'print the last lines of a file',
  run: (ctx) => {
    const { opts, rest } = parseFlags(ctx.argv.slice(1), ['n', 'f'])
    if (opts['f'] !== undefined || (rest[0] === '-f')) {
      err(ctx, 'tail: -f is not available on this island (yet)\n')
      return 1
    }
    const n = parseInt(opts['n'] ?? '10', 10) || 10
    const files = rest.filter((f) => f !== '-f')
    const emit = (content: string) => {
      const lines = splitLines(content)
      out(ctx, lines.slice(Math.max(0, lines.length - n)).join('\n') + (lines.length ? '\n' : ''))
    }
    if (files.length === 0) {
      emit(ctx.io.stdin)
      return 0
    }
    let rc = 0
    for (const f of files) {
      if (files.length > 1) out(ctx, `==> ${f} <==\n`)
      try {
        emit(readTextFile(S(ctx), absResolve(S(ctx), f), ctx.io.user))
      } catch (e) {
        err(ctx, `tail: ${f}: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    return rc
  },
}

const wc: CmdDef = {
  brief: 'count lines, words, and characters',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const doL = flags.has('l')
    const doW = flags.has('w')
    const doC = flags.has('c') || flags.has('m')
    const any = doL || doW || doC
    const files = rest
    let rc = 0
    const totals = { l: 0, w: 0, c: 0 }
    const emitCounts = (c: { l: number; w: number; c: number }, name: string | null) => {
      const parts: string[] = []
      if (!any || doL) parts.push(String(c.l))
      if (!any || doW) parts.push(String(c.w))
      if (!any || doC) parts.push(String(c.c))
      out(ctx, parts.join(' ') + (name ? ` ${name}` : '') + '\n')
    }
    const countOne = (content: string) => ({
      l:
        content === ''
          ? 0
          : content.endsWith('\n')
            ? content.split('\n').length - 1
            : content.split('\n').length,
      w: content.split(/\s+/).filter((w) => w.length > 0).length,
      c: content.length,
    })
    if (files.length === 0) {
      emitCounts(countOne(ctx.io.stdin), null)
      return 0
    }
    for (const f of files) {
      try {
        const content = readTextFile(S(ctx), absResolve(S(ctx), f), ctx.io.user)
        const c = countOne(content)
        totals.l += c.l
        totals.w += c.w
        totals.c += c.c
        emitCounts(c, f)
      } catch (e) {
        err(ctx, `wc: ${f}: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    if (files.length > 1) emitCounts(totals, 'total')
    return rc
  },
}

const sort: CmdDef = {
  brief: 'sort lines of text',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const numeric = flags.has('n')
    const reverse = flags.has('r')
    const unique = flags.has('u')
    const getInput = (): string => {
      if (rest.length === 0) return ctx.io.stdin
      return rest
        .map((f) => readTextFile(S(ctx), absResolve(S(ctx), f), ctx.io.user))
        .join('')
    }
    let content: string
    try {
      content = getInput()
    } catch (e) {
      err(ctx, `sort: ${(e as Error).message}\n`)
      return 1
    }
    let lines = splitLines(content)
    const numKey = (l: string) => {
      const m = l.match(/^\s*-?\d+(\.\d+)?/)
      return m ? parseFloat(m[0]) : 0
    }
    lines = lines.sort((a, b) => {
      if (numeric) {
        const d = numKey(a) - numKey(b)
        return d !== 0 ? d : a < b ? -1 : a > b ? 1 : 0
      }
      return a < b ? -1 : a > b ? 1 : 0
    })
    if (reverse) lines.reverse()
    if (unique) lines = lines.filter((l, i) => i === 0 || l !== lines[i - 1])
    for (const l of lines) out(ctx, l + '\n')
    return 0
  },
}

const uniq: CmdDef = {
  brief: 'collapse repeated adjacent lines',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const showCount = flags.has('c')
    const onlyRepeated = flags.has('d')
    const onlyUnique = flags.has('u')
    let content: string
    try {
      content =
        rest.length === 0
          ? ctx.io.stdin
          : readTextFile(S(ctx), absResolve(S(ctx), rest[0]), ctx.io.user)
    } catch (e) {
      err(ctx, `uniq: ${(e as Error).message}\n`)
      return 1
    }
    const lines = splitLines(content)
    const groups: { line: string; count: number }[] = []
    for (const l of lines) {
      const last = groups[groups.length - 1]
      if (last && last.line === l) last.count++
      else groups.push({ line: l, count: 1 })
    }
    for (const g of groups) {
      if (onlyRepeated && g.count < 2) continue
      if (onlyUnique && g.count > 1) continue
      if (showCount) out(ctx, `${String(g.count).padStart(7)} ${g.line}\n`)
      else out(ctx, g.line + '\n')
    }
    return 0
  },
}

function parseRanges(spec: string): [number, number][] {
  const ranges: [number, number][] = []
  for (const part of spec.split(',')) {
    const m = part.match(/^(\d+)(?:-(\d*))?$/)
    if (!m) continue
    const start = parseInt(m[1], 10)
    const end = m[2] === undefined ? start : m[2] === '' ? Infinity : parseInt(m[2], 10)
    ranges.push([start, end])
  }
  return ranges
}

const cut: CmdDef = {
  brief: 'slice out columns of each line',
  run: (ctx) => {
    const { opts, rest } = parseFlags(ctx.argv.slice(1), ['d', 'f', 'c'])
    const delim = opts['d'] ?? '\t'
    const fieldsSpec = opts['f']
    const charsSpec = opts['c']
    if (!fieldsSpec && !charsSpec) {
      err(ctx, 'cut: you must specify a list of bytes, characters, or fields\n')
      return 1
    }
    const ranges = parseRanges(fieldsSpec ?? charsSpec ?? '')
    const useFields = fieldsSpec !== undefined
    const process = (line: string): string => {
      if (useFields) {
        const parts = line.split(delim)
        const picked: string[] = []
        parts.forEach((p, i) => {
          const n = i + 1
          if (ranges.some(([a, b]) => n >= a && n <= b)) picked.push(p)
        })
        return picked.join(delim)
      }
      let result = ''
      for (let i = 0; i < line.length; i++) {
        const n = i + 1
        if (ranges.some(([a, b]) => n >= a && n <= b)) result += line[i]
      }
      return result
    }
    let content: string
    try {
      content =
        rest.length === 0
          ? ctx.io.stdin
          : rest.map((f) => readTextFile(S(ctx), absResolve(S(ctx), f), ctx.io.user)).join('\n')
    } catch (e) {
      err(ctx, `cut: ${(e as Error).message}\n`)
      return 1
    }
    for (const l of splitLines(content)) out(ctx, process(l) + '\n')
    return 0
  },
}

const trCmd: CmdDef = {
  brief: 'translate or delete characters',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const expand = (set: string): string => {
      let s = ''
      for (let i = 0; i < set.length; i++) {
        if (set[i + 1] === '-' && set[i + 2] !== undefined && set[i] < set[i + 2]) {
          for (let c = set.charCodeAt(i); c <= set.charCodeAt(i + 2); c++) s += String.fromCharCode(c)
          i += 2
        } else s += set[i]
      }
      return s
    }
    const input = ctx.io.stdin
    if (flags.has('d')) {
      if (rest.length < 1) {
        err(ctx, 'usage: tr -d SET1\n')
        return 2
      }
      const del = new Set(expand(rest[0]).split(''))
      out(ctx, input.split('').filter((c) => !del.has(c)).join(''))
      return 0
    }
    if (rest.length < 2) {
      err(ctx, 'usage: tr SET1 SET2\n')
      return 2
    }
    const set1 = expand(rest[0])
    const set2 = expand(rest[1])
    const map = new Map<string, string>()
    for (let i = 0; i < set1.length; i++) {
      map.set(set1[i], set2[Math.min(i, set2.length - 1)] ?? set2[set2.length - 1])
    }
    out(ctx, input.split('').map((c) => map.get(c) ?? c).join(''))
    return 0
  },
}

// ---- system / users ---------------------------------------------------------

const whoami: CmdDef = {
  brief: 'print the user you are logged in as',
  run: (ctx) => {
    out(ctx, ctx.io.user + '\n')
    return 0
  },
}

const id: CmdDef = {
  brief: 'print user and group ids',
  run: (ctx) => {
    const name = ctx.argv[1] ?? ctx.io.user
    const u = USERS[name]
    if (!u) {
      err(ctx, `id: '${name}': no such user\n`)
      return 1
    }
    const groups = u.groups.map((g) => `${gidx(ctx, g)}(${g})`).join(',')
    out(ctx, `uid=${u.uid}(${name}) gid=${u.gid}(${name}) groups=${groups}\n`)
    return 0
  },
}

/** Resolve a group's GID from /etc/group — the SAME file `cat /etc/group`
 * shows, so `id` never disagrees with the sandbox it runs in (sudo is 27 on
 * real Ubuntu, and our /etc/group says so too). Groups outside /etc/group
 * (mission-invented) keep the old shape-guess. */
function gidx(ctx: CmdCtx, g: string): number {
  const etc = S(ctx).fs.tryGet('/etc/group', ctx.io.user)
  if (etc && etc.kind === 'file') {
    for (const line of etc.content.split('\n')) {
      const m = /^([a-z_-]+):x:(\d+):/.exec(line)
      if (m && m[1] === g) return parseInt(m[2], 10)
    }
  }
  return USERS[g]?.gid ?? 1000 + g.length
}

const groups: CmdDef = {
  brief: 'print the groups you belong to',
  run: (ctx) => {
    const name = ctx.argv[1] ?? ctx.io.user
    const u = USERS[name]
    if (!u) {
      err(ctx, `groups: '${name}': no such user\n`)
      return 1
    }
    out(ctx, u.groups.join(' ') + '\n')
    return 0
  },
}

const hostname: CmdDef = {
  brief: "print the machine's name",
  run: (ctx) => {
    out(ctx, S(ctx).env.HOSTNAME + '\n')
    return 0
  },
}

const uname: CmdDef = {
  brief: 'print system information',
  run: (ctx) => {
    const { flags } = parseFlags(ctx.argv.slice(1))
    const kernel = '6.6.6-takoshell'
    const host = S(ctx).env.HOSTNAME
    if (flags.has('a'))
      out(ctx, `Linux ${host} ${kernel} #1 SMP TAKOSHELL_OCTO x86_64 GNU/Linux\n`)
    else if (flags.has('r')) out(ctx, kernel + '\n')
    else if (flags.has('n')) out(ctx, host + '\n')
    else if (flags.has('m')) out(ctx, 'x86_64\n')
    else out(ctx, 'Linux\n')
    return 0
  },
}

const dateCmd: CmdDef = {
  brief: 'print the current date and time',
  run: (ctx) => {
    const d = new Date()
    const fmt = ctx.argv[1]
    if (fmt && fmt.startsWith('+')) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
      const p2 = (n: number) => String(n).padStart(2, '0')
      const map: Record<string, string> = {
        '%Y': String(d.getFullYear()),
        '%m': p2(d.getMonth() + 1),
        '%d': p2(d.getDate()),
        '%H': p2(d.getHours()),
        '%M': p2(d.getMinutes()),
        '%S': p2(d.getSeconds()),
        '%A': days[d.getDay()],
        '%B': months[d.getMonth()],
      }
      let s = fmt.slice(1)
      for (const [k, v] of Object.entries(map)) s = s.split(k).join(v)
      out(ctx, s + '\n')
      return 0
    }
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const p2 = (n: number) => String(n).padStart(2, '0')
    out(
      ctx,
      `${days[d.getDay()]} ${months[d.getMonth()]} ${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())} ${Intl.DateTimeFormat().resolvedOptions().timeZone} ${d.getFullYear()}\n`,
    )
    return 0
  },
}

const envCmd: CmdDef = {
  brief: 'show environment variables',
  run: (ctx) => {
    for (const [k, v] of Object.entries(S(ctx).env).sort()) out(ctx, `${k}=${v}\n`)
    return 0
  },
}

const exportCmd: CmdDef = {
  brief: 'export a variable to the environment',
  run: (ctx) => {
    for (const a of ctx.argv.slice(1)) {
      const eq = a.indexOf('=')
      if (eq === -1) S(ctx).exportVar(a)
      else S(ctx).exportVar(a.slice(0, eq), a.slice(eq + 1))
    }
    return 0
  },
}

const unsetCmd: CmdDef = {
  brief: 'remove a variable',
  run: (ctx) => {
    for (const a of ctx.argv.slice(1)) S(ctx).unsetVar(a)
    return 0
  },
}

const historyCmd: CmdDef = {
  brief: 'show the commands you have typed',
  run: (ctx) => {
    S(ctx).history.forEach((h, i) => out(ctx, `${String(i + 1).padStart(4)}  ${h}\n`))
    return 0
  },
}

const which: CmdDef = {
  brief: 'find where a command lives',
  run: (ctx) => {
    let rc = 0
    for (const name of ctx.argv.slice(1)) {
      if (name in COMMANDS) out(ctx, `/usr/bin/${name}\n`)
      else rc = 1
    }
    return rc
  },
}

const trueCmd: CmdDef = { brief: 'always succeeds', run: () => 0 }
const falseCmd: CmdDef = { brief: 'always fails', run: () => 1 }

const sleepCmd: CmdDef = {
  brief: 'pause for a number of seconds',
  run: async (ctx) => {
    const arg = ctx.argv[1] ?? '1'
    const secs = parseFloat(arg)
    if (isNaN(secs) || secs < 0) {
      err(ctx, `sleep: invalid time interval '${arg}'\n`)
      return 1
    }
    await new Promise<void>((res) => {
      const t = setTimeout(res, Math.min(secs, 60) * 1000)
      S(ctx).activeCancel = () => {
        clearTimeout(t)
        res()
      }
    })
    S(ctx).activeCancel = null
    return 0
  },
}

const jobsCmd: CmdDef = {
  brief: 'list background jobs',
  run: (ctx) => {
    for (const j of S(ctx).jobs) {
      out(ctx, `[${j.id}]  ${j.state === 'running' ? 'Running' : j.state === 'done' ? 'Done' : 'Killed'}\t\t${j.cmdline}\n`)
    }
    return 0
  },
}

const fgCmd: CmdDef = {
  brief: 'bring a background job to the foreground',
  run: async (ctx) => {
    const spec = ctx.argv[1] ?? `%1`
    const job = S(ctx).findJob(spec)
    if (!job) {
      err(ctx, `fg: ${spec}: no such job\n`)
      return 1
    }
    out(ctx, job.cmdline + '\n')
    return S(ctx).waitForJob(job)
  },
}

const clearCmd: CmdDef = {
  brief: 'clear the screen',
  run: (ctx) => {
    out(ctx, '\x1b[2J\x1b[3J\x1b[H')
    return 0
  },
}

const helpCmd: CmdDef = {
  brief: 'show the list of commands',
  run: (ctx) => {
    const C = '\x1b[1;36m'
    const D = '\x1b[0m'
    const groups: [string, string[]][] = [
      ['Look around', ['pwd', 'ls', 'cd', 'cat', 'find', 'which', 'history', 'clear', 'help']],
      ['Make & change things', ['mkdir', 'touch', 'cp', 'mv', 'rm', 'rmdir', 'echo', 'sed', 'tee']],
      ['Read text like a ninja', ['grep', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr']],
      ['Editors', ['nano', 'vim', 'top']],
      ['Who & where', ['whoami', 'id', 'groups', 'hostname', 'hostnamectl', 'uname', 'date', 'env', 'uptime', 'free']],
      ['Processes & packages', ['ps', 'kill', 'jobs', 'fg', 'sleep', 'du', 'df', 'apt', 'systemctl', 'crontab']],
      ['Network & security', ['ip', 'nslookup', 'dig', 'traceroute', 'ping', 'curl', 'wget', 'ssh', 'scp', 'rsync', 'ssh-keygen', 'ssh-copy-id', 'ss', 'ufw', 'fail2ban-client']],
      ['Shell tricks', ['export', 'unset', 'man', 'true', 'false', 'test', '[', 'sudo', 'chmod', 'chown', 'cowsay']],
    ]
    out(ctx, `\n${C}TakoShell command scroll${D} — the tools you have unlocked so far:\n\n`)
    for (const [title, cmds] of groups) {
      out(ctx, `  ${title}:\n    `)
      const line = cmds.filter((c) => c in COMMANDS).join('  ')
      out(ctx, line + '\n\n')
    }
    out(ctx, `Tip: ${C}man <command>${D} explains any of these. ${C}help${D} never judges.\n\n`)
    return 0
  },
}

const manCmd: CmdDef = {
  brief: 'read the manual page for a command',
  run: async (ctx) => {
    const topic = ctx.argv[1]
    if (!topic) {
      err(ctx, 'What manual page do you want?\nFor example, try ' + '\x1b[1mman man\x1b[0m.\n')
      return 1
    }
    const { MAN_PAGES } = await import('./manpages')
    const page = MAN_PAGES[topic]
    if (!page) {
      err(ctx, `No manual entry for ${topic}\n`)
      return 1
    }
    out(ctx, renderManPlain(page, topic))
    return 0
  },
}

export function renderManPlain(page: ManPage, topic: string): string {
  let s = ''
  s += `${topic.toUpperCase()}(1)\n\n`
  s += `NAME\n    ${page.name}\n\n`
  s += `SYNOPSIS\n    ${page.synopsis}\n\n`
  s += `DESCRIPTION\n`
  for (const line of page.description) s += `    ${line}\n`
  s += '\n'
  if (page.options?.length) {
    s += `OPTIONS\n`
    for (const [flag, expl] of page.options) s += `    ${flag}\n        ${expl}\n`
    s += '\n'
  }
  if (page.examples?.length) {
    s += `EXAMPLES\n`
    for (const [cmd, expl] of page.examples) s += `    ${cmd}\n        ${expl}\n`
    s += '\n'
  }
  if (page.note) s += `NOTE\n    ${page.note}\n\n`
  return s
}

const testCmd: CmdDef = {
  brief: 'check a condition (used in scripts)',
  run: (ctx) => {
    let args = ctx.argv[0] === '[' ? ctx.argv.slice(1) : ctx.argv.slice(1)
    if (ctx.argv[0] === '[' && args[args.length - 1] === ']') args = args.slice(0, -1)
    return evalTest(args) ? 0 : 1
  },
}

function evalTest(args: string[]): boolean {
  if (args.length === 0) return false
  if (args[0] === '!') return !evalTest(args.slice(1))
  if (args.length === 1) return args[0].length > 0
  if (args.length === 2) {
    const [op, v] = args
    const sessFile = (test: (n: FsNode) => boolean) => {
      // no session access here; handled by caller passing through argv only.
      // file tests are resolved via the session in run(); this branch should
      // not normally execute.
      void test
      return false
    }
    void sessFile
    switch (op) {
      case '-z':
        return v.length === 0
      case '-n':
        return v.length > 0
      default:
        return false
    }
  }
  if (args.length === 3) {
    const [a, op, b] = args
    switch (op) {
      case '=':
      case '==':
        return a === b
      case '!=':
        return a !== b
      case '-eq':
        return num(a) === num(b)
      case '-ne':
        return num(a) !== num(b)
      case '-gt':
        return num(a) > num(b)
      case '-ge':
        return num(a) >= num(b)
      case '-lt':
        return num(a) < num(b)
      case '-le':
        return num(a) <= num(b)
      case '-a':
        return (a !== '' || true) && (b !== '' || true) && a !== '0' ? true : true
      default:
        return false
    }
  }
  return false
}

const num = (s: string) => parseInt(s, 10) || 0

// file tests need fs access — handled by making test/[ intercept in run():
// evalTest above covers string/number tests; -f/-d/-e go through ctx.
const testCtxCmd: CmdDef = {
  ...testCmd,
  run: (ctx) => {
    let args = ctx.argv[0] === '[' ? ctx.argv.slice(1) : ctx.argv.slice(1)
    if (ctx.argv[0] === '[' && args[args.length - 1] === ']') args = args.slice(0, -1)
    const fileTest = (flag: string, path: string): boolean | null => {
      if (!['-e', '-f', '-d', '-r', '-w', '-x'].includes(flag)) return null
      const tildeFixed = path.startsWith('~') ? userHome(ctx.io.user) + path.slice(1) : path
      const abs = absResolve(S(ctx), tildeFixed)
      const node = S(ctx).fs.tryGet(abs, ctx.io.user)
      if (node === null) return false
      if (flag === '-e') return true
      if (flag === '-f') return node.kind === 'file'
      if (flag === '-d') return node.kind === 'dir'
      if (flag === '-r') return permOf(node, ctx.io.user).r
      if (flag === '-w') return permOf(node, ctx.io.user).w
      if (flag === '-x') return permOf(node, ctx.io.user).x
      return null
    }
    for (let i = 0; i + 1 < args.length; i++) {
      const r = fileTest(args[i], args[i + 1])
      if (r !== null) return r ? 0 : 1
    }
    return evalTest(args) ? 0 : 1
  },
}

const chmodCmd: CmdDef = {
  brief: 'change permission bits of files',
  run: (ctx) => {
    const args = ctx.argv.slice(1)
    if (args.length < 2) {
      err(ctx, 'chmod: missing operand\n')
      return 1
    }
    const modeArg = args[0]
    let rc = 0
    for (const t of args.slice(1)) {
      const abs = absResolve(S(ctx), t)
      const node = S(ctx).fs.tryGet(abs, ctx.io.user)
      if (!node) {
        err(ctx, `chmod: cannot access '${t}': No such file or directory\n`)
        rc = 1
        continue
      }
      let mode: number | null = null
      if (/^[0-7]{3,4}$/.test(modeArg)) {
        mode = parseInt(modeArg, 8)
      } else {
        const m = /^([ugoa]*)([+-=])([rwx]+)$/.exec(modeArg)
        if (m) {
          const [, who, op, bitsStr] = m
          const add =
            (bitsStr.includes('r') ? 4 : 0) | (bitsStr.includes('w') ? 2 : 0) | (bitsStr.includes('x') ? 1 : 0)
          const shifts =
            who === '' || who.includes('a')
              ? [6, 3, 0]
              : who.includes('u')
                ? [6]
                : who.includes('g')
                  ? [3]
                  : [0]
          let newMode = node.mode
          for (const sh of shifts) {
            const cur = (node.mode >> sh) & 7
            const next = op === '+' ? cur | add : op === '-' ? cur & ~add & 7 : add
            newMode = (newMode & ~(7 << sh)) | (next << sh)
          }
          mode = newMode
        }
      }
      if (mode === null) {
        err(ctx, `chmod: invalid mode: '${modeArg}'\n`)
        rc = 1
        continue
      }
      try {
        S(ctx).fs.chmodPath(abs, mode, ctx.io.user)
      } catch (e) {
        err(ctx, `chmod: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    return rc
  },
}

const chownCmd: CmdDef = {
  brief: 'change file ownership (usually needs sudo)',
  run: (ctx) => {
    const args = ctx.argv.slice(1)
    if (args.length < 2) {
      err(ctx, 'chown: missing operand\n')
      return 1
    }
    const spec = args[0]
    const [owner, group] = spec.split(':')
    let rc = 0
    for (const t of args.slice(1)) {
      try {
        S(ctx).fs.chownPath(absResolve(S(ctx), t), owner, group ?? owner, ctx.io.user)
      } catch (e) {
        err(ctx, `chown: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    return rc
  },
}

/** Full-screen apps that only exist in the interactive terminal. */
const appStub = (name: string, usage: string): CmdDef => ({
  brief: `open ${name} (interactive)`,
  run: (ctx) => {
    err(ctx, `${name} opens a full-screen editor in the terminal pane.\n${usage}\n`)
    return 0
  },
})

const scriptRunner: CmdDef = {
  brief: 'run a shell script',
  run: async (ctx) => {
    const target = ctx.argv[1]
    if (!target) {
      err(ctx, 'bash: missing script path\n')
      return 1
    }
    const abs = absResolve(S(ctx), target)
    const node = S(ctx).fs.tryGet(abs, ctx.io.user)
    if (!node || node.kind !== 'file') {
      err(ctx, `bash: ${target}: No such file or directory\n`)
      return 127
    }
    return S(ctx).runScriptFile(node.content, ctx.argv.slice(2), ctx.io, basename(target))
  },
}

// ---- registry ----------------------------------------------------------------

export const COMMANDS: Record<string, CmdDef> = {
  help: helpCmd,
  pwd,
  cd,
  ls,
  cat,
  mkdir,
  chmod: chmodCmd,
  chown: chownCmd,
  bash: scriptRunner,
  sh: scriptRunner,
  nano: appStub('nano', 'usage: nano FILE — arrows move, Ctrl+O saves, Ctrl+X exits'),
  vim: appStub('vim', 'usage: vim FILE — i to type, Esc then :wq to save & quit'),
  vi: appStub('vi', 'usage: vi FILE (same as vim here)'),
  top: appStub('top', 'usage: top — q quits'),
  ...EXTRA_COMMANDS,
  ...NETSEC_COMMANDS,
  kill: killCmdEx,
  rmdir,
  touch,
  rm,
  cp,
  mv,
  echo,
  grep,
  head,
  tail,
  wc,
  sort,
  uniq,
  cut,
  tr: trCmd,
  whoami,
  id,
  groups,
  hostname,
  uname,
  date: dateCmd,
  env: envCmd,
  export: exportCmd,
  unset: unsetCmd,
  history: historyCmd,
  which,
  man: manCmd,
  true: trueCmd,
  false: falseCmd,
  test: testCtxCmd,
  '[': testCtxCmd,
  sleep: sleepCmd,
  jobs: jobsCmd,
  fg: fgCmd,
  clear: clearCmd,
}

/** Command names offered by tab completion, in a friendly order. */
export function commandNames(): string[] {
  return Object.keys(COMMANDS).sort()
}
