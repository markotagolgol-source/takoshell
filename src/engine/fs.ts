// ---------------------------------------------------------------------------
// fs.ts — the virtual Linux filesystem (VFS) at the heart of the sandbox.
// Plain data + pure operations: serializable to JSON so a learner's island
// can be snapshotted and restored exactly where they left off.
//
// Contract: mutators/lookups take ABSOLUTE paths (the shell layer resolves
// ~, $VARS, relative paths, and globs before calling in).
// ---------------------------------------------------------------------------

export type NodeKind = 'dir' | 'file'

export interface FsNode {
  name: string
  kind: NodeKind
  mode: number // permission bits, e.g. 0o644
  uid: string // owner username
  gid: string // group name
  mtime: number // epoch ms
  content: string // file content ('' for dirs)
  children: FsNode[] // dir children
  /** declared size in bytes (scenario props: a "448M log" of 4 real bytes);
   *  absent = the content length is the truth */
  size?: number
}

export interface FileSpec {
  content?: string
  mode?: number
  uid?: string
  gid?: string
  kind?: NodeKind
  mtime?: number
  size?: number
}

/** A tree description: string = file content, object = dir or FileSpec. */
export type FsSpec = { [name: string]: FsSpec | string | FileSpec }

const SPEC_KEYS = new Set(['content', 'mode', 'uid', 'gid', 'kind', 'mtime', 'size'])

function isFileSpec(v: unknown): v is FileSpec {
  const keys = typeof v === 'object' && v !== null ? Object.keys(v as object) : []
  // an empty object {} means an empty DIRECTORY (e.g. ~/Documents)
  return keys.length > 0 && keys.every((k) => SPEC_KEYS.has(k))
}

export class FsError extends Error {}

export interface UserEntry {
  uid: number
  gid: number
  groups: string[]
  home: string
  realName: string
}

export const USERS: Record<string, UserEntry> = {
  root: { uid: 0, gid: 0, groups: ['root'], home: '/root', realName: 'root' },
  tako: { uid: 1000, gid: 1000, groups: ['tako', 'sudo'], home: '/home/tako', realName: 'Tako Octopus' },
}

const now = () => Date.now()

export function dirNode(name: string, mode = 0o755, uid = 'root', gid = 'root'): FsNode {
  return { name, kind: 'dir', mode, uid, gid, mtime: now(), content: '', children: [] }
}

export function fileNode(
  name: string,
  content = '',
  mode = 0o644,
  uid = 'tako',
  gid = 'tako',
): FsNode {
  return { name, kind: 'file', mode, uid, gid, mtime: now(), content, children: [] }
}

/** e.g. /home/tako → ['home','tako'] */
export function segments(path: string): string[] {
  return path.split('/').filter((s) => s.length > 0)
}

export function basename(path: string): string {
  const s = segments(path)
  return s.length ? s[s.length - 1] : '/'
}

export function parentPath(path: string): string {
  const s = segments(path)
  if (s.length === 0) return '/'
  return '/' + s.slice(0, -1).join('/')
}

export function joinPath(a: string, b: string): string {
  if (b.startsWith('/')) return normalize(b)
  return normalize(a + '/' + b)
}

/** What ls/du/df report for a node: the declared size if the content authored
 *  one, else the real content length. Dirs report 0 (du adds its own block). */
export function fileSize(n: FsNode): number {
  if (n.kind !== 'file') return 0
  return n.size ?? n.content.length
}

/** Lexical normalization: collapses //, ., .. (clamped at /). */
export function normalize(path: string): string {
  const out: string[] = []
  for (const seg of segments(path)) {
    if (seg === '.') continue
    if (seg === '..') out.pop()
    else out.push(seg)
  }
  return '/' + out.join('/')
}

/** Expand leading ~ (and ~user). Throws on unknown user. */
export function expandTilde(p: string, home: string): string {
  if (p === '~') return home
  if (p.startsWith('~/')) return home + p.slice(1)
  if (p.startsWith('~')) {
    const name = p.slice(1).split('/')[0]
    const u = USERS[name]
    if (!u) throw new FsError(`${p}: No such user`)
    return u.home + p.slice(1 + name.length)
  }
  return p
}

export interface Perm {
  r: boolean
  w: boolean
  x: boolean
}

/** Which of r/w/x does `user` have on this node? Root bypasses everything. */
export function permOf(node: FsNode, user: string): Perm {
  if (user === 'root') return { r: true, w: true, x: true }
  const u = USERS[user]
  if (!u) {
    const bits = node.mode & 7
    return { r: !!(bits & 4), w: !!(bits & 2), x: !!(bits & 1) }
  }
  let shift: number
  if (node.uid === user) shift = 6
  // group ownership is stored as a group NAME (tako's primary group is 'tako')
  else if (node.gid === user || u.groups.includes(node.gid)) shift = 3
  else shift = 0
  const bits = (node.mode >> shift) & 7
  return { r: !!(bits & 4), w: !!(bits & 2), x: !!(bits & 1) }
}

export function modeString(node: FsNode): string {
  const k = node.kind === 'dir' ? 'd' : '-'
  const trip = (bits: number) =>
    `${bits & 4 ? 'r' : '-'}${bits & 2 ? 'w' : '-'}${bits & 1 ? 'x' : '-'}`
  return k + trip((node.mode >> 6) & 7) + trip((node.mode >> 3) & 7) + trip(node.mode & 7)
}

export class Fs {
  root: FsNode

  constructor() {
    this.root = dirNode('/', 0o755, 'root', 'root')
  }

  static fromSpec(spec: FsSpec, owner = 'tako'): Fs {
    const fs = new Fs()
    fs.applySpec(fs.root, spec, owner)
    return fs
  }

  /**
   * Merge a content-authored spec into an existing tree (mission seeds).
   * Idempotent: existing files are left alone; dir specs MERGE into existing
   * dirs, so re-opening a mission never duplicates. With replaceFilesWithDirs,
   * a 0-byte file blocking a dir-spec (a bug from older saves) is replaced by
   * the seeded directory.
   */
  applySpec(
    dir: FsNode,
    spec: FsSpec,
    owner: string,
    opts: { replaceFilesWithDirs?: boolean } = {},
  ) {
    for (const [name, v] of Object.entries(spec)) {
      const existing = this.child(dir, name)
      if (typeof v === 'string') {
        if (!existing) dir.children.push(fileNode(name, v, 0o644, owner, owner))
      } else if (isFileSpec(v)) {
        const f = v as FileSpec
        if (existing) continue
        const node =
          (f.kind ?? 'file') === 'dir'
            ? dirNode(name, f.mode ?? 0o755, f.uid ?? owner, f.gid ?? owner)
            : fileNode(name, f.content ?? '', f.mode ?? 0o644, f.uid ?? owner, f.gid ?? owner)
        if (f.mtime) node.mtime = f.mtime
        if (f.size !== undefined) node.size = f.size
        dir.children.push(node)
      } else {
        // dir spec — merge into an existing dir, or replace a blocking file
        let d: FsNode | null = existing && existing.kind === 'dir' ? existing : null
        if (!d) {
          if (existing) {
            const isZeroFile =
              existing.kind === 'file' && existing.content === '' && opts.replaceFilesWithDirs
            if (!isZeroFile) continue
            dir.children = dir.children.filter((c) => c !== existing)
          }
          d = dirNode(name, 0o755, owner, owner)
          dir.children.push(d)
        }
        this.applySpec(d, v as FsSpec, owner, opts)
      }
    }
  }

  // ---- lookup ------------------------------------------------------------

  /** Resolve a path lexically (caller has already expanded ~ and $VARS). */
  resolve(cwd: string, target: string): string {
    if (!target) return cwd
    return normalize(target.startsWith('/') ? target : cwd + '/' + target)
  }

  /** Walk to a node, enforcing execute (traverse) permission on each dir. */
  get(path: string, user = 'tako'): FsNode {
    const segs = segments(path)
    let node = this.root
    let walked = '/'
    for (const seg of segs) {
      if (node.kind !== 'dir') throw new FsError(`${path}: Not a directory`)
      if (!permOf(node, user).x) throw new FsError(`${walked}: Permission denied`)
      const next = node.children.find((c) => c.name === seg)
      if (!next) throw new FsError(`${path}: No such file or directory`)
      walked = walked === '/' ? '/' + seg : walked + seg
      node = next
    }
    return node
  }

  tryGet(path: string, user = 'tako'): FsNode | null {
    try {
      return this.get(path, user)
    } catch {
      return null
    }
  }

  exists(path: string, user = 'tako'): boolean {
    return this.tryGet(path, user) !== null
  }

  child(dir: FsNode, name: string): FsNode | null {
    return dir.children.find((c) => c.name === name) ?? null
  }

  // ---- mutation ----------------------------------------------------------

  private parentFor(path: string, user: string): { dir: FsNode; name: string } {
    const p = parentPath(path)
    const name = basename(path)
    if (!name || name === '/') throw new FsError(`${path}: Invalid argument`)
    const dir = this.get(p, user)
    if (dir.kind !== 'dir') throw new FsError(`${path}: Not a directory`)
    if (!permOf(dir, user).w) throw new FsError(`'${basename(path)}': Permission denied`)
    return { dir, name }
  }

  mkdir(path: string, opts: { recursive?: boolean; user?: string; mode?: number } = {}): void {
    const user = opts.user ?? 'tako'
    if (this.exists(path, user)) {
      if (opts.recursive) return
      throw new FsError(`cannot create directory '${basename(path)}': File exists`)
    }
    const parent = parentPath(path)
    if (segments(parent).length > 0 && !this.exists(parent, user)) {
      if (!opts.recursive)
        throw new FsError(
          `cannot create directory '${basename(path)}': No such file or directory`,
        )
      this.mkdir(parent, { recursive: true, user })
    }
    const { dir, name } = this.parentFor(path, user)
    dir.children.push(dirNode(name, opts.mode ?? 0o755, user, user))
  }

  createFile(path: string, content: string, opts: { user?: string; mode?: number } = {}): FsNode {
    const user = opts.user ?? 'tako'
    // POSIX-ish nuance the lessons rely on: OVERWRITING/APPENDING to an
    // existing file needs write on the FILE, not on the parent directory
    // (that is why chown-ing a file lets you edit it even inside a
    // directory you cannot write to).
    const existing = this.tryGet(path, user)
    if (existing && existing.kind === 'file') {
      if (!permOf(existing, user).w) throw new FsError(`${path}: Permission denied`)
      existing.content = content
      existing.mtime = now()
      return existing
    }
    const { dir, name } = this.parentFor(path, user)
    if (existing && existing.kind === 'dir') throw new FsError(`${path}: Is a directory`)
    const f = fileNode(name, content, opts.mode ?? 0o644, user, user)
    dir.children.push(f)
    return f
  }

  /** Create a file at an absolute path, creating parent dirs as needed
   *  (used for scenario seeds outside /home — e.g. /var/log, /etc). */
  createFileDeep(path: string, content: string, owner: string): void {
    const dir = parentPath(path)
    const parts = segments(dir)
    let cur = this.root
    for (const seg of parts) {
      const next = this.child(cur, seg)
      if (!next || next.kind !== 'dir') {
        const d = dirNode(seg, 0o755, owner, owner)
        cur.children.push(d)
        cur = d
      } else cur = next
    }
    const f = fileNode(basename(path), content, 0o644, owner, owner)
    cur.children = cur.children.filter((c) => c.name !== f.name)
    cur.children.push(f)
  }

  touch(path: string, user = 'tako'): void {
    const node = this.tryGet(path, user)
    if (node) {
      if (!permOf(node, user).w)
        throw new FsError(`cannot touch '${basename(path)}': Permission denied`)
      node.mtime = now()
      return
    }
    this.createFile(path, '', { user })
  }

  unlink(path: string, opts: { recursive?: boolean; user?: string } = {}): void {
    const user = opts.user ?? 'tako'
    const { dir, name } = this.parentFor(path, user)
    const node = this.child(dir, name)
    if (!node) throw new FsError(`cannot remove '${name}': No such file or directory`)
    if (node.kind === 'dir') {
      if (!opts.recursive) throw new FsError(`cannot remove '${name}': Is a directory`)
      if (!permOf(node, user).w)
        throw new FsError(`cannot remove '${name}': Permission denied`)
    }
    dir.children = dir.children.filter((c) => c !== node)
  }

  private cloneInto(node: FsNode): FsNode {
    return { ...node, children: node.children.map((c) => this.cloneInto(c)) }
  }

  /** Copy node at abs src to abs dst (dst must not be an existing dir). */
  copy(src: string, dst: string, opts: { recursive?: boolean; user?: string } = {}): void {
    const user = opts.user ?? 'tako'
    const node = this.get(src, user)
    if (node.kind === 'dir' && !opts.recursive)
      throw new FsError(`-r not specified; omitting directory '${basename(src)}'`)
    if (!permOf(node, user).r)
      throw new FsError(`cannot open '${basename(src)}': Permission denied`)

    const clone = this.cloneInto(node)
    const { dir, name } = this.parentFor(dst, user)
    const existing = this.child(dir, name)
    if (existing) dir.children = dir.children.filter((c) => c !== existing)
    clone.name = name
    clone.uid = user
    clone.gid = user
    dir.children.push(clone)
  }

  /** Move/rename node at abs src to abs dst (dst must not be an existing dir). */
  move(src: string, dst: string, user = 'tako'): void {
    const node = this.get(src, user)
    const srcDir = this.get(parentPath(src), user)
    if (!permOf(srcDir, user).w)
      throw new FsError(`cannot move '${basename(src)}': Permission denied`)

    const { dir, name } = this.parentFor(dst, user)
    const existing = this.child(dir, name)
    if (existing && existing.kind === 'dir' && node.kind !== 'dir')
      throw new FsError(`cannot overwrite directory '${name}' with non-directory`)
    if (existing) dir.children = dir.children.filter((c) => c !== existing)
    // remove from the SOURCE directory (cross-directory mv) — filtering the
    // destination here was the bug that left the original in place
    srcDir.children = srcDir.children.filter((c) => c !== node)
    node.name = name
    node.uid = user
    node.gid = user
    dir.children.push(node)
  }

  chmodPath(path: string, mode: number, user = 'tako'): void {
    const node = this.get(path, user)
    if (user !== 'root' && node.uid !== user)
      throw new FsError(`changing permissions of '${basename(path)}': Operation not permitted`)
    node.mode = mode
  }

  chownPath(path: string, uid: string, gid: string, user = 'tako'): void {
    if (user !== 'root')
      throw new FsError(`changing ownership of '${basename(path)}': Operation not permitted`)
    const node = this.get(path, user)
    node.uid = uid
    node.gid = gid
  }

  /** Protect the learner from nuking the ground they stand on (sandbox rule). */
  isCwdOrAncestor(path: string, cwd: string): boolean {
    return cwd === path || cwd.startsWith(path === '/' ? '/' : path + '/')
  }

  // ---- serialization -----------------------------------------------------

  serialize(): string {
    const ser = (n: FsNode): unknown => ({
      n: n.name,
      k: n.kind,
      m: n.mode.toString(8),
      u: n.uid,
      g: n.gid,
      t: n.mtime,
      c: n.kind === 'file' ? n.content : undefined,
      s: n.size,
      ch: n.kind === 'dir' ? n.children.map(ser) : undefined,
    })
    return JSON.stringify(ser(this.root))
  }

  static hydrate(json: string): Fs {
    const de = (x: any): FsNode => ({
      name: x.n,
      kind: x.k,
      mode: parseInt(x.m, 8),
      uid: x.u,
      gid: x.g,
      mtime: x.t,
      content: x.c ?? '',
      size: x.s,
      // self-heal snapshots polluted by duplicate seeding (pre-fix saves)
      children: x.ch
        ? deChildren(x.ch)
        : [],
    })
    const deChildren = (ch: any[]): FsNode[] => {
      const nodes = ch.map(de)
      const seen = new Set<string>()
      const out: FsNode[] = []
      for (const n of nodes) {
        if (seen.has(n.name)) continue
        seen.add(n.name)
        out.push(n)
      }
      return out
    }
    const fs = new Fs()
    fs.root = de(JSON.parse(json))
    return fs
  }
}

export function userHome(user: string): string {
  return USERS[user]?.home ?? `/home/${user}`
}
