// ---------------------------------------------------------------------------
// ch23.ts — Git & GitHub course · Chapter 23: Working With Others (4 missions)
// The feature-branch dance, opening a pull request, merging it and syncing,
// plus an overnight scenario combining pull --rebase with a push.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_23: Chapter = {
  id: 'ch23',
  title: 'Working With Others',
  emoji: '🤝',
  blurb: 'The feature branch → push → pull request → merge loop. How every team on earth ships.',
  missions: [
    {
      id: 'ch23.m1',
      chapterId: 'ch23',
      type: 'guided',
      title: 'The Feature Branch Dance',
      emoji: '🌿',
      xp: 55,
      briefing: [
        'Teams never commit straight to main. The rhythm: branch → work → push the BRANCH → open a pull request → merge. This mission is the first half of that dance.',
        'The ship-log repo lives on github already. You will grow a beacon feature on its own branch and publish THAT branch.',
      ],
      motd: [
        '  Mission 1 · The Feature Branch Dance',
        '  main stays sacred. Work happens on branches.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
        remotes: [{ name: 'origin', url: 'https://github.com/tako/ship-log.git' }],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, sign in, then grow the feature branch:',
          cmd: 'cd ship-log   then   gh auth login   then   git switch -c feature/beacon',
          teach:
            'Feature branches get descriptive names — feature/beacon, fix/leak, docs/manifest. The slash keeps them sorted together in every branch list.',
          expect: "Switched to a new branch 'feature/beacon'",
          check: all(
            { kind: 'cmdRan', pattern: '^git switch -c +\\S+$' },
            { kind: 'gitBranchIs', branch: 'feature/beacon' },
          ),
        }),
        g({
          id: 's2',
          text: 'Build the feature (three commands, the usual dance):',
          cmd: 'echo "beacon: lit at dusk, dark at dawn" > beacon.md   then   git add beacon.md   then   git commit -m "Add the beacon plan"',
          teach: 'Ordinary work — but it stacks on feature/beacon, and main never noticed a thing.',
          expect: '[feature/beacon xxxx] Add the beacon plan',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'beacon plan' },
            { kind: 'gitBranchIs', branch: 'feature/beacon' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's3',
          text: 'Publish the BRANCH itself:',
          cmd: 'git push -u origin feature/beacon',
          teach:
            'Pushing a branch copies THAT timeline to github — main stays as it was. -u sets up tracking so future pushes from this branch need no arguments.',
          expect: '* [new branch]      feature/beacon -> feature/beacon',
          note: 'On github, your branch now exists as a proposal waiting to happen.',
          check: all(
            { kind: 'cmdRan', pattern: '^git push( +-u)?( +\\S+ +\\S+)?$' },
            { kind: 'gitPushed', branch: 'feature/beacon' },
          ),
        }),
        g({
          id: 's4',
          text: 'Confirm main was untouched:',
          cmd: 'gh repo view tako/ship-log',
          teach:
            'commits on github counts the DEFAULT branch (main): still just day 1. Your feature waits in the wings — next mission, it makes its debut: the pull request.',
          expect: 'commits on github: 1 (main only — the feature is a separate branch)',
          check: all(
            { kind: 'cmdRan', pattern: '^gh repo view.*$' },
            { kind: 'outputMatches', pattern: 'commits on github: 1' },
          ),
        }),
      ],
    },
    {
      id: 'ch23.m2',
      chapterId: 'ch23',
      type: 'guided',
      title: 'Open the Pull Request',
      emoji: '📬',
      xp: 55,
      briefing: [
        'A PULL REQUEST (PR) says: "Here is my branch. Please consider folding it into main." It is where teammates READ the diff, discuss, and approve.',
        'Your feature/beacon branch is already on github (last mission). gh pr create opens the proposal without touching a browser.',
      ],
      motd: [
        '  Mission 2 · Open the Pull Request',
        '  The proposal, the discussion, the decision.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
        branches: [
          {
            name: 'feature/beacon',
            commits: [{ msg: 'Add the beacon plan', files: { 'captain.log': 'Day 1: sighted the bay\n', 'beacon.md': 'beacon: lit at dusk, dark at dawn\n' } }],
          },
        ],
        remotes: [
          {
            name: 'origin',
            url: 'https://github.com/tako/ship-log.git',
            pushedBranches: ['feature/beacon'],
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, sign in, and confirm you stand on the feature branch:',
          cmd: 'cd ship-log   then   gh auth login   then   git switch feature/beacon',
          teach:
            'gh pr create proposes the branch you are CURRENTLY ON (it must be pushed — yours is). Standing on the right branch is half the ritual.',
          expect: "Switched to branch 'feature/beacon'",
          check: { kind: 'gitBranchIs', branch: 'feature/beacon' },
        }),
        g({
          id: 's2',
          text: 'Open the proposal:',
          cmd: 'gh pr create --title "Add the beacon plan" --body "Lights the reef at dusk. Review the dusk part."',
          teach:
            '--title is the headline reviewers see; --body is the letter that goes with it. gh compares your branch against main and shows what WOULD change.',
          expect: 'Creating pull request for feature/beacon into main... then a pull/1 link',
          note: 'PR number 1 — every repository counts its proposals from 1.',
          check: all(
            { kind: 'cmdRan', pattern: '^gh pr create.*$' },
            { kind: 'ghPr', state: 'open', titlePattern: 'beacon' },
            { kind: 'outputMatches', pattern: 'pull/1' },
          ),
        }),
        g({
          id: 's3',
          text: 'Read your own proposal like a reviewer would:',
          cmd: 'gh pr view',
          teach:
            'gh pr view shows the PR on the current branch: title, state, head→base. In real teams this page is where the discussion lives — review comments, approvals, requested changes.',
          expect: 'Pull request #1: Add the beacon plan · state: open',
          check: all(
            { kind: 'cmdRan', pattern: '^gh pr view.*$' },
            { kind: 'outputMatches', pattern: 'state: open' },
          ),
        }),
        g({
          id: 's4',
          text: 'List the queue of open proposals:',
          cmd: 'gh pr list',
          teach:
            'On a real repository this list IS the team\u2019s work queue. Yours shows one lonely (but proud) proposal.',
          expect: '#1  Add the beacon plan [feature/beacon]',
          check: all(
            { kind: 'cmdRan', pattern: '^gh pr list.*$' },
            { kind: 'outputMatches', pattern: '#1' },
          ),
        }),
      ],
    },
    {
      id: 'ch23.m3',
      chapterId: 'ch23',
      type: 'guided',
      title: 'Merge the PR',
      emoji: '🔀',
      xp: 60,
      briefing: [
        'The beacon plan is approved (the penguins signed off). Merging the PR folds feature/beacon into main ON GITHUB — then your local main pulls the news down.',
        'Notice the full circle: work went UP as a branch and comes back DOWN as part of main.',
      ],
      motd: [
        '  Mission 3 · Merge the PR',
        '  Approved. Folded. Synced.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
        branches: [
          {
            name: 'feature/beacon',
            commits: [{ msg: 'Add the beacon plan', files: { 'captain.log': 'Day 1: sighted the bay\n', 'beacon.md': 'beacon: lit at dusk, dark at dawn\n' } }],
          },
        ],
        remotes: [
          {
            name: 'origin',
            url: 'https://github.com/tako/ship-log.git',
            pushedBranches: ['feature/beacon'],
            prs: [{ title: 'Add the beacon plan', body: 'Lights the reef at dusk. Review the dusk part.', head: 'feature/beacon' }],
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, sign in, then fold the proposal into main (on github):',
          cmd: 'cd ship-log   then   gh auth login   then   gh pr merge 1',
          teach:
            'gh pr merge N merges ON THE SERVER: github creates the merge commit, marks the PR as merged, and usually offers to delete the finished branch. Your local copy knows nothing yet.',
          expect: '✓ Merged pull request #1: "Add the beacon plan"',
          note: 'In real teams someone ELSE clicks this, after review. The mechanism is identical.',
          check: all(
            { kind: 'cmdRan', pattern: '^gh pr merge.*$' },
            { kind: 'ghPr', state: 'merged', number: 1 },
          ),
        }),
        g({
          id: 's2',
          text: 'Return to main locally:',
          cmd: 'git switch main',
          teach: 'The news arrives on main — stand where you want to receive it.',
          expect: "Switched to branch 'main'",
          check: { kind: 'gitBranchIs', branch: 'main' },
        }),
        g({
          id: 's3',
          text: 'Pull the merged work down:',
          cmd: 'git pull',
          teach:
            'Your local main was strictly behind github\u2019s main (which now holds the merge commit) — so this pull fast-forwards. beacon.md materializes. The circle is complete.',
          expect: 'Fast-forward — beacon.md arrives',
          note: 'branch main was strictly behind origin/main → fast-forward, the cleanest kind of sync.',
          check: all(
            { kind: 'cmdRan', pattern: '^git pull( +--rebase)?\\s*$' },
            { kind: 'fileExists', path: '/home/tako/ship-log/beacon.md', fileKind: 'file' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's4',
          text: 'See the merge commit in your own history:',
          cmd: 'git log --oneline -n 2',
          teach:
            '"Merge pull request #1" sits at the top — a genuine github-made merge commit, now part of YOUR local ledger. This up-down loop is the entire collaboration model of github.',
          expect: 'top entry: Merge pull request #1 from tako/feature/beacon',
          check: all(
            { kind: 'cmdRan', pattern: '^git log.*$' },
            { kind: 'outputMatches', pattern: 'Merge pull request #1' },
          ),
        }),
      ],
    },
    {
      id: 'ch23.m4',
      chapterId: 'ch23',
      type: 'scenario',
      title: 'Overnight Delivery',
      emoji: '🚨',
      xp: 100,
      story: [
        'You stayed up late polishing the galley ledger and committed your work locally — but never pushed.',
        'Overnight, reefmate pushed a galley upgrade to main. This morning: your push will bounce, your commit must survive, and the galley must ship BOTH upgrades. One tidy sequence.',
      ],
      briefing: [
        'YOUR GOAL: get everything onto github — reefmate\u2019s galley upgrade AND your own commit (any message you like) — with main pushed and clean. The reefmate move: pull --rebase, push.',
        'Bonus respect: do a quick git log --oneline afterward and READ the order of events. That line is the story of the night.',
      ],
      motd: [
        '  Mission 4 · Overnight Delivery',
        '  Two cooks, one pot, one clean history.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
        remotes: [
          {
            name: 'origin',
            url: 'https://github.com/tako/ship-log.git',
            ahead: [{ msg: 'reefmate: the galley upgrade', files: { 'galley.md': 'two stoves, one dream\n' } }],
          },
        ],
      },
      goal: {
        text: 'github\u2019s main holds the galley upgrade AND your commit; local main is pushed, clean, and ahead-of-nothing.',
        check: all(
          { kind: 'gitPushed' },
          { kind: 'gitCommitHas', msgPattern: 'galley upgrade' },
          { kind: 'gitCommitCount', min: 3 },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'Your commit is local-only; the teammate\u2019s is remote-only. Reconcile locally first (rebase replays YOURS on top of theirs), then push once.',
          tool: 'git pull --rebase then git push — the same cure as the rejected push, and now you know WHY it works.',
          example: 'echo "my galley note" > galley_note.md → git add galley_note.md → git commit -m "Polish the galley ledger" → git pull --rebase → git push.',
          solution:
            'gh auth login  →  echo "my galley note" > galley_note.md  →  git add galley_note.md  →  git commit -m "Polish the galley ledger"  →  git pull --rebase  →  git push',
        },
      },
    },
  ],
}

export { CHAPTER_23 }
