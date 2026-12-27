// ---------------------------------------------------------------------------
// cmdkit.ts — the pieces every command module needs: the CmdCtx/CmdDef
// contracts and the tiny out/err/flag helpers. A LEAF module on purpose:
// command files (commands-git etc.) import from here instead of from
// commands.ts, so the COMMANDS registry can spread them without a circular
// import (the dev-server TDZ crash of Dec 2026).
// ---------------------------------------------------------------------------

import { joinPath, permOf, FsError } from './fs'
import type { Io, ShellSession } from './shell'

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
