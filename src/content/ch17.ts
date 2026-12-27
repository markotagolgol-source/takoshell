// ---------------------------------------------------------------------------
// ch17.ts — Git & GitHub course · Chapter 17: The Ledger (6 missions)
// Foundations: what a repository IS, then init → status → add → commit →
// log → diff → .gitignore. The Shipwrights' story: their ledger remembers
// every version of every plan, forever.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_17: Chapter = {
  id: 'ch17',
  title: 'The Ledger',
  emoji: '📖',
  blurb: 'Meet git — a time machine for your files. Every version, remembered forever.',
  missions: [
    {
      id: 'ch17.m1',
      chapterId: 'ch17',
      type: 'guided',
      title: "The Ship's Ledger",
      emoji: '🐚',
      xp: 60,
      story: [
        'Down at the shipyard, the Shipwrights keep a LEDGER — a book that remembers every version of every plan, forever.',
        '"Boats sink," the chief Shipwright says, "but the ledger never does. Learn its magic: git."',
      ],
      briefing: [
        'git turns an ordinary folder into a REPOSITORY — a folder with a memory. You record snapshots (COMMITS), and you can walk back to any of them, forever.',
        'A commit is a save point you name yourself. In this mission you open your own ledger: init it, stage a page, commit it.',
        'Nothing here can be broken. That is rather the point of git.',
      ],
      motd: [
        '  Mission 1 · The Ship\u2019s Ledger',
        '  The chief Shipwright hands you a blank book.',
        '  "Give it a memory," she says.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Turn an ordinary folder into a repository. Type:',
          cmd: 'git init ship-log',
          teach:
            'git init creates a repository inside a folder — it adds a hidden .git folder that keeps every snapshot. The folder itself stays exactly the same; it just starts REMEMBERING.',
          expect: 'Initialized empty Git repository in /home/tako/ship-log/.git/',
          note: 'A folder with a .git folder inside is a repository. That is the whole test.',
          check: all(
            { kind: 'cmdRan', pattern: '^git init( +[^ ]+)?$' },
            { kind: 'fileExists', path: '/home/tako/ship-log', fileKind: 'dir' },
          ),
        }),
        g({
          id: 's2',
          text: 'Step aboard. Go inside your new repository:',
          cmd: 'cd ship-log',
          teach:
            'git commands run INSIDE a repository — git looks upward from where you stand for a .git folder, so always cd in first. The prompt shows where you are.',
          expect: 'the prompt changes to ~/ship-log',
          check: { kind: 'cwdIs', path: '/home/tako/ship-log' },
        }),
        g({
          id: 's3',
          text: 'The ledger needs a first page. Write one:',
          cmd: 'echo "Day 1: sighted the bay" > captain.log',
          teach:
            'Nothing git-specific here — a repository is just a folder, so ordinary files work normally. git does not watch your files automatically; it only records what YOU tell it to.',
          expect: '(no output — check with cat captain.log if curious)',
          check: { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'sighted the bay' },
        }),
        g({
          id: 's4',
          text: 'Ask git what it notices. Type:',
          cmd: 'git status',
          teach:
            'git status is the "what does git think is happening?" command. You will type it more than any other git command — it never judges and it always tells the truth.',
          expect: 'On branch main · No commits yet · Untracked files: captain.log',
          note: 'UNTRACKED means: the file exists, but git has not been asked to remember it yet.',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: 'Untracked files' },
          ),
        }),
        g({
          id: 's5',
          text: 'Tell git to remember captain.log — put it in the basket. Type:',
          cmd: 'git add captain.log',
          teach:
            'git add stages a file: it goes into the basket of things the NEXT commit will record. Staging is the deliberate middle step — you choose what each snapshot contains, file by file.',
          expect: '(no output — silence means staged; prove it with git status)',
          note: 'You can stage several at once: git add one.txt two.txt — or everything: git add .',
          check: { kind: 'gitStagedHas', file: 'captain.log' },
        }),
        g({
          id: 's6',
          text: 'Check the basket. Type:',
          cmd: 'git status',
          teach:
            'Staged files move up into "Changes to be committed" — the basket is loaded and waiting. Reading status twice (before and after) is a habit worth forging.',
          expect: 'captain.log now appears under "Changes to be committed" as new file',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: 'Changes to be committed' },
          ),
        }),
        g({
          id: 's7',
          text: 'Seal the snapshot into the ledger. Type:',
          cmd: 'git commit -m "First entry: the bay"',
          teach:
            'git commit records EVERYTHING in the basket as one snapshot, tagged with your message (-m). From this moment, this version of the folder exists forever — you can always come back to it.',
          expect: '[main (root-commit) xxxxxxx] First entry: the bay',
          note: 'main is the name of your primary timeline (git calls timelines branches).',
          check: all(
            { kind: 'cmdRan', pattern: '^git commit -m ".+"$' },
            { kind: 'gitCommitHas', msgPattern: 'First entry', file: 'captain.log' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch17.m2',
      chapterId: 'ch17',
      type: 'guided',
      title: 'Reading the Ledger',
      emoji: '📜',
      xp: 50,
      briefing: [
        'The Shipwrights left you a ledger with two entries. History is only useful if you can READ it.',
        'git log is the reading command — and by the end of this mission you will have written the third entry yourself.',
      ],
      motd: [
        '  Mission 2 · Reading the Ledger',
        '  Two entries wait. You write the third.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'First entry: the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Board the ship-log repository:',
          cmd: 'cd ship-log',
          teach:
            'Every git session starts the same way: stand inside the repository. git finds the .git folder on its own.',
          expect: 'the prompt changes to ~/ship-log',
          check: { kind: 'cwdIs', path: '/home/tako/ship-log' },
        }),
        g({
          id: 's2',
          text: 'Read the whole history. Type:',
          cmd: 'git log',
          teach:
            'git log lists every commit, newest first: the commit id (that long hexadecimal name), the author, the date, and your message. The message is the one line you write for future-you.',
          expect: 'two entries, newest on top — each with Author and Date lines',
          note: 'Press q to leave a long log. That q works everywhere in git.',
          check: all(
            { kind: 'cmdRan', pattern: '^git log( +.*)?$' },
            { kind: 'outputMatches', pattern: 'Day 2: calm seas' },
          ),
        }),
        g({
          id: 's3',
          text: 'Same history, one line per entry. Type:',
          cmd: 'git log --oneline',
          teach:
            '--oneline compresses each commit to its first 7 id characters plus your message. This is the view humans actually read — learn it second, use it forever.',
          expect: 'two short lines, like "a1b2c3d Day 2: calm seas"',
          check: all(
            { kind: 'cmdRan', pattern: '^git log --oneline( +-n +\\d+)?$' },
            { kind: 'outputMatches', pattern: '[0-9a-f]{7} Day 2: calm seas' },
          ),
        }),
        g({
          id: 's4',
          text: 'Add a third day to the log:',
          cmd: 'echo "Day 3: a gull stole the compass" >> captain.log',
          teach:
            '>> appends a line instead of overwriting. Right now git sees the change the moment you ask — run git status if you want proof it is unstaged.',
          expect: '(no output — the page grew silently)',
          check: { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'gull stole the compass' },
        }),
        g({
          id: 's5',
          text: 'Basket it, then seal it (two commands, the dance you know):',
          cmd: 'git add captain.log   then   git commit -m "Day 3: the gull incident"',
          teach:
            'add stages, commit snapshots. This two-step is 90% of daily git — stage exactly what belongs together, then name it.',
          expect: '[main xxxx] Day 3: the gull incident',
          check: all(
            { kind: 'gitCommitCount', min: 3 },
            { kind: 'gitCommitHas', msgPattern: 'gull incident' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's6',
          text: 'The history is three deep — show just the newest. Type:',
          cmd: 'git log --oneline -n 1',
          teach:
            '-n N limits the list to N entries. The newest commit — the one you just made — sits on top.',
          expect: 'one line only: the gull incident',
          check: all(
            { kind: 'cmdRan', pattern: '^git log --oneline( +-n +1)?$' },
            { kind: 'outputMatches', pattern: 'the gull incident' },
          ),
        }),
        g({
          id: 's7',
          text: 'Zoom into the newest commit — what EXACTLY changed? Type:',
          cmd: 'git show HEAD',
          teach:
            'git show prints one commit in full: its message and a diff — lines removed start with -, lines added start with +. HEAD means "the commit we are standing on" — always the newest one.',
          expect: 'a diff showing +Day 3: a gull stole the compass',
          note: 'HEAD is a name that always points at where you are. HEAD~1 is one step back, HEAD~2 two steps.',
          check: all(
            { kind: 'cmdRan', pattern: '^git show( +HEAD)?$' },
            { kind: 'outputMatches', pattern: '\\+Day 3' },
          ),
        }),
      ],
    },
    {
      id: 'ch17.m3',
      chapterId: 'ch17',
      type: 'guided',
      title: 'What Changed Today',
      emoji: '🔍',
      xp: 55,
      briefing: [
        'Before every commit, the same question: WHAT exactly did I change? git diff answers it — before you seal anything into the ledger.',
        'The ledger starts with one entry. You add a line, inspect it unstaged, inspect it staged, then commit it.',
      ],
      motd: [
        '  Mission 3 · What Changed Today',
        '  Measure twice, commit once.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'First entry: the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard the ship-log repository:',
          cmd: 'cd ship-log',
          teach: 'Standing inside the repository, as always.',
          expect: 'the prompt changes to ~/ship-log',
          check: { kind: 'cwdIs', path: '/home/tako/ship-log' },
        }),
        g({
          id: 's2',
          text: 'The storm passed — add it to the log:',
          cmd: 'echo "The storm passed at dawn" >> captain.log',
          teach: 'A normal file edit. Nothing is staged yet; this change lives only on disk.',
          expect: '(no output)',
          check: { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'storm passed at dawn' },
        }),
        g({
          id: 's3',
          text: 'Ask git what is different. Type:',
          cmd: 'git diff',
          teach:
            'git diff shows unstaged changes as a diff: context lines in silence, removed lines with -, added lines with +. It answers "what did I touch that git has NOT been told to remember?"',
          expect: 'a hunk starting @@ with +The storm passed at dawn in it',
          note: 'No output at all means: no unstaged changes. Silence is an answer.',
          check: all(
            { kind: 'cmdRan', pattern: '^git diff( +--staged)?\\s*$' },
            { kind: 'outputMatches', pattern: '\\+The storm passed at dawn' },
          ),
        }),
        g({
          id: 's4',
          text: 'Now basket it:',
          cmd: 'git add captain.log',
          teach: 'Staging takes a snapshot of the file AS IT IS RIGHT NOW into the basket.',
          expect: '(no output)',
          check: { kind: 'gitStagedHas', file: 'captain.log' },
        }),
        g({
          id: 's5',
          text: 'Diff again — but this time the BASKET against the ledger:',
          cmd: 'git diff --staged',
          teach:
            'git diff --staged (or --cached, same thing) compares the basket with the last commit. Same storm lines, different question: "what am I ABOUT to commit?"',
          expect: 'the same +The storm passed at dawn hunk',
          note: 'Plain git diff is now empty — the change moved from "on disk" to "in the basket".',
          check: all(
            { kind: 'cmdRan', pattern: '^git diff (--staged|--cached)\\s*$' },
            { kind: 'outputMatches', pattern: '\\+The storm passed at dawn' },
          ),
        }),
        g({
          id: 's6',
          text: 'Seal it. Type:',
          cmd: 'git commit -m "Record the storm"',
          teach: 'The basket lands in the ledger. Working tree clean, history one deeper.',
          expect: '[main xxxx] Record the storm',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'Record the storm' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch17.m4',
      chapterId: 'ch17',
      type: 'guided',
      title: 'The Ignore List',
      emoji: '🧹',
      xp: 50,
      briefing: [
        'Every project collects clutter: scratch drafts, build junk, half-files. The ledger should remember WORK, not noise.',
        '.gitignore is the do-not-record list — one pattern per line, honored by git forever.',
      ],
      motd: [
        '  Mission 4 · The Ignore List',
        '  The archivist\u2019s rule: drafts stay on disk, out of the book.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'First entry: the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard:',
          cmd: 'cd ship-log',
          teach: 'You know the drill — stand in the repository.',
          expect: 'the prompt changes to ~/ship-log',
          check: { kind: 'cwdIs', path: '/home/tako/ship-log' },
        }),
        g({
          id: 's2',
          text: 'Write the ignore rule. One pattern per line:',
          cmd: 'echo "*.tmp" > .gitignore',
          teach:
            '.gitignore is a normal file whose lines are patterns: *.tmp hides every file ending in .tmp, a bare name hides that name, build/ hides a whole folder. git itself tracks this file like any other.',
          expect: '(no output — a quiet little file with one line)',
          note: 'The leading dot means plain ls will not show it. ls -a will.',
          check: { kind: 'fileContains', path: '/home/tako/ship-log/.gitignore', pattern: '\\*\\.tmp' },
        }),
        g({
          id: 's3',
          text: 'Now make some noise — a scratch draft:',
          cmd: 'echo "half a thought about sails" > scratch.tmp',
          teach: 'An ordinary file. Without the ignore rule, git status would flag it as untracked forever.',
          expect: '(no output)',
          check: { kind: 'fileExists', path: '/home/tako/ship-log/scratch.tmp', fileKind: 'file' },
        }),
        g({
          id: 's4',
          text: 'Basket EVERYTHING with one dot. Type:',
          cmd: 'git add .',
          teach:
            'git add . stages everything in the current folder — everything EXCEPT what .gitignore hides. The scratch draft stays on disk; git just agrees not to see it.',
          expect: '(no output — but only .gitignore entered the basket)',
          note: 'Check with git status: no "untracked" nag about scratch.tmp anymore.',
          check: { kind: 'gitStagedHas', file: '.gitignore' },
        }),
        g({
          id: 's5',
          text: 'Confirm the noise stayed out. Type:',
          cmd: 'git status',
          teach:
            'The scratch draft is neither staged nor listed as untracked — the ignore rule swallowed it. The scratch file still exists on your disk; cat scratch.txt proves it.',
          expect: 'only "new file: .gitignore" under Changes to be committed',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'gitStagedHas', file: '.gitignore' },
          ),
        }),
        g({
          id: 's6',
          text: 'Seal the ignore list into the ledger:',
          cmd: 'git commit -m "Ignore the scratch drafts"',
          teach:
            '.gitignore works best when COMMITTED — then everyone who ever gets this repository inherits the same tidiness.',
          expect: '[main xxxx] Ignore the scratch drafts',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'Ignore the scratch', file: '.gitignore' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch17.m5',
      chapterId: 'ch17',
      type: 'puzzle',
      title: "The Archivist's Riddle",
      emoji: '🗝️',
      xp: 75,
      story: [
        'The archivist slides a messy desk toward you: an updated manifest, a fresh ideas list, and a half-written scratch draft.',
        '"One commit," she says. "The manifest and the ideas go IN. The scratch stays on the desk — never in the book. And when I look again, this desk is CLEAN."',
      ],
      briefing: [
        'YOUR GOAL: one commit holding cargo_manifest.txt AND ideas.txt — while scratch.tmp stays on disk but out of the ledger, and git status ends clean.',
        'You know every tool: .gitignore, git add (several files at once!), git commit. Choose wisely — the archivist is watching.',
      ],
      gitSeed: {
        dir: 'archive',
        commits: [
          {
            msg: 'Provisions manifest, first pass',
            files: {
              'cargo_manifest.txt': 'rope x12\nhardtack x40\n',
              'captain.log': 'Day 1: provisioning\n',
            },
          },
        ],
        // the messy desk: an edited manifest + two loose files
        branches: [],
      },
      seed: {
        archive: {
          'ideas.txt': 'catamaran??\nbigger flag\nname the dinghy\n',
          'scratch.tmp': 'half-thought: sails?? maybe oars\n',
        },
      },
      goal: {
        text: 'git status is clean; the history holds a commit with cargo_manifest.txt AND ideas.txt; scratch.tmp still exists on disk.',
        check: all(
          { kind: 'gitClean' },
          { kind: 'gitCommitHas', file: 'cargo_manifest.txt' },
          { kind: 'gitCommitHas', file: 'ideas.txt' },
          { kind: 'fileExists', path: '/home/tako/archive/scratch.tmp', fileKind: 'file' },
        ),
        hints: {
          idea: 'Three problems: the manifest edit, the ideas file, and the scratch that must never enter. Two of them go in the basket; one goes on the ignore list.',
          tool: 'echo pattern > .gitignore, then git add with SEVERAL names at once, then git commit -m.',
          example: 'git add cargo_manifest.txt ideas.txt — one commit, two files.',
          solution:
            'echo "scratch.tmp" > .gitignore  →  git add cargo_manifest.txt ideas.txt .gitignore  →  git commit -m "Manifest v2 and the idea list"',
        },
      },
    },
    {
      id: 'ch17.m6',
      chapterId: 'ch17',
      type: 'playground',
      title: 'The Workshop',
      emoji: '🏖️',
      xp: 30,
      briefing: [
        'A workshop repository, no steps, no script. Break it, fix it, read it — the ledger forgives everything.',
        'Complete the mission by running at least 8 DIFFERENT commands (any mix of git and ordinary shell).',
      ],
      motd: [
        '  Mission 6 · The Workshop',
        '  Sawdust welcome. Curiosity required.',
      ],
      gitSeed: {
        dir: 'workshop',
        commits: [
          { msg: 'Workshop opens', files: { 'README.md': 'the shipwright workshop — try things\n', 'hull.txt': 'keel, ribs, planks\n' } },
          { msg: 'Mast sketch', files: { 'mast.txt': 'one tall tree, straight-ish\n' } },
        ],
      },
      suggestions: [
        'git log --oneline',
        'git status',
        'echo "a wild idea" > idea.txt && git add idea.txt',
        'git commit -m "my own commit!"',
        'git show HEAD',
        'cat hull.txt',
        'echo "more" >> hull.txt && git diff',
        'git log --oneline -n 1',
      ],
      goal: {
        text: 'Run at least 8 different commands.',
        check: { kind: 'distinctCmds', min: 8 },
        hints: {
          idea: 'Anything counts — the suggestions are a launching point, not a script.',
          tool: 'git status and git log are safe anywhere; try editing a file and watching git diff.',
          example: 'git log --oneline, echo hi > note.txt, git add note.txt, git commit -m "note", git show HEAD…',
          solution: 'There is no single solution — build something!',
        },
      },
    },
  ],
}

export { CHAPTER_17 }
