// ---------------------------------------------------------------------------
// ch24.ts — Git & GitHub course · Chapter 24: Ship the Lighthouse (2 missions)
// The capstone boss: the entire workflow — branch, fix, ignore-file commit,
// push, PR, merge, sync, tag — plus a free-forge playground.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all } from './guide'
import { Mission } from './types'

const CHAPTER_24: Chapter = {
  id: 'ch24',
  title: 'Ship the Lighthouse',
  emoji: '🏁',
  blurb: 'The graduation run: branch, commit, push, pull request, merge, sync, tag. Then it ships.',
  missions: [
    {
      id: 'ch24.m1',
      chapterId: 'ch24',
      type: 'scenario',
      title: 'FINAL BOSS: The Lighthouse Release',
      emoji: '🏰',
      xp: 150,
      badge: 'shipwright',
      story: [
        'The lighthouse repo is cloned and waiting. A release ships tonight: the beacon lens fix, a tidy .gitignore, a proper pull request, a merged main, and a v1.0 tag to remember it by.',
        'The whole course was rehearsal. This is the show. Take your time — every step is one you have done before.',
      ],
      briefing: [
        'YOUR GOAL — the full release dance, in whatever order feels natural (the hints hold a proven order):',
        '· a branch holding BOTH a beacon fix and a .gitignore commit (two commits, tidy messages)',
        '· the branch pushed to github, opened as PR #1, and MERGED',
        '· local main synced (pull), working tree clean',
        '· the commit tagged v1.0',
        'Earn the Shipwright\u2019s badge and the penguins will name a boat after you.',
      ],
      motd: [
        '  Mission 1 · FINAL BOSS: The Lighthouse Release',
        '  Everything you know. One repo. Tonight it ships.',
      ],
      gitSeed: {
        dir: 'lighthouse',
        commits: [
          {
            msg: 'Lighthouse skeleton',
            files: {
              'beacon.txt': 'lens: cracked\nschedule: nightfall\n',
              'logs/beacon.log': 'dec 26: flicker\n',
              'README.md': 'the lighthouse of shell island — ships depend on it\n',
            },
          },
        ],
        remotes: [{ name: 'origin', url: 'https://github.com/tako/lighthouse.git' }],
      },
      goal: {
        text: 'On main: beacon.txt says the lens is polished, .gitignore exists in history, the PR is merged, main is pushed and clean, and the release commit carries a v1.0 tag.',
        check: all(
          { kind: 'gitBranchIs', branch: 'main' },
          { kind: 'fileContains', path: '/home/tako/lighthouse/beacon.txt', pattern: 'polished' },
          { kind: 'fileNotContains', path: '/home/tako/lighthouse/beacon.txt', pattern: 'cracked' },
          { kind: 'fileExists', path: '/home/tako/lighthouse/.gitignore', fileKind: 'file' },
          { kind: 'gitCommitHas', msgPattern: 'lens|beacon fix' },
          { kind: 'gitCommitHas', file: '.gitignore' },
          { kind: 'ghPr', state: 'merged', repo: 'tako/lighthouse' },
          { kind: 'gitPushed' },
          { kind: 'gitTagIs', tag: 'v1.0' },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'Two WORK commits live on the branch (lens fix, then the ignore file). The branch goes up, comes back as a merged PR, main syncs, THEN you cut the tag.',
          tool: 'switch -c → edit/add/commit ×2 → push -u → gh pr create → gh pr merge → switch main → git pull → git tag v1.0.',
          example: 'echo "lens: polished" > beacon.txt is the fix; echo "logs/" > .gitignore is the tidy-up.',
          solution:
            'gh auth login  →  git switch -c release/lens  →  echo "lens: polished" > beacon.txt  →  git add beacon.txt  →  git commit -m "Fix the beacon lens"  →  echo "logs/" > .gitignore  →  git add .gitignore  →  git commit -m "Ignore the beacon logs"  →  git push -u origin release/lens  →  gh pr create --title "Release: polished lens" --body "ships tonight"  →  gh pr merge 1  →  git switch main  →  git pull  →  git tag v1.0',
        },
      },
    },
    {
      id: 'ch24.m2',
      chapterId: 'ch24',
      type: 'playground',
      title: 'The Free Forge',
      emoji: '🛠️',
      xp: 30,
      briefing: [
        'Your own repository, your own github home, no script. Forge something: a manifest, a poem, a fleet roster.',
        'Complete the mission with 8 DIFFERENT commands. The forge is yours.',
      ],
      motd: [
        '  Mission 2 · The Free Forge',
        '  Anvil hot. Ideas welcome.',
      ],
      gitSeed: {
        dir: 'forge',
        commits: [
          { msg: 'The forge opens', files: { 'README.md': 'the free forge — build something\n' } },
          {
            msg: 'First workpiece',
            files: { 'fleet.md': 'the Dinghy of Curiosity\nthe Schooner of Patience\n' },
          },
        ],
        remotes: [{ name: 'origin', url: 'https://github.com/tako/forge.git' }],
      },
      suggestions: [
        'gh auth login && git pull',
        'git switch -c my-idea',
        'echo "a new vessel: The Rubber Duck" > fleet.md && git diff',
        'git add fleet.md && git commit -m "Add the duck"',
        'git log --oneline',
        'git push -u origin my-idea',
        'gh pr create --title "The duck" --body "it floats"',
        'git show HEAD~1',
      ],
      goal: {
        text: 'Run at least 8 different commands.',
        check: { kind: 'distinctCmds', min: 8 },
        hints: {
          idea: 'Any mix counts. Try the whole loop once: branch → change → commit → push.',
          tool: 'git + gh, everything from the course is loaded.',
          example: 'git status, echo "..." > file, git add file, git commit -m "msg", git log --oneline, git push…',
          solution: 'There is no single solution — forge freely!',
        },
      },
    } as Mission,
  ],
}

export { CHAPTER_24 }
