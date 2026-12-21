// ---------------------------------------------------------------------------
// checker.ts — evaluates content-authored win conditions against the live
// sandbox. State-based, not string-based: any correct path passes.
// ---------------------------------------------------------------------------

import { basename, joinPath, normalize, permOf } from '../engine/fs'
import { ShellSession, CommandEvent } from '../engine/shell'
import { Check } from '../content/types'

export interface CheckCtx {
  sess: ShellSession
  evt: CommandEvent
}

function resolvePath(sess: ShellSession, p: string): string {
  const home = p === '~' ? sess.env.HOME : p.startsWith('~/') ? sess.env.HOME + p.slice(1) : p
  if (home.startsWith('/')) return normalize(home)
  return normalize(joinPath(sess.cwd, p))
}

function fileCheck(sess: ShellSession, path: string, user: string) {
  const abs = resolvePath(sess, path)
  const node = sess.fs.tryGet(abs, user)
  return { abs, node }
}

export function evalCheck(check: Check, ctx: CheckCtx): boolean {
  const { sess, evt } = ctx
  const user = sess.user
  switch (check.kind) {
    case 'cmdRan': {
      const re = new RegExp(check.pattern)
      return re.test(evt.line.trim())
    }
    case 'cwdIs':
      return normalize(sess.cwd) === normalize(resolvePath(sess, check.path))
    case 'fileExists': {
      const { node } = fileCheck(sess, check.path, user)
      if (!node) return false
      if (check.fileKind === 'dir') return node.kind === 'dir'
      if (check.fileKind === 'file') return node.kind === 'file'
      return true
    }
    case 'fileMissing':
      return fileCheck(sess, check.path, user).node === null
    case 'fileContains': {
      const { node } = fileCheck(sess, check.path, user)
      if (!node || node.kind !== 'file') return false
      if (!permOf(node, user).r) return false
      try {
        return new RegExp(check.pattern).test(node.content)
      } catch {
        return node.content.includes(check.pattern)
      }
    }
    case 'fileNotContains': {
      const { node } = fileCheck(sess, check.path, user)
      if (!node || node.kind !== 'file') return false
      try {
        return !new RegExp(check.pattern).test(node.content)
      } catch {
        return !node.content.includes(check.pattern)
      }
    }
    case 'fileIs': {
      const { node } = fileCheck(sess, check.path, user)
      return !!node && node.kind === 'file' && node.content.replace(/\n+$/, '') === check.content.replace(/\n+$/, '')
    }
    case 'fileModeIs': {
      const { node } = fileCheck(sess, check.path, user)
      if (!node) return false
      const want = parseInt(check.mode, 8)
      return (node.mode & 0o777) === want
    }
    case 'fileOwnerIs': {
      const { node } = fileCheck(sess, check.path, user)
      return !!node && node.uid === check.owner
    }
    case 'procKilled':
      return sess.systemProcs.some((p) => p.pid === check.pid && p.state === 'killed')
    case 'pkgInstalled':
      return sess.installedPkgs.includes(check.name)
    case 'pkgAbsent':
      return !sess.installedPkgs.includes(check.name)
    case 'fwEnabled':
      return sess.fwEnabled === check.enabled
    case 'fwRule': {
      // match canonical rule strings like "allow 22/tcp", "deny from 203.0.113.66"
      try {
        return new RegExp(check.pattern).test(sess.fwRules.join('\n'))
      } catch {
        return sess.fwRules.some((r) => r.includes(check.pattern))
      }
    }
    case 'hostnameIs':
      return sess.env.HOSTNAME === check.name
    case 'serviceActive': {
      // systemd units derive their state from installed packages unless the
      // session has explicitly started/stopped them
      const known: Record<string, string> = { sshd: 'openssh-server', nginx: 'nginx', fail2ban: 'fail2ban' }
      const pkg = known[check.name]
      const seeded = sess.services[check.name]
      const active = seeded ? seeded.active : pkg ? sess.installedPkgs.includes(pkg) : false
      return active === check.active
    }
    case 'cronHas': {
      // match the user's crontab (cronHas is a pattern, not a literal)
      try {
        return new RegExp(check.pattern).test(sess.crontab)
      } catch {
        return sess.crontab.includes(check.pattern)
      }
    }
    case 'distinctCmds': {
      // first word of each command, with the sudo wrapper stripped so
      // `sudo ufw status` counts as having run ufw (playground missions)
      const firsts = new Set(
        sess.history
          .map((l) => l.trim().split(/\s+/).filter((w) => w && w !== 'sudo')[0] ?? '')
          .filter((w) => w),
      )
      return firsts.size >= check.min
    }
    case 'outputMatches': {
      // match against stdout AND stderr (some lessons intentionally show errors,
      // e.g. ch5's "Permission denied" moment), line-anchored so ^/$ work per line
      const combined = evt.stdout + evt.stderr
      try {
        return new RegExp(check.pattern, 'm').test(combined)
      } catch {
        return combined.includes(check.pattern)
      }
    }
    case 'exitCodeIs':
      return evt.rc === check.code
    case 'allOf':
      return check.checks.every((c) => evalCheck(c, ctx))
    case 'anyOf':
      return check.checks.some((c) => evalCheck(c, ctx))
    case 'someFileBesides': {
      // "the learner produced SOME new file here" — lets operations like
      // "rename a.txt" pass under any name the learner chose
      const { node } = fileCheck(sess, check.dir, user)
      if (!node || node.kind !== 'dir') return false
      return node.children.some((c) => c.kind === 'file' && !check.exclude.includes(c.name))
    }
  }
}

/** True if a command event should earn the "Man Page Monk" badge. */
export function isManCommand(line: string): boolean {
  return /^\s*man\s+\S+/.test(line)
}
