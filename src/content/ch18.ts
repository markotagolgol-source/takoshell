// ---------------------------------------------------------------------------
// ch18.ts — Git & GitHub course · Chapter 18: Looking Closely (4 missions)
// Inspect history (show, detached peek), gentle undo (restore), renames and
// removals (git mv / git rm), and a real scenario: find and revert the
// midnight edit.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_18: Chapter = {
  id: 'ch18',
  title: 'Looking Closely',
  emoji: '🔎',
  blurb: 'Read old pages, undo gently, rename and remove — and catch a midnight edit.',
  missions: [
    {
      id: 'ch18.m1',
      chapterId: 'ch18',
      type: 'guided',
      title: 'Read Old Pages',
      emoji: '👁️',
      xp: 55,
      briefing: [
        'Three days of the log wait in the ledger. Time travel is the whole promise of git — here is the reading side of it.',
        'You will inspect any commit with git show, briefly VISIT the past in detached HEAD, and come straight home.',
      ],
      motd: [
        '  Mission 1 · Read Old Pages',
        '  The past is a place. You may visit. Do not unpack.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
          {
            msg: 'Day 3: the gull incident',
            files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: a gull stole the compass\n' },
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard:',
          cmd: 'cd ship-log',
          teach: 'The ledger sits in ~/ship-log, three entries deep.',
          expect: 'the prompt changes to ~/ship-log',
          check: { kind: 'cwdIs', path: '/home/tako/ship-log' },
        }),
        g({
          id: 's2',
          text: 'One line per entry, all three. Type:',
          cmd: 'git log --oneline',
          teach:
            'Newest first, always. The 7-character codes are short commit ids — real git accepts any unique prefix of the full id.',
          expect: 'three lines: the gull incident on top',
          check: all(
            { kind: 'cmdRan', pattern: '^git log --oneline( +-n +\\d+)?$' },
            { kind: 'outputMatches', pattern: 'Day 1: sighted the bay' },
          ),
        }),
        g({
          id: 's3',
          text: 'Inspect TWO steps back — the calm day. Type:',
          cmd: 'git show HEAD~2',
          teach:
            'HEAD~2 means "two commits before where I stand". git show prints that commit\u2019s diff: you are reading exactly what changed that day.',
          expect: 'a diff whose + line is Day 1: sighted the bay',
          note: 'HEAD~1 is yesterday. HEAD~2 is the day before. HEAD alone is now.',
          check: all(
            { kind: 'cmdRan', pattern: '^git show( +HEAD~\\d+)?\\s*$' },
            { kind: 'outputMatches', pattern: '\\+Day 1' },
          ),
        }),
        g({
          id: 's4',
          text: 'VISIT the past: check out the very first day. Type:',
          cmd: 'git checkout main~2',
          teach:
            'git checkout with a commit id moves YOU to that moment: the folder\u2019s tracked files become exactly as they were then. git calls this DETACHED HEAD — you are a visitor, on no branch.',
          expect: 'a friendly Note about switching, then HEAD is now at ... Day 1',
          note: 'cat captain.log — the gull day is GONE from the page. You really are in the past.',
          check: all(
            { kind: 'cmdRan', pattern: '^git checkout +\\S+$' },
            { kind: 'outputMatches', pattern: 'HEAD is now at' },
          ),
        }),
        g({
          id: 's5',
          text: 'Enough sightseeing. Hop straight back to main. Type:',
          cmd: 'git switch -',
          teach:
            'git switch - returns to wherever you were before the detour (like cd -). Detached HEAD is for looking, never for working — do new work on a branch (next chapter!).',
          expect: "Switched to branch 'main'",
          note: 'Visiting the past never damaged it. That is the deal.',
          check: all(
            { kind: 'cmdRan', pattern: '^git switch -$' },
            { kind: 'gitBranchIs', branch: 'main' },
            { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'gull stole the compass' },
          ),
        }),
      ],
    },
    {
      id: 'ch18.m2',
      chapterId: 'ch18',
      type: 'guided',
      title: 'The Gentle Undo',
      emoji: '↩️',
      xp: 50,
      briefing: [
        'You wrote a draft line, staged it… and immediately regretted it. Happens hourly in real life.',
        'git restore unstages; git restore again discards. Two gentle moves, nothing lost but the mistake.',
      ],
      motd: [
        '  Mission 2 · The Gentle Undo',
        '  Unstage. Discard. Breathe.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'First entry: the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then stage a regrettable draft (three commands):',
          cmd: 'cd ship-log   then   echo "draft: mutiny?? probably not" >> captain.log   then   git add captain.log',
          teach:
            'The mistake is now in the basket. git status would show it as staged — ready to be sealed into history. It is not sealed yet. That is the mercy of staging.',
          expect: '(after the three commands: a staged change, no commit)',
          check: { kind: 'gitStagedHas', file: 'captain.log' },
        }),
        g({
          id: 's2',
          text: 'Take it back OUT of the basket:',
          cmd: 'git restore --staged captain.log',
          teach:
            'git restore --staged unstages: the basket empties for that file, but YOUR EDIT STAYS on disk. Nothing was committed, so the ledger never knew.',
          expect: '(no output — but git status shows the line back under "not staged")',
          note: 'Older tutorials say git reset HEAD <file> — the same move, older words.',
          check: all(
            { kind: 'cmdRan', pattern: '^git restore --staged +\\S+$' },
            { kind: 'fileContains', path: '/home/tako/ship-log/captain.log', pattern: 'mutiny' },
          ),
        }),
        g({
          id: 's3',
          text: 'Now discard the edit itself:',
          cmd: 'git restore captain.log',
          teach:
            'git restore (no --staged) copies the last committed version over your file. The draft line is gone — this is the one destructive restore. git warns real users; here the draft was fiction anyway.',
          expect: '(no output — the file is exactly as committed)',
          note: 'Discard only what you truly do not want. cat captain.log to see the clean page.',
          check: { kind: 'fileNotContains', path: '/home/tako/ship-log/captain.log', pattern: 'mutiny' },
        }),
        g({
          id: 's4',
          text: 'Prove the world is clean again:',
          cmd: 'git status',
          teach: 'nothing to commit, working tree clean — the gentle undo leaves no scars.',
          expect: 'nothing to commit, working tree clean',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch18.m3',
      chapterId: 'ch18',
      type: 'guided',
      title: 'Renames & Removals',
      emoji: '🚚',
      xp: 50,
      briefing: [
        'Files move. Files die. git mv and git rm do the moving and the forgetting — and stage it in the same breath.',
        'The archive room needs tidying: one rename, one retirement, two tidy commits.',
      ],
      motd: [
        '  Mission 3 · Renames & Removals',
        '  Everything in its place, or nowhere.',
      ],
      gitSeed: {
        dir: 'archive',
        commits: [
          {
            msg: 'Archive room opens',
            files: {
              'drafts/old_charter.txt': 'the old charter, superseded\n',
              'report.txt': 'annual barnacle report: dire\n',
            },
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Into the archive room:',
          cmd: 'cd archive',
          teach: 'The repo sits at ~/archive with a drafts folder inside.',
          expect: 'the prompt changes to ~/archive',
          check: { kind: 'cwdIs', path: '/home/tako/archive' },
        }),
        g({
          id: 's2',
          text: 'Rename the superseded charter (and stage it) in one move:',
          cmd: 'git mv drafts/old_charter.txt drafts/archived_charter.txt',
          teach:
            'git mv = mv + stage-the-rename. Plain mv works too — git figures it out from CONTENT at commit time — but git mv says your intent out loud.',
          expect: '(no output — the file has a new name; drafts/archived_charter.txt)',
          check: all(
            { kind: 'cmdRan', pattern: '^git mv +\\S+ +\\S+$' },
            { kind: 'fileExists', path: '/home/tako/archive/drafts/archived_charter.txt', fileKind: 'file' },
            { kind: 'fileMissing', path: '/home/tako/archive/drafts/old_charter.txt' },
          ),
        }),
        g({
          id: 's3',
          text: 'Commit the rename:',
          cmd: 'git commit -m "Archive the old charter"',
          teach: 'The rename lands in history. Old name in, new name out, content untouched.',
          expect: '[main xxxx] Archive the old charter',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'Archive the old charter' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's4',
          text: 'The barnacle report has served its days. Remove it from disk AND the ledger:',
          cmd: 'git rm report.txt',
          teach:
            'git rm deletes the file and stages the deletion together. Plain rm would delete quietly and git status would show a "deleted" you must stage by hand.',
          expect: "rm 'report.txt' — the file is gone",
          note: 'git rm --cached file forgets the file but keeps it on disk — for accidentally-committed secrets.',
          check: all(
            { kind: 'cmdRan', pattern: '^git rm( +--cached)? +\\S+$' },
            { kind: 'fileMissing', path: '/home/tako/archive/report.txt' },
          ),
        }),
        g({
          id: 's5',
          text: 'Retire it in the ledger too:',
          cmd: 'git commit -m "Retire the barnacle report"',
          teach: 'Deletion is just a snapshot where the file is absent. Nothing in git is ever truly lost — next chapter proves it.',
          expect: '[main xxxx] Retire the barnacle report',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'Retire the barnacle' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch18.m4',
      chapterId: 'ch18',
      type: 'scenario',
      title: 'The Midnight Edit',
      emoji: '🚨',
      xp: 90,
      story: [
        'Overnight, someone snuck an edit into the supplies manifest — the main branch\u2019s newest commit smells of narwhal.',
        'The quartermaster squints at you: "Find it. Show me. Then UNDO it — the polite way, with a paper trail."',
      ],
      briefing: [
        'YOUR GOAL: inspect the history, find the commit that touched supplies.txt, and revert it — a NEW commit that undoes the sneaky edit while leaving it in history for the record.',
        'Tools you have: git log --oneline, git show, git revert. The sneaky commit is the newest one — HEAD.',
      ],
      motd: [
        '  Mission 4 · The Midnight Edit',
        '  Someone was here in the night. The ledger knows.',
      ],
      gitSeed: {
        dir: 'supplies',
        commits: [
          { msg: 'Stock the hold', files: { 'supplies.txt': 'rope x12\ntar x2\nhardtack x40\n' } },
          { msg: 'Add sailcloth', files: { 'supplies.txt': 'rope x12\ntar x2\nhardtack x40\nsailcloth x3\n' } },
          {
            msg: 'Add narwhal shampoo (trust me)',
            files: { 'supplies.txt': 'rope x12\ntar x2\nhardtack x40\nsailcloth x3\nnarwhal shampoo x1\n' },
          },
        ],
      },
      goal: {
        text: 'supplies.txt no longer mentions narwhal shampoo, the history holds a Revert commit, and the tree is clean.',
        check: all(
          { kind: 'fileNotContains', path: '/home/tako/supplies/supplies.txt', pattern: 'narwhal' },
          { kind: 'gitCommitHas', msgPattern: 'Revert' },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'Read first (git log --oneline), verify the suspect (git show), then undo it without erasing it.',
          tool: 'git revert — it takes a commit and writes the OPPOSITE change as a brand-new commit.',
          example: 'git show HEAD shows the newest change; git revert HEAD undoes exactly that one.',
          solution: 'git log --oneline  →  git show HEAD  →  git revert HEAD',
        },
      },
    },
  ],
}

export { CHAPTER_18 }
