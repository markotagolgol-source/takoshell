// ---------------------------------------------------------------------------
// content/types.ts — the CONTENT FORMAT. Pure data: no engine imports.
// A future subject (Python, Git, ...) ships as another content pack in this
// same shape; the engine never hardcodes mission ids. This is the seam that
// keeps TakoShell from becoming a single-subject app by accident.
//
// Authoring laws (enforced by review, not by types):
//   * TEACH FIRST: guided steps show the command and explain its purpose BEFORE
//     asking for it. The learner never guesses (Marko, first playtest, Dec 2026).
//     Riddles/guessing belong to puzzle and scenario missions, never lesson one.
//   * no text block longer than ~2 lines before hands-on action
//   * every new term gets one plain-English line where it first appears
//   * hints follow the ladder: idea → tool → example (solution on request only)
//   * the learner types a real command within 60 seconds of any mission
// ---------------------------------------------------------------------------

export type MissionType = 'guided' | 'puzzle' | 'scenario' | 'playground'

/**
 * A win condition. Checks are evaluated against live sandbox state after
 * every command — never string-matched against "the right command", so
 * alternate correct paths (`cd ~/dojo` vs `cd /home/tako/dojo`) both pass.
 * Patterns are plain strings interpreted as RegExp (keeps content JSON-safe).
 */
export type Check =
  | { kind: 'cmdRan'; pattern: string }
  | { kind: 'cwdIs'; path: string }
  | { kind: 'fileExists'; path: string; fileKind?: 'file' | 'dir' }
  | { kind: 'fileMissing'; path: string }
  | { kind: 'fileContains'; path: string; pattern: string }
  | { kind: 'fileNotContains'; path: string; pattern: string }
  | { kind: 'fileIs'; path: string; content: string }
  | { kind: 'fileModeIs'; path: string; mode: string }
  | { kind: 'fileOwnerIs'; path: string; owner: string }
  | { kind: 'procKilled'; pid: number }
  | { kind: 'pkgInstalled'; name: string }
  | { kind: 'pkgAbsent'; name: string }
  | { kind: 'fwEnabled'; enabled: boolean }
  | { kind: 'fwRule'; pattern: string }
  | { kind: 'hostnameIs'; name: string }
  | { kind: 'serviceActive'; name: string; active: boolean }
  | { kind: 'cronHas'; pattern: string }
  | { kind: 'distinctCmds'; min: number }
  | { kind: 'gitBranchIs'; branch: string; path?: string }
  | { kind: 'gitCommitCount'; min: number; branch?: string; path?: string }
  | { kind: 'gitClean'; path?: string }
  | { kind: 'gitStagedHas'; file: string; path?: string }
  | { kind: 'gitCommitHas'; msgPattern?: string; file?: string; path?: string }
  | { kind: 'gitRemoteIs'; url: string; name?: string; path?: string }
  | { kind: 'gitPushed'; branch?: string; name?: string; path?: string }
  | { kind: 'gitTagIs'; tag: string; path?: string }
  | { kind: 'ghAuth' }
  | { kind: 'ghPr'; state: 'open' | 'merged'; titlePattern?: string; number?: number; repo?: string }
  | { kind: 'outputMatches'; pattern: string }
  | { kind: 'exitCodeIs'; code: number }
  | { kind: 'allOf'; checks: Check[] }
  | { kind: 'anyOf'; checks: Check[] }
  | { kind: 'someFileBesides'; dir: string; exclude: string[] }

export interface HintLadder {
  /** nudge 1: point at the idea, no tool names */
  idea: string
  /** nudge 2: name the tool / command */
  tool: string
  /** nudge 3: show a similar or exact example */
  example: string
  /** the full answer, shown only on explicit request */
  solution: string
}

/**
 * A scenario prop file for absoluteSeed: plain content, plus an optional
 * DECLARED size in bytes so `ls`/`du`/`df` can report the story's numbers
 * (a "448M runaway log") without the snapshot actually carrying 448M.
 */
export interface SeedFile {
  content?: string
  size?: number
}

/**
 * What df -h reports while this mission is loaded. Used = baselineMb plus the
 * island's declared file sizes — live, so cleaning the hog drops the Use%.
 * Omitted = the default big island disk (the teaching background number).
 */
export interface MissionDisk {
  totalMb: number
  baselineMb: number
}

export interface Step {
  id: string
  /** one action, one or two lines max */
  text: string
  /**
   * TEACH-FIRST (Marko's law): in guided missions the exact command is SHOWN,
   * never withheld. The learner types it and watches it work.
   */
  command?: string
  /** one plain line: what the command does + why a real human uses it */
  teach?: string
  /** expected output shown as a "You should see" block — no surprises */
  expect?: string
  /** optional gotcha/variation shown under the teach line */
  note?: string
  check: Check
  hints: HintLadder
}

export interface Goal {
  /** what "done" means, stated as an outcome (puzzle/scenario missions) */
  text: string
  check: Check
  hints: HintLadder
}

/**
 * A git repository description a mission can seed (Git & GitHub course):
 * a linear history on the default branch, optional extra branches and tags,
 * and optional github remotes whose history may run AHEAD of the local clone
 * (the pull/push-rejected lessons).
 */
export interface GitSeedCommit {
  msg: string
  files?: Record<string, string>
  delete?: string[]
}

export interface GitSeedSpec {
  /** repo root: ~-relative ('ship-log') or absolute. Omit it when the mission
   *  only needs remote githubRepos (the clone lessons start with no local repo) */
  dir?: string
  defaultBranch?: string
  author?: string
  commits?: GitSeedCommit[]
  branches?: { name: string; from?: string; at?: number; commits?: GitSeedCommit[] }[]
  tags?: { name: string; at?: number }[]
  /** the repo wakes up ALREADY mid-conflict, merging this branch in */
  mergeConflict?: { branch: string }
  /** HEAD parked at this (0-based, oldest-first) commit — later ones remain
   *  reflog-recoverable orphans (the rescue lessons) */
  startAt?: number
  remotes?: {
    name: string
    url: string
    /** commits that exist ONLY on the remote (local repo is behind) */
    ahead?: GitSeedCommit[]
    /** local branches already mirrored on the remote (pushed in a past mission) */
    pushedBranches?: string[]
    /** pull requests that already exist on github (a past mission opened them) */
    prs?: { title: string; body?: string; head: string; base?: string }[]
  }[]
  /** standalone repositories on the simulated github (clone lessons) */
  githubRepos?: {
    url: string
    defaultBranch?: string
    commits: GitSeedCommit[]
  }[]
}

/**
 * A fresh exercise set served by "🔁 Need more practice". Anything omitted
 * falls back to the lesson version — a practice set swaps the seed data AND
 * the steps/goal so the learner solves NEW exercises, not the same ones.
 */
export interface MissionPractice {
  /** short quest-log tag while this set is loaded, e.g. "a new intruder" */
  label?: string
  /** replaces story lines while practicing (goal/scenario missions) */
  story?: string[]
  /** replaces briefing lines while practicing */
  briefing?: string[]
  /** replaces the terminal motd while practicing */
  motd?: string[]
  /** replaces the home-relative sandbox seed */
  seed?: Record<string, unknown>
  /** replaces the absolute-path seed (scenarios) */
  absoluteSeed?: Record<string, string | SeedFile>
  /** replacement fake process seed */
  procSeed?: { pid: number; user?: string; cmd: string; cpu?: number; mem?: number }[]
  /** replacement guided steps */
  steps?: Step[]
  /** replacement puzzle/scenario goal */
  goal?: Goal
  /** replacement df -h sizes (defaults to the lesson's) */
  disk?: MissionDisk
  /** replacement git repository seed (Git & GitHub course) */
  gitSeed?: GitSeedSpec
  /** golden path that completes this set (drives the robot test) */
  solution: string[]
}

export interface Mission {
  id: string
  chapterId: string
  type: MissionType
  title: string
  emoji: string
  /** 1–3 short lines of story. Optional for guided missions. */
  story?: string[]
  /** 1–4 short briefing blocks shown before the terminal takes over */
  briefing: string[]
  /** lines printed inside the terminal on first boot of this mission */
  motd?: string[]
  /** extra files layered onto the base island (content: string = file) */
  seed?: Record<string, unknown>
  /** extra fake processes for ps/top scenarios (chapter 6) */
  procSeed?: { pid: number; user?: string; cmd: string; cpu?: number; mem?: number }[]
  /** files OUTSIDE /home/tako (scenarios): absolute path -> content, or a
   *  SeedFile with a declared size when the story quotes a number */
  absoluteSeed?: Record<string, string | SeedFile>
  /** df -h sizes for this mission (scenarios where the story names a disk
   *  state — "the island is nearly full"); lesson value unless practiced over */
  disk?: MissionDisk
  /** a pre-built git repository the mission starts in (Git & GitHub course) */
  gitSeed?: GitSeedSpec
  /** guided missions use steps; puzzle/scenario use goal */
  steps?: Step[]
  goal?: Goal
  /** alternate exercise set for "🔁 Need more practice" runs */
  practice?: MissionPractice
  /** full rotation of practice sets (practice is variant 0). "🔁 Need more
   *  practice" serves the NEXT one each time — every replay means NEW
   *  problems, never a rerun of the set the learner just finished. */
  practiceVariants?: MissionPractice[]
  xp: number
  /** extra badge granted on completion (rare — capstones and milestones) */
  badge?: string
  /** playground missions: suggested experiments instead of steps */
  suggestions?: string[]
}

export interface Chapter {
  id: string
  title: string
  emoji: string
  blurb: string
  /** missions shipped in this slice */
  missions: Mission[]
  /** titles announced on the map for missions still to be written */
  planned?: string[]
  /** when true, the whole chapter is locked on the map */
  locked?: boolean
}

/**
 * A course ("category" on the map): a themed group of chapters. Courses are a
 * display grouping — the engine still unlocks chapters strictly in flat
 * CHAPTERS order, so finishing course 1 is exactly what opens course 2.
 */
export interface Course {
  id: string
  title: string
  emoji: string
  blurb: string
  /** chapter ids in play order, all of them also present in CHAPTERS */
  chapterIds: string[]
}
