// ---------------------------------------------------------------------------
// ch21.ts — Git & GitHub course · Chapter 21: Undo & Rescue (5 missions)
// amend, reset --soft/--hard, the reflog lifeline, revert-in-anger scenario:
// recovering a wiped branch.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_21: Chapter = {
  id: 'ch21',
  title: 'Undo & Rescue',
  emoji: '⏪',
  blurb: 'Amend the last word, uncommit, and — when it all goes wrong — the reflog lifeline.',
  missions: [
    {
      id: 'ch21.m1',
      chapterId: 'ch21',
      type: 'guided',
      title: 'Amend the Last Word',
      emoji: '✏️',
      xp: 45,
      briefing: [
        'You committed… and immediately spotted the typo / the missing file / the forgotten attachment. For the NEWEST commit only, there is a magic word: --amend.',
        'git commit --amend replaces the newest commit with a better one. Same spot in history, new content, new message.',
      ],
      motd: [
        '  Mission 1 · Amend the Last Word',
        '  History is written by the amended.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas, tide table forgoten', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then spot the crime: the day-2 commit promised a tide table that never made it in:',
          cmd: 'cd ship-log   then   git show HEAD --stat',
          teach:
            'git show with --stat prints just the file list of a commit — no day-2 tide table in there. A typo in the message too ("forgoten"). The newest commit can simply be REPLACED.',
          expect: 'the commit summary: captain.log only, no tide table',
          note: '--stat works on git log too. Small flags, big clarity.',
          check: all(
            { kind: 'cmdRan', pattern: '^git show.*$' },
            { kind: 'outputMatches', pattern: 'captain.log' },
          ),
        }),
        g({
          id: 's2',
          text: 'Write the forgotten tide table:',
          cmd: 'echo "high tide: dawn. low tide: also dawn (island)" > tide_table.txt',
          teach: 'A brand-new file, the thing the commit SHOULD have carried.',
          expect: '(no output)',
          check: { kind: 'fileContains', path: '/home/tako/ship-log/tide_table.txt', pattern: 'high tide' },
        }),
        g({
          id: 's3',
          text: 'Basket it, then AMEND the newest commit (two commands):',
          cmd: 'git add tide_table.txt   then   git commit --amend -m "Day 2: calm seas, tide table attached"',
          teach:
            '--amend swaps the newest commit for this better one: same parent, new files, fixed message. It is as if the sloppy original never existed (it did — the reflog remembers; later mission).',
          expect: '[main xxxx] Day 2: calm seas, tide table attached',
          note: 'Never amend commits other people already have — rule of shared history. Solo history? Amend freely.',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'tide table attached', file: 'tide_table.txt' },
            { kind: 'gitCommitCount', min: 2 },
          ),
        }),
        g({
          id: 's4',
          text: 'Admire the corrected history:',
          cmd: 'git log --oneline',
          teach: 'Two tidy entries, typo gone, table attached. The ledger reads like you meant it all along.',
          expect: 'two entries — no "forgoten" anywhere',
          check: all(
            { kind: 'cmdRan', pattern: '^git log( --oneline)?\\s*$' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch21.m2',
      chapterId: 'ch21',
      type: 'guided',
      title: 'Uncommit, Gently',
      emoji: '🧷',
      xp: 50,
      briefing: [
        'Committed too early? git reset moves the branch pointer BACKWARD — and its three modes decide what happens to your work.',
        '--soft keeps everything staged. --mixed (the default) unstages. --hard (next mission) means business.',
      ],
      motd: [
        '  Mission 2 · Uncommit, Gently',
        '  The commit was a draft all along.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
          { msg: 'Day 3: premature notes', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: half-done thoughts\n' } },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then rewind main by ONE commit, keeping the work staged:',
          cmd: 'cd ship-log   then   git reset --soft HEAD~1',
          teach:
            'git reset --soft HEAD~1 slides the branch back one commit — the commit is UNDONE as a commit, but every change it held sits in the basket, staged, ready to re-commit better.',
          expect: '(no output — but git status now shows staged changes again)',
          note: 'HEAD~1 = one before where you stand. The undone commit still exists in the ledger\u2019s back pocket.',
          check: all(
            { kind: 'cmdRan', pattern: '^git reset --soft +\\S+$' },
            { kind: 'gitCommitCount', min: 2 },
            { kind: 'gitStagedHas', file: 'captain.log' },
          ),
        }),
        g({
          id: 's2',
          text: 'See the undone work, back in the basket:',
          cmd: 'git status',
          teach: 'captain.log is staged with the day-3 lines. The commit became a draft again. That is what --soft means: keep EVERYTHING, un-make only the snapshot.',
          expect: 'Changes to be committed: modified captain.log',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: 'Changes to be committed' },
          ),
        }),
        g({
          id: 's3',
          text: 'Now empty the basket too — then look (two commands):',
          cmd: 'git restore --staged captain.log   then   git status',
          teach:
            'git restore --staged unstages: the basket empties, your file edits remain on disk, unstaged. (A plain git reset <ref> is the --mixed gear — same basket-emptying, and it can also move the branch.)',
          expect: 'Changes not staged for commit: modified captain.log',
          note: 'git reset has three gears: --soft keeps staged, --mixed unstages, --hard discards. You have now driven two.',
          check: all(
            { kind: 'cmdRan', pattern: '^git restore --staged +\\S+$' },
          ),
        }),
      ],
    },
    {
      id: 'ch21.m3',
      chapterId: 'ch21',
      type: 'guided',
      title: 'The Point of No Return',
      emoji: '⚠️',
      xp: 45,
      briefing: [
        'Sometimes work should not just be unstaged — it should be GONE: the junk commit, the accidental password file, the shame.',
        'git reset --hard rewinds the branch AND rewrites your folder to match. Destructive, surgical, occasionally exactly right.',
      ],
      motd: [
        '  Mission 3 · The Point of No Return',
        '  Some snapshots deserve the sea.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
          {
            msg: 'Day 3: junk experiment (do not keep)',
            files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: hmm scratch all this\n', 'junk.md': 'a truly terrible idea\n' },
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then inspect what the top of history actually contains:',
          cmd: 'cd ship-log   then   git show HEAD --stat',
          teach:
            'junk.md, and a polluted captain.log. This commit was a mistake made moments ago. Nobody else has it. It can simply stop existing.',
          expect: 'junk.md and captain.log in the summary',
          check: all(
            { kind: 'cmdRan', pattern: '^git show.*$' },
            { kind: 'outputMatches', pattern: 'junk.md' },
          ),
        }),
        g({
          id: 's2',
          text: 'Wipe it. Type:',
          cmd: 'git reset --hard HEAD~1',
          teach:
            '--hard moves main back one commit AND rewrites your working folder to match: junk.md vanishes, captain.log returns to its day-2 self. --hard discards. Know that before you type it — always.',
          expect: 'HEAD is now at xxxx Day 2: calm seas',
          note: 'junk.md is GONE from disk. (True believers know the reflog can still save it — next mission.)',
          check: all(
            { kind: 'cmdRan', pattern: '^git reset --hard +\\S+$' },
            { kind: 'fileMissing', path: '/home/tako/ship-log/junk.md' },
            { kind: 'gitCommitCount', min: 2 },
          ),
        }),
        g({
          id: 's3',
          text: 'Verify the world is clean and the sea took the junk:',
          cmd: 'git status   then   cat captain.log',
          teach: 'Working tree clean, log back to two days. The point of no return is only the point where --hard begins — and it ends here, tidy.',
          expect: 'clean tree, two days in the log',
          check: all(
            { kind: 'gitClean' },
            { kind: 'fileNotContains', path: '/home/tako/ship-log/captain.log', pattern: 'scratch all this' },
          ),
        }),
      ],
    },
    {
      id: 'ch21.m4',
      chapterId: 'ch21',
      type: 'guided',
      title: 'The Reflog Lifeline',
      emoji: '🧭',
      xp: 55,
      briefing: [
        'git almost never deletes anything. Every move HEAD ever made is written down in the REFLOG — the flight recorder of your repository.',
        'reset --hard threw work away? The reflog remembers where HEAD stood. Today: throw work away ON PURPOSE, then reel it back in with HEAD@{1}.',
      ],
      motd: [
        '  Mission 4 · The Reflog Lifeline',
        '  You cannot fall off this ship. There is a rope.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
          { msg: 'Day 3: the pearl found', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: found the pearl\n', 'pearl.txt': 'one (1) pearl, magnificent\n' } },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then hurl the pearl away in a moment of pretend-panic:',
          cmd: 'cd ship-log   then   git reset --hard HEAD~1',
          teach:
            'The day-3 commit just left your branch — pearl.txt gone from disk. In most tools this would be a funeral. In git it is a plot twist.',
          expect: 'HEAD is now at xxxx Day 2: calm seas',
          check: all(
            { kind: 'cmdRan', pattern: '^git reset --hard +\\S+$' },
            { kind: 'fileMissing', path: '/home/tako/ship-log/pearl.txt' },
          ),
        }),
        g({
          id: 's2',
          text: 'Read the flight recorder:',
          cmd: 'git reflog',
          teach:
            'Every HEAD move, newest first: the reset you just did, and UNDER it — where HEAD stood before. That line is the pearl\u2019s address. HEAD@{0} is now, HEAD@{1} is one move ago.',
          expect: 'top line: reset: moving to HEAD~1 — under it: commit: Day 3: the pearl found',
          check: all(
            { kind: 'cmdRan', pattern: '^git reflog\\s*$' },
            { kind: 'outputMatches', pattern: 'reset: moving to' },
          ),
        }),
        g({
          id: 's3',
          text: 'Grab the lifeline — reset HARD to where you stood one move ago:',
          cmd: 'git reset --hard HEAD@{1}',
          teach:
            'HEAD@{1} means "where HEAD was one move ago" — the reflog speaks this dialect natively. Resetting there is not time travel backward; it is undoing the LAST move. The pearl comes back.',
          expect: 'HEAD is now at xxxx Day 3: the pearl found',
          note: 'This is the move that has saved every git user at least once. Welcome to the club.',
          check: all(
            { kind: 'cmdRan', pattern: '^git reset --hard +HEAD@\\{\\d+\\}$' },
            { kind: 'fileExists', path: '/home/tako/ship-log/pearl.txt', fileKind: 'file' },
          ),
        }),
        g({
          id: 's4',
          text: 'Confirm the pearl is home and history is whole:',
          cmd: 'git log --oneline   then   cat pearl.txt',
          teach: 'Three days again, pearl on deck. The reflog lifeline holds the whole ship together — even when YOU are the storm.',
          expect: 'three entries and one magnificent pearl',
          check: all(
            { kind: 'gitCommitCount', min: 3 },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch21.m5',
      chapterId: 'ch21',
      type: 'scenario',
      title: 'The Great Wipe',
      emoji: '🚨',
      xp: 95,
      story: [
        'An intern ran `git reset --hard HEAD~2` "to see what it did". Two days of the log went overboard and the intern went home pale.',
        'The captain\u2019s order: "Full recovery. The reflog remembers everything. Make the ledger whole."',
      ],
      briefing: [
        'YOUR GOAL: the branch sits two commits back from the truth. Read the reflog, find where HEAD stood before the wipe, reset --hard back to it — all four days restored, tree clean.',
        'HEAD@{n} addresses the reflog directly; the top entry is HEAD@{0}, your current (post-wipe) position.',
      ],
      motd: [
        '  Mission 5 · The Great Wipe',
        '  The intern is sorry. The reflog is not angry.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
          {
            msg: 'Day 3: the whale salute',
            files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: a whale saluted us\n' },
          },
          {
            msg: 'Day 4: land ho',
            files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: a whale saluted us\nDay 4: LAND. HO.\n' },
          },
        ],
        startAt: 1, // HEAD parked on Day 2 — days 3 and 4 dangle in the reflog
      },
      goal: {
        text: 'captain.log holds all four days (LAND. HO. included), history counts at least 4 commits, and the tree is clean.',
        check: all(
          { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'LAND\\. HO\\.' },
          { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'whale saluted' },
          { kind: 'gitCommitCount', min: 4 },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'The reflog lists every place HEAD has been, newest first. The wipe is HEAD@{0}; the truth is one or two lines under it.',
          tool: 'git reflog to read, git reset --hard HEAD@{1} (or @{2}) to go back.',
          example: 'git reset --hard HEAD@{1} un-does the most recent move — whatever it was.',
          solution: 'git reflog  →  git reset --hard HEAD@{1}',
        },
      },
    },
  ],
}

export { CHAPTER_21 }
