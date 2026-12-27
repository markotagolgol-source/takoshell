// ---------------------------------------------------------------------------
// ch22.ts — Git & GitHub course · Chapter 22: Remotes & GitHub (5 missions)
// gh auth, gh repo create, the first push, cloning, fetch/pull from a teammate,
// and the classic rejected push resolved with pull --rebase.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_22: Chapter = {
  id: 'ch22',
  title: 'Remotes & GitHub',
  emoji: '☁️',
  blurb: 'Give your ledger a second home on github.com — push, clone, pull, survive rejection.',
  missions: [
    {
      id: 'ch22.m1',
      chapterId: 'ch22',
      type: 'guided',
      title: 'Meet GitHub',
      emoji: '🔑',
      xp: 50,
      briefing: [
        'A ledger with one copy lives in fear of fire. GITHUB is where repositories get their second home — with backup, sharing, and a social layer on top.',
        'This island runs a friendly simulator of github.com: the commands are the real ones, the flow is the real flow, and nobody needs your password. The `gh` CLI talks to it from the terminal.',
        '(On a real machine, gh auth login opens a browser. Here, the penguins vouch for you.)',
      ],
      motd: [
        '  Mission 1 · Meet GitHub',
        '  Every ledger deserves a second home.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Sign in to github.com from the terminal:',
          cmd: 'gh auth login',
          teach:
            'gh is GitHub\u2019s official CLI. auth login is the one-time handshake — on a real machine it opens a browser and ties your terminal to your account. Here, the tide does the paperwork.',
          expect: '✓ Logged in as tako',
          check: all(
            { kind: 'cmdRan', pattern: '^gh auth login\\s*$' },
            { kind: 'ghAuth' },
          ),
        }),
        g({
          id: 's2',
          text: 'Create your remote home for the ship\u2019s ledger:',
          cmd: 'gh repo create ship-log --public',
          teach:
            'gh repo create makes an empty repository on github.com under your account (--public = anyone may read it). It is BORN EMPTY — no files, no commits. It is a destination, not a copy.',
          expect: '✓ Created repository tako/ship-log on github.com',
          note: 'Without --public you would get a private repo — visible only to you.',
          check: all(
            { kind: 'cmdRan', pattern: '^gh repo create +\\S+.*$' },
            { kind: 'outputMatches', pattern: 'Created repository tako/ship-log' },
          ),
        }),
        g({
          id: 's3',
          text: 'Inspect your new remote home:',
          cmd: 'gh repo view tako/ship-log',
          teach:
            'gh repo view prints what github knows: owner, name, default branch (main), and commit count — currently zero. The empty building awaits your ledger.',
          expect: 'tako/ship-log · default branch: main · commits on github: 0',
          check: all(
            { kind: 'cmdRan', pattern: '^gh repo view.*$' },
            { kind: 'outputMatches', pattern: 'commits on github: 0' },
          ),
        }),
        g({
          id: 's4',
          text: 'Check the handshake whenever unsure:',
          cmd: 'gh auth status',
          teach:
            'A tiny command that answers "am I signed in, and as whom?" — the first thing to run when a push mysteriously fails on a real machine.',
          expect: '✓ Logged in to github.com as tako',
          check: all(
            { kind: 'cmdRan', pattern: '^gh auth status\\s*$' },
            { kind: 'outputMatches', pattern: 'Logged in' },
          ),
        }),
      ],
    },
    {
      id: 'ch22.m2',
      chapterId: 'ch22',
      type: 'guided',
      title: 'First Push',
      emoji: '☁️',
      xp: 60,
      briefing: [
        'The local ledger has three entries. github.com has an empty repo called tako/ship-log. Time to introduce them.',
        'git remote add names the destination; git push -u sends the work and pins the relationship forever after.',
      ],
      motd: [
        '  Mission 2 · First Push',
        '  Send the ledger to the clouds.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } },
          { msg: 'Day 2: calm seas', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\n' } },
          { msg: 'Day 3: the pearl found', files: { 'captain.log': 'Day 1: sighted the bay\nDay 2: calm seas\nDay 3: found the pearl\n', 'pearl.txt': 'one (1) pearl, magnificent\n' } },
        ],
        // the empty github home created in the last mission (fresh session: recreate it)
        githubRepos: [{ url: 'https://github.com/tako/ship-log.git', commits: [] }],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, sign in, then introduce your repo to its remote home:',
          cmd: 'cd ship-log   then   gh auth login   then   git remote add origin https://github.com/tako/ship-log.git',
          teach:
            'git remote add ORIGIN URL teaches your repository a NAMED DESTINATION. origin is the centuries-old default nickname for "where this repo came from / is going". Locally nothing moves — this is address book work.',
          expect: '(no output — the address is recorded; see it with git remote -v)',
          check: all(
            { kind: 'cmdRan', pattern: '^git remote add +\\S+ +\\S+$' },
            { kind: 'gitRemoteIs', url: 'https://github.com/tako/ship-log.git' },
          ),
        }),
        g({
          id: 's2',
          text: 'Read your address book:',
          cmd: 'git remote -v',
          teach:
            '-v (verbose) lists every remote name and its URL — once for fetch, once for push. One remote, one address, zero surprises.',
          expect: 'origin  https://github.com/tako/ship-log.git (fetch) / (push)',
          check: all(
            { kind: 'cmdRan', pattern: '^git remote( +-v)?$' },
            { kind: 'outputMatches', pattern: 'github.com/tako/ship-log' },
          ),
        }),
        g({
          id: 's3',
          text: 'Send the whole ledger to the clouds:',
          cmd: 'git push -u origin main',
          teach:
            'git push uploads commits your remote lacks. -u (--set-upstream) ALSO records "my main tracks origin/main" — type it once on the first push, and forever after a bare git push just works.',
          expect: '* [new branch]      main -> main · branch main set up to track origin/main',
          note: 'From now on: git push. Two syllables of daily habit.',
          check: all(
            { kind: 'cmdRan', pattern: '^git push( +-u)?( +origin +main)?$' },
            { kind: 'gitPushed' },
            { kind: 'gitCommitCount', min: 3 },
          ),
        }),
        g({
          id: 's4',
          text: 'Confirm the relationship in status:',
          cmd: 'git status',
          teach:
            '"Your branch is up to date with origin/main" — your local main and the cloud copy point at the same commit. This line is how you will ALWAYS know whether a push is due.',
          expect: 'up to date with origin/main',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: "up to date with 'origin/main'" },
          ),
        }),
        g({
          id: 's5',
          text: 'Watch github itself confirm arrival:',
          cmd: 'gh repo view tako/ship-log',
          teach: 'commits on github: 3 — the empty building is now a furnished home. Your ledger survives a flooded island.',
          expect: 'commits on github: 3',
          check: all(
            { kind: 'cmdRan', pattern: '^gh repo view.*$' },
            { kind: 'outputMatches', pattern: 'commits on github: [1-9]' },
          ),
        }),
      ],
    },
    {
      id: 'ch22.m3',
      chapterId: 'ch22',
      type: 'guided',
      title: 'The Clone',
      emoji: '📥',
      xp: 55,
      briefing: [
        'The Shipwrights published their recipe collection on github. Getting a full copy onto any machine is ONE command: git clone.',
        'Clone brings the commits, the branches, the history — and wires origin automatically so push/pull work from minute one.',
      ],
      motd: [
        '  Mission 3 · The Clone',
        '  One command. A whole repository.',
      ],
      gitSeed: {
        githubRepos: [
          {
            url: 'https://github.com/shipwrights/reef-recipes.git',
            commits: [
              { msg: 'Kelp soup', files: { 'soup.md': 'kelp, water, patience\n' } },
              { msg: 'Storm stew', files: { 'soup.md': 'kelp, water, patience\nstorm stew: add everything\n' } },
            ],
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Copy the whole repository to this machine:',
          cmd: 'git clone https://github.com/shipwrights/reef-recipes.git',
          teach:
            'git clone downloads the ENTIRE repository — every commit, every branch — into a new folder named after the repo. You do not git init first; clone does everything.',
          expect: "Cloning into 'reef-recipes'... done",
          note: 'Cloning is how every open-source project welcomes you: one URL, whole history.',
          check: all(
            { kind: 'cmdRan', pattern: '^git clone +\\S+.*$' },
            { kind: 'fileExists', path: '/home/tako/reef-recipes/soup.md', fileKind: 'file' },
          ),
        }),
        g({
          id: 's2',
          text: 'Step inside and read its history:',
          cmd: 'cd reef-recipes   then   git log --oneline',
          teach:
            'The full history came along — two recipes\u2019 worth. You are on main, exactly as the Shipwrights left it.',
          expect: 'two entries: Storm stew, Kelp soup',
          check: all(
            { kind: 'cmdRan', pattern: '^git log( --oneline)?\\s*$' },
            { kind: 'outputMatches', pattern: 'Storm stew' },
          ),
        }),
        g({
          id: 's3',
          text: 'Clone wired the address book for you — look:',
          cmd: 'git remote -v',
          teach:
            'origin already points at the Shipwrights\u2019 URL. That is the clone promise: download AND connect in one step. No git remote add needed here — ever.',
          expect: 'origin  https://github.com/shipwrights/reef-recipes.git (fetch) / (push)',
          check: all(
            { kind: 'cmdRan', pattern: '^git remote( +-v)?$' },
            { kind: 'gitRemoteIs', url: 'https://github.com/shipwrights/reef-recipes.git' },
          ),
        }),
        g({
          id: 's4',
          text: 'Confirm the local and cloud copies agree:',
          cmd: 'git status',
          teach: 'up to date with origin/main — cloned repos are born in perfect sync. The two of you will drift only when the Shipwrights publish something new (next mission: how you find out).',
          expect: "up to date with 'origin/main'",
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: "up to date with 'origin/main'" },
          ),
        }),
      ],
    },
    {
      id: 'ch22.m4',
      chapterId: 'ch22',
      type: 'guided',
      title: 'Fresh From the Mainland',
      emoji: '📡',
      xp: 60,
      briefing: [
        'A teammate, reefmate, pushed a rigging plan to github OVERNIGHT. Your local main knows nothing of it. Yet.',
        'git fetch ASKS politely (download, no merging). git pull ASKS AND INTEGRATES (download + fast-forward/merge). Reading status first tells you which you need.',
      ],
      motd: [
        '  Mission 4 · Fresh From the Mainland',
        '  The teammate sails at night. You read in the morning.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
        remotes: [
          {
            name: 'origin',
            url: 'https://github.com/tako/ship-log.git',
            ahead: [{ msg: 'reefmate: the rigging plan', files: { 'rigging.md': 'spars, stays, and one bowline\n' } }],
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard — status first. Type:',
          cmd: 'cd ship-log   then   git status',
          teach:
            '"up to date with origin/main" — and yet the teammate pushed overnight! This line compares against the last news git FETCHED, which is stale: local git never peeks at the network on its own, it only knows what it has been told.',
          expect: "up to date with 'origin/main' (stale — the news has not arrived locally yet)",
          note: 'This is exactly why the next command exists.',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: "up to date with 'origin/main'" },
          ),
        }),
        g({
          id: 's2',
          text: 'Fetch: go ASK origin for news (without touching your files):',
          cmd: 'git fetch',
          teach:
            'git fetch contacts origin, downloads new commits, and updates origin/main — your own branch and files are UNTOUCHED. It is reading the newspaper, not redecorating.',
          expect: 'an update line for main -> origin/main',
          note: 'The teammate\u2019s commit is now in your repository — filed under origin/main.',
          check: all(
            { kind: 'cmdRan', pattern: '^git fetch( +\\S+)?$' },
            { kind: 'outputMatches', pattern: 'origin/main' },
          ),
        }),
        g({
          id: 's3',
          text: 'Status again — NOW git knows:',
          cmd: 'git status',
          teach:
            '"Your branch is behind origin/main by 1 commit, and can be fast-forwarded." The fetch turned the stale line into an honest one. You are 1 commit behind, and the path forward is trivial.',
          expect: "Your branch is behind 'origin/main' by 1 commit",
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: "behind 'origin/main'" },
          ),
        }),
        g({
          id: 's4',
          text: 'Pull: bring the news into YOUR branch:',
          cmd: 'git pull',
          teach:
            'git pull = fetch + merge (into your current branch). Since you changed nothing locally, it fast-forwards: main simply slides up to meet origin/main. The rigging plan is yours now.',
          expect: 'Updating xxxx..yyyy · Fast-forward',
          note: 'git pull --rebase is the tidier variant when you HAVE local commits — the next mission lives there.',
          check: all(
            { kind: 'cmdRan', pattern: '^git pull( +--rebase)?\\s*$' },
            { kind: 'fileExists', path: '/home/tako/ship-log/rigging.md', fileKind: 'file' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's5',
          text: 'Status one last time — the whole story in one line:',
          cmd: 'git status',
          teach: 'up to date with origin/main — and MEANING it now. Fetch made you aware; pull made you current. That rhythm — status, pull, work, push — is the heartbeat of every team on github.',
          expect: "up to date with 'origin/main'",
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: "up to date with 'origin/main'" },
          ),
        }),
      ],
    },
    {
      id: 'ch22.m5',
      chapterId: 'ch22',
      type: 'scenario',
      title: 'Push, Rejected',
      emoji: '🚨',
      xp: 100,
      story: [
        'You wrote your own entry while reefmate pushed theirs. Now git push ends in a wall of red: ! [rejected] main -> main (fetch first).',
        'Every git user meets this by week two. It is not failure — it is github protecting the teammate\u2019s work from being stepped on. The cure is: pull (tidily), then push.',
      ],
      briefing: [
        'YOUR GOAL: land BOTH commits on github — reefmate\u2019s rigging plan AND your own reef survey — with main pushed and clean. The tidy cure for a rejected push: git pull --rebase, then git push.',
        '--rebase replays YOUR commits on TOP of the teammate\u2019s, keeping history linear (no merge commit). It reads like the work happened in order: theirs, then yours.',
      ],
      motd: [
        '  Mission 5 · Push, Rejected',
        '  The wall of red is a friend with strict manners.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Day 1: sighted the bay', files: { 'captain.log': 'Day 1: sighted the bay\n' } }],
        remotes: [
          {
            name: 'origin',
            url: 'https://github.com/tako/ship-log.git',
            ahead: [{ msg: 'reefmate: the rigging plan', files: { 'rigging.md': 'spars, stays, and one bowline\n' } }],
          },
        ],
      },
      goal: {
        text: 'github\u2019s main holds BOTH commits (reefmate\u2019s rigging plan and your survey), your local main is pushed and clean.',
        check: all(
          { kind: 'gitPushed' },
          { kind: 'gitCommitHas', msgPattern: 'rigging plan' },
          { kind: 'gitCommitHas', msgPattern: 'reef survey' },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'Push first to SEE the rejection (it teaches the shape). Then: your commits must sit on top of theirs before github accepts anything.',
          tool: 'git pull --rebase replays your local commits onto the fetched origin/main; git push then sails through.',
          example: 'echo "reef survey: the bay in spring" > survey.md → git add survey.md → git commit -m "Add the reef survey" → git push (rejected!) → git pull --rebase → git push.',
          solution:
            'gh auth login  →  echo "reef survey: the bay in spring" > survey.md  →  git add survey.md  →  git commit -m "Add the reef survey"  →  git push  (rejected!)  →  git pull --rebase  →  git push',
        },
      },
    },
  ],
}

export { CHAPTER_22 }
