// ---------------------------------------------------------------------------
// glob.ts — wildcard expansion (*, ?, [...]) against the virtual filesystem.
// Bash-style: * does not cross '/', does not match leading dots.
// ---------------------------------------------------------------------------

import { Fs, permOf, segments } from './fs'

export function hasWild(s: string): boolean {
  return /[*?[\\]/.test(s)
}

function segRegex(pat: string): RegExp {
  let re = ''
  for (let i = 0; i < pat.length; i++) {
    const ch = pat[i]
    if (ch === '*') re += '[^/]*'
    else if (ch === '?') re += '[^/]'
    else if (ch === '[') {
      const close = pat.indexOf(']', i)
      if (close === -1) re += '\\['
      else {
        re += pat.slice(i, close + 1)
        i = close
      }
    } else re += ch.replace(/[.+^${}()|\\]/g, '\\$&')
  }
  return new RegExp(`^${re}$`)
}

/**
 * Expand a glob pattern against the fs. Returns matching paths (absolute if
 * the pattern was absolute, else relative to cwd — like bash). If nothing
 * matches, returns the literal pattern (bash default, nullglob off).
 */
export function expandGlob(
  fs: Fs,
  cwd: string,
  pattern: string,
  user: string,
): string[] {
  const absolute = pattern.startsWith('/')
  const parts = segments(pattern)
  const baseDir = absolute ? '/' : cwd

  let current: { path: string; isDir: boolean }[] = [{ path: baseDir, isDir: true }]

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    const isLast = i === parts.length - 1
    const next: { path: string; isDir: boolean }[] = []

    for (const cur of current) {
      if (!cur.isDir) continue
      const dirNode = fs.get(cur.path, user)
      if (!permOf(dirNode, user).r) continue

      if (!hasWild(part)) {
        const child = dirNode.children.find((c) => c.name === part)
        if (child) {
          const p = cur.path === '/' ? '/' + part : cur.path + '/' + part
          next.push({ path: p, isDir: child.kind === 'dir' })
        }
        continue
      }

      const re = segRegex(part)
      const matchesDot = part.startsWith('.')
      for (const child of dirNode.children) {
        if (!matchesDot && child.name.startsWith('.')) continue
        if (!re.test(child.name)) continue
        const p = cur.path === '/' ? '/' + child.name : cur.path + '/' + child.name
        next.push({ path: p, isDir: child.kind === 'dir' })
      }
    }

    current = next
    if (current.length === 0) break
  }

  if (current.length === 0) return [pattern]

  const results = current.map((c) => c.path)
  if (!absolute) {
    // render relative to cwd for display (like bash)
    return results.map((r) => (cwd === '/' ? r.slice(1) : r.slice(cwd.length + 1)))
  }
  return results
}
