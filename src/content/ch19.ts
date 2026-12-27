// ---------------------------------------------------------------------------
// ch19.ts — Git & GitHub course · Chapter 19: Parallel Timelines (4 missions)
// Branching (switch -c), merging (fast-forward and three-way), branch
// hygiene (-d / -D / -a), and a real-world hotfix scenario.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_19: Chapter = {
  id: 'ch19',
  title: 'Parallel Timelines',
  emoji: '🌿',
  blurb: 'Branches: try a bold idea on a side timeline, merge it home when it works.',
  missions: [
    {
      id: 'ch19.m1',
      chapterId: 'ch19',
      type: 'guided',
      title: "A Branch of One's Own",
      emoji: '🌿',
      xp: 55,
      briefing: [
        'A BRANCH is a parallel timeline of your repository. main is the ship\u2019s official log; a branch is your scratch notebook that can later be glued in.',
        'Branches are why git changed the world: experimenting costs nothing, and main never sees your mess until you say so.',
      ],
      motd: [
        '  Mission 1 · A Branch of One\u2019s Own',
        '  Two timelines, one folder, zero fear.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then grow a side timeline:',
          cmd: 'cd ship-log   then   git switch -c rigging',
          teach:
            'git switch -c NAME creates a branch and moves you onto it in one command (-c = create). You are now on rigging; main is left exactly where it was.',
          expect: "Switched to a new branch 'rigging'",
          note: 'git branch rigging + git switch rigging is the two-command version. Same thing.',
          check: all(
            { kind: 'cmdRan', pattern: '^git switch -c +\\S+$' },
            { kind: 'gitBranchIs', branch: 'rigging' },
          ),
        }),
        g({
          id: 's2',
          text: 'Do some WORK on the branch — a plan only for rigging:',
          cmd: 'echo "knot plan: bowline everywhere" > rigging.md',
          teach: 'Ordinary file work — but now it happens on the rigging timeline. main cannot see it.',
          expect: '(no output)',
          check: { kind: 'fileContains', path: '/home/tako/ship-log/rigging.md', pattern: 'bowline' },
        }),
        g({
          id: 's3',
          text: 'Seal it into the rigging timeline:',
          cmd: 'git add rigging.md   then   git commit -m "Plan the bowline refit"',
          teach: 'Commits on a branch stack up on THAT branch. main never moved.',
          expect: '[rigging xxxx] Plan the bowline refit',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'bowline refit' },
            { kind: 'gitBranchIs', branch: 'rigging' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's4',
          text: 'Back to main and LOOK at the folder:',
          cmd: 'git switch main   then   ls',
          teach:
            'Switching branches rewrites the folder to match that timeline: rigging.md VANISHES. It is not lost — it lives on the rigging branch; ls proves the point.',
          expect: "Switched to branch 'main' — and rigging.md is not in the listing",
          note: 'Nothing was deleted. Timelines are just... different presents.',
          check: all(
            { kind: 'gitBranchIs', branch: 'main' },
            { kind: 'fileMissing', path: '/home/tako/ship-log/rigging.md' },
          ),
        }),
        g({
          id: 's5',
          text: 'Visit the branch again — your work is waiting:',
          cmd: 'git switch rigging   then   ls',
          teach: 'And back again: rigging.md reappears. This flip-flop is the daily rhythm of branch work.',
          expect: "Switched to branch 'rigging' — rigging.md is back",
          check: all(
            { kind: 'gitBranchIs', branch: 'rigging' },
            { kind: 'fileExists', path: '/home/tako/ship-log/rigging.md', fileKind: 'file' },
          ),
        }),
      ],
    },
    {
      id: 'ch19.m2',
      chapterId: 'ch19',
      type: 'guided',
      title: 'The Merge',
      emoji: '🪢',
      xp: 60,
      briefing: [
        'The Shipwrights finished the sail-trim experiments on a branch. Time to glue the good work into main — that is a MERGE.',
        'git merge takes another timeline\u2019s work and weaves it into the branch you stand on. When both sides moved, git makes a true merge commit with two parents.',
      ],
      motd: [
        '  Mission 2 · The Merge',
        '  Two timelines enter. One timeline leaves.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
        ],
        branches: [
          {
            name: 'sail-trim',
            commits: [{ msg: 'Trim the mainsail', files: { 'sail_notes.txt': 'loosen in gusts, tighten at dawn\n' } }],
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard and see what the branch has been up to:',
          cmd: 'cd ship-log   then   git log --oneline sail-trim',
          teach:
            'git log accepts a BRANCH name: show me that timeline\u2019s history without switching to it. You should see main\u2019s entries plus "Trim the mainsail" on top.',
          expect: 'three entries, Trim the mainsail first',
          check: all(
            { kind: 'cmdRan', pattern: '^git log (--oneline +)?sail-trim$' },
            { kind: 'outputMatches', pattern: 'Trim the mainsail' },
          ),
        }),
        g({
          id: 's2',
          text: 'Stand on main (merges land where you STAND):',
          cmd: 'git switch main',
          teach:
            'git merge brings work INTO the current branch — so first stand where the result should live. "I am on main, merging IN sail-trim."',
          expect: "Switched to branch 'main'",
          check: { kind: 'gitBranchIs', branch: 'main' },
        }),
        g({
          id: 's3',
          text: 'Weave the branch in. Type:',
          cmd: 'git merge sail-trim',
          teach:
            'git merge finds where the timelines diverged and combines them. When main never moved aside, git just slides main forward to the branch tip: a FAST-FORWARD, the gentlest merge.',
          expect: 'Fast-forward — and a summary of the changed files',
          note: 'sail_notes.txt now exists on main. The branch\u2019s work belongs to everyone.',
          check: all(
            { kind: 'cmdRan', pattern: '^git merge +\\S+$' },
            { kind: 'outputMatches', pattern: 'Fast-forward|Merge' },
            { kind: 'fileExists', path: '/home/tako/ship-log/sail_notes.txt', fileKind: 'file' },
          ),
        }),
        g({
          id: 's4',
          text: 'Merge the same branch AGAIN — see what git says:',
          cmd: 'git merge sail-trim',
          teach:
            '"Already up to date." Merging remembers what landed; running it twice is harmless. Git is famously forgiving about this.',
          expect: 'Already up to date.',
          check: all(
            { kind: 'cmdRan', pattern: '^git merge +\\S+$' },
            { kind: 'outputMatches', pattern: 'Already up to date' },
          ),
        }),
        g({
          id: 's5',
          text: 'The branch has done its job — retire it:',
          cmd: 'git branch -d sail-trim',
          teach:
            '-d deletes a branch that is fully merged (its commits live in main now). The TIMELINE label goes away; the commits stay in history forever.',
          expect: 'Deleted branch sail-trim (was xxxx)',
          check: all(
            { kind: 'cmdRan', pattern: '^git branch -d +\\S+$' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch19.m3',
      chapterId: 'ch19',
      type: 'guided',
      title: 'Pruning the Garden',
      emoji: '🧹',
      xp: 45,
      briefing: [
        'Branches multiply like barnacles. Old merged ones are safe to prune; an UNMERGED branch holds work that exists nowhere else — git will protect it from casual deletion.',
        'This garden has one of each. Tidy it.',
      ],
      motd: [
        '  Mission 3 · Pruning the Garden',
        '  Some branches go. Some branches fight back.',
      ],
      gitSeed: {
        dir: 'garden',
        commits: [
          { msg: 'Plant the garden', files: { 'plans.md': 'roses north, herbs south\n' } },
          { msg: 'Sketch the old tent', files: { 'tent.md': 'by the gate\n' } },
          { msg: 'Add the sundial', files: { 'plans.md': 'roses north, herbs south\nsundial center\n' } },
        ],
        branches: [
          // points at a commit main already holds: fully merged, safe to prune
          { name: 'old-tent', commits: [] },
          // NOT merged: holds work that exists nowhere else
          { name: 'wild-idea', commits: [{ msg: 'A koi pond??', files: { 'koi.md': 'water where roses should be\n' } }] },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Into the garden, then see every branch:',
          cmd: 'cd garden   then   git branch',
          teach:
            'git branch lists timelines; the * marks where you stand. Two side branches live here: old-tent and wild-idea.',
          expect: 'main*, old-tent, wild-idea',
          note: 'git branch -a also lists remote branches (origin/...) once a github remote exists.',
          check: all(
            { kind: 'cmdRan', pattern: '^git branch( +-a)?\\s*$' },
            { kind: 'outputMatches', pattern: 'wild-idea' },
          ),
        }),
        g({
          id: 's2',
          text: 'Prune the merged one gently:',
          cmd: 'git branch -d old-tent',
          teach:
            'lowercase -d deletes ONLY fully-merged branches — git checks the branch\u2019s commits all live in main first. A safety net shaped like a flag.',
          expect: 'Deleted branch old-tent (was xxxx)',
          check: all(
            { kind: 'cmdRan', pattern: '^git branch -d +\\S+$' },
            { kind: 'outputMatches', pattern: 'Deleted branch old-tent' },
          ),
        }),
        g({
          id: 's3',
          text: 'Now try the same gentle flag on the wild one:',
          cmd: 'git branch -d wild-idea',
          teach:
            'REFUSED — "not fully merged". wild-idea holds a commit main has never seen; lowercase -d refuses to orphan it. git just saved your koi pond.',
          expect: "error: the branch 'wild-idea' is not fully merged",
          note: 'This refusal is a feature. Memorize the feeling of git saying no for a good reason.',
          check: all(
            { kind: 'cmdRan', pattern: '^git branch -d +\\S+$' },
            { kind: 'outputMatches', pattern: 'not fully merged' },
          ),
        }),
        g({
          id: 's4',
          text: 'Force it anyway — the koi pond was a bad idea:',
          cmd: 'git branch -D wild-idea',
          teach:
            'Capital -D deletes unconditionally, commits and all. It exists because sometimes the idea really is bad. Use -D rarely, and on purpose.',
          expect: 'Deleted branch wild-idea (was xxxx)',
          check: all(
            { kind: 'cmdRan', pattern: '^git branch -D +\\S+$' },
            { kind: 'outputMatches', pattern: 'Deleted branch wild-idea' },
          ),
        }),
        g({
          id: 's5',
          text: 'Admire the tidy garden:',
          cmd: 'git branch',
          teach: 'Back to just main. Pruning is satisfying; git makes it safe.',
          expect: 'main* alone',
          check: all(
            { kind: 'cmdRan', pattern: '^git branch( +-a)?\\s*$' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch19.m4',
      chapterId: 'ch19',
      type: 'scenario',
      title: 'Hotfix at the Dock',
      emoji: '🚨',
      xp: 100,
      story: [
        'The dock lamp is out and a supply dinghy is inbound tonight. The website\u2019s front page must say LIT, not DARK, before it arrives.',
        'The rule of hotfixes: branch off main, fix the ONE thing, merge back, never touch anything else.',
      ],
      briefing: [
        'YOUR GOAL: on a branch named anything you like, fix the dock lamp (dock_status.txt must say LIT), commit it, merge into main, and leave a clean tree on main.',
        'You know the whole dance: switch -c, fix + add + commit, switch main, merge, branch -d.',
      ],
      motd: [
        '  Mission 4 · Hotfix at the Dock',
        '  The dinghy arrives at midnight. The lamp is dark.',
      ],
      gitSeed: {
        dir: 'dock',
        commits: [
          { msg: 'Dock site v1', files: { 'dock_status.txt': 'DARK\n', 'menu.txt': 'chowder, bread, tea\n' } },
          { msg: 'Add the menu page', files: { 'menu.txt': 'chowder, bread, tea\nkraken stew (thursdays)\n' } },
        ],
      },
      goal: {
        text: 'On main: dock_status.txt says LIT, a hotfix commit is in the history, and the tree is clean.',
        check: all(
          { kind: 'gitBranchIs', branch: 'main' },
          { kind: 'fileContains', path: '/home/tako/dock/dock_status.txt', pattern: 'LIT' },
          { kind: 'fileNotContains', path: '/home/tako/dock/dock_status.txt', pattern: 'DARK' },
          { kind: 'gitCommitHas', msgPattern: 'hotfix|lamp|LIT' },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'The fix lives on a branch; main receives it with a merge. Stand on main BEFORE merging.',
          tool: 'git switch -c hotfix/lamp → edit + add + commit → git switch main → git merge → git branch -d.',
          example: 'echo "LIT" > dock_status.txt is the fix itself; the dance around it is the lesson.',
          solution:
            'git switch -c hotfix/lamp  →  echo "LIT" > dock_status.txt  →  git add dock_status.txt  →  git commit -m "hotfix: light the dock lamp"  →  git switch main  →  git merge hotfix/lamp  →  git branch -d hotfix/lamp',
        },
      },
    },
  ],
}

export { CHAPTER_19 }
