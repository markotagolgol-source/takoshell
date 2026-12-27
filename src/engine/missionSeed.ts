// ---------------------------------------------------------------------------
// missionSeed.ts — apply a mission's content seeds to a fresh (or restored)
// sandbox. ONE place for the rules of what a seed does, shared by the mission
// screen and the headless robot test, so the two can never drift apart.
// ---------------------------------------------------------------------------

import { DiskSpec, ShellSession } from './shell'
import { GitSeedSpec, seedGitRepo } from './commands-git'

/**
 * The seed-bearing slice of a mission (structural: the engine never imports
 * content types). Absolute-seed values are a string (content) or an object
 * with a declared display size for ls/du/df.
 */
export interface MissionSeeds {
  seed?: Record<string, unknown>
  absoluteSeed?: Record<string, string | { content?: string; size?: number }>
  procSeed?: { pid: number; user?: string; cmd: string; cpu?: number; mem?: number }[]
  disk?: DiskSpec
  gitSeed?: GitSeedSpec
}

export function applyMissionSeeds(sess: ShellSession, m: MissionSeeds, opts: { restored?: boolean } = {}) {
  const restored = opts.restored ?? false
  if (m.seed) {
    const home = sess.fs.tryGet('/home/tako')
    // restored (older) snapshots re-apply the seed in repair mode: existing
    // files stay, but dirs blocked by 0-byte files get rebuilt
    if (home) {
      sess.fs.applySpec(home, m.seed as Record<string, never>, 'tako', {
        replaceFilesWithDirs: restored,
      })
    }
  }
  if (m.procSeed && !restored) {
    for (const proc of m.procSeed) {
      sess.systemProcs.push({
        pid: proc.pid,
        user: proc.user ?? 'tako',
        cmd: proc.cmd,
        cpu: proc.cpu ?? 1,
        mem: proc.mem ?? 10,
        state: 'running',
      })
    }
  }
  if (m.absoluteSeed) {
    for (const [abs, v] of Object.entries(m.absoluteSeed)) {
      const file = typeof v === 'string' ? { content: v } : v
      const existing = restored ? sess.fs.tryGet(abs) : undefined
      if (existing) {
        // already in the snapshot — but saves from before declared sizes
        // existed still deserve the story's numbers
        if (file.size !== undefined && existing.size === undefined) existing.size = file.size
        continue
      }
      const owner = abs.startsWith('/etc') || abs.startsWith('/var') || abs.startsWith('/root') ? 'root' : 'tako'
      sess.fs.createFileDeep(abs, file.content ?? '', owner)
      if (file.size !== undefined) {
        const node = sess.fs.tryGet(abs)
        if (node) node.size = file.size
      }
    }
  }
  // A seeded git repo lives in the session snapshot like everything else, so a
  // fresh mount builds it once; a restored snapshot that already has the repo
  // (keyed by its root) keeps its state — older snapshots without it get the
  // seed, same defensive rule as absoluteSeed.
  if (m.gitSeed) {
    const dir = m.gitSeed.dir
    const root = dir
      ? dir.startsWith('/')
        ? dir
        : `/home/tako/${dir.replace(/^~\/?/, '')}`
      : null
    if (!root || !restored || !sess.repos[root]) seedGitRepo(sess, m.gitSeed)
  }
  // mission-static (unlike killed procs or written files): re-applied on every
  // mount, fresh or restored, so it never needs to live in the snapshot
  sess.disk = m.disk ?? null
}
