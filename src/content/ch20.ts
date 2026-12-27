// ---------------------------------------------------------------------------
// ch20.ts — Git & GitHub course · Chapter 20: The Conflict (4 missions)
// Make a merge conflict on purpose, resolve it, meet --abort, and settle a
// two-cook scenario keeping BOTH sides.
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_20: Chapter = {
  id: 'ch20',
  title: 'The Conflict',
  emoji: '⚔️',
  blurb: 'Two timelines change the same line. Git asks YOU to decide. This is normal.',
  missions: [
    {
      id: 'ch20.m1',
      chapterId: 'ch20',
      type: 'guided',
      title: 'Collision Course',
      emoji: '💥',
      xp: 55,
      briefing: [
        'Everyone hits a MERGE CONFLICT eventually: two branches changed the SAME lines, and git refuses to guess. It is not an error — it is a question.',
        'This mission builds a conflict ON PURPOSE, so the first real one never scares you.',
      ],
      motd: [
        '  Mission 1 · Collision Course',
        '  Today we crash two timelines. On purpose. For science.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [{ msg: 'Recipe: hardtack, plain', files: { 'recipe.txt': 'hardtack: flour, water, tears\n' } }],
        branches: [
          {
            name: 'pirates',
            at: 0,
            commits: [{ msg: 'Pirate version: more rum', files: { 'recipe.txt': 'hardtack: flour, water, RUM\n' } }],
          },
        ],
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard, then give main its OWN version of the recipe (three commands):',
          cmd: 'cd ship-log   then   echo "hardtack: flour, water, extra tears" > recipe.txt   then   git commit -am "Main version: extra tears"',
          teach:
            'git commit -am = add + commit in one for files git ALREADY tracks (-a stages tracked edits only). The Shipwrights\u2019 crew uses it constantly; the basket step is not gone, just folded in.',
          expect: '[main xxxx] Main version: extra tears',
          note: '-a never picks up NEW files — those still need an explicit git add.',
          check: all(
            { kind: 'gitBranchIs', branch: 'main' },
            { kind: 'gitCommitHas', msgPattern: 'Main version' },
            { kind: 'gitClean' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now merge the pirates\u2019 timeline — same file, same line, different truth:',
          cmd: 'git merge pirates',
          teach:
            'main changed recipe.txt, pirates changed recipe.txt, BOTH since they diverged. git will not pick a winner on your behalf — it stops the merge and asks you.',
          expect: 'CONFLICT (content): Merge conflict in recipe.txt — Automatic merge failed',
          note: 'The exit code is nonzero. Failure here MEANS "your turn, human."',
          check: all(
            { kind: 'cmdRan', pattern: '^git merge +\\S+$' },
            { kind: 'outputMatches', pattern: 'CONFLICT \\(content\\): Merge conflict in recipe.txt' },
          ),
        }),
        g({
          id: 's3',
          text: 'Look at what git left in the file:',
          cmd: 'cat recipe.txt',
          teach:
            'The file now holds BOTH versions between markers: <<<<<<< HEAD is yours, ======= divides, >>>>>>> pirates is theirs. Nothing was lost — the fight is preserved on paper.',
          expect: 'markers with both recipes inside',
          check: all(
            { kind: 'cmdRan', pattern: '^cat +\\S+$' },
            { kind: 'outputMatches', pattern: '<<<<<<< HEAD' },
          ),
        }),
        g({
          id: 's4',
          text: 'Ask git where the fight stands:',
          cmd: 'git status',
          teach:
            'status shows "Unmerged paths: both modified: recipe.txt". While any unmerged path exists, git refuses to commit the merge. Your to-do list, written by git itself.',
          expect: 'You are in the middle of a merge · Unmerged paths: recipe.txt',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: 'Unmerged paths' },
          ),
        }),
      ],
    },
    {
      id: 'ch20.m2',
      chapterId: 'ch20',
      type: 'guided',
      title: 'Resolving the Peace',
      emoji: '🕊️',
      xp: 60,
      briefing: [
        'A conflict is already raging in the ship-log kitchen (the seed left it mid-merge). Resolution is three moves: edit the file to the TRUTH, stage it, commit the merge.',
        'The peace treaty: the recipe keeps BOTH the tears and the rum.',
      ],
      motd: [
        '  Mission 2 · Resolving the Peace',
        '  Markers in, markers out. Peace in our time.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Recipe: hardtack, plain', files: { 'recipe.txt': 'hardtack: flour, water, tears\n' } },
          { msg: 'Main version: extra tears', files: { 'recipe.txt': 'hardtack: flour, water, extra tears\n' } },
        ],
        branches: [
          {
            name: 'pirates',
            at: 0,
            commits: [{ msg: 'Pirate version: more rum', files: { 'recipe.txt': 'hardtack: flour, water, RUM\n' } }],
          },
        ],
        mergeConflict: { branch: 'pirates' },
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard and see the battlefield:',
          cmd: 'cd ship-log   then   cat recipe.txt',
          teach:
            'Between <<<<<<< HEAD / ======= / >>>>>>> pirates sit the two rival versions. Everything you do next is ordinary text editing — the markers are just text.',
          expect: 'the file with both versions between markers',
          check: all(
            { kind: 'cmdRan', pattern: '^cat +\\S+$' },
            { kind: 'outputMatches', pattern: '<<<<<<< HEAD' },
          ),
        }),
        g({
          id: 's2',
          text: 'Write the PEACE VERSION — no markers, both ideas:',
          cmd: 'echo "hardtack: flour, water, tears AND rum" > recipe.txt',
          teach:
            'A resolved file has NO markers left — you choose the final truth and overwrite the whole fight with it. Here the truth clearly involves rum.',
          expect: '(no output)',
          check: all(
            { kind: 'fileContains', path: '/home/tako/ship-log/recipe.txt', pattern: 'rum' },
            { kind: 'fileNotContains', path: '/home/tako/ship-log/recipe.txt', pattern: '<<<<<<<|>>>>>>>|^=======$' },
          ),
        }),
        g({
          id: 's3',
          text: 'Declare it resolved — stage the file:',
          cmd: 'git add recipe.txt',
          teach:
            'git add means "I have decided" — staging a formerly-conflicted file marks it resolved. Watch Unmerged paths vanish from git status.',
          expect: '(no output)',
          check: { kind: 'gitStagedHas', file: 'recipe.txt' },
        }),
        g({
          id: 's4',
          text: 'Commit the peace treaty:',
          cmd: 'git commit -m "Merge both recipes: tears and rum"',
          teach:
            'This commit is special: it has TWO parents (main\u2019s version and pirates\u2019 version) — a true merge commit. Without -m, git offers a ready-made message; here you sign it yourself.',
          expect: '[main xxxx] Merge both recipes: tears and rum',
          note: 'git log --oneline now shows the merge at the top. The pirates are family now.',
          check: all(
            { kind: 'gitCommitHas', msgPattern: 'tears and rum' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch20.m3',
      chapterId: 'ch20',
      type: 'guided',
      title: 'The Escape Hatch',
      emoji: '🚪',
      xp: 40,
      briefing: [
        'Sometimes a conflict lands at the worst moment — mid-hotfix, mid-something. You do not have to fight it NOW.',
        'git merge --abort slams the door on the whole merge and restores the world exactly as it was before. The conflict will wait. (It always waits.)',
      ],
      motd: [
        '  Mission 3 · The Escape Hatch',
        '  Not today, conflict. Not today.',
      ],
      gitSeed: {
        dir: 'ship-log',
        commits: [
          { msg: 'Recipe: hardtack, plain', files: { 'recipe.txt': 'hardtack: flour, water, tears\n' } },
          { msg: 'Main version: even more tears', files: { 'recipe.txt': 'hardtack: flour, water, so many tears\n' } },
        ],
        branches: [
          {
            name: 'food_critics',
            at: 0,
            commits: [{ msg: 'Critic version: fewer tears', files: { 'recipe.txt': 'hardtack: flour, water, sourdough\n' } }],
          },
        ],
        mergeConflict: { branch: 'food_critics' },
      },
      steps: [
        g({
          id: 's1',
          text: 'Aboard and confirm the mess is real:',
          cmd: 'cd ship-log   then   git status',
          teach: 'Unmerged paths again. You COULD resolve it — this mission, you choose the door instead.',
          expect: 'You are in the middle of a merge · Unmerged paths',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'outputMatches', pattern: 'Unmerged paths' },
          ),
        }),
        g({
          id: 's2',
          text: 'Take the escape hatch:',
          cmd: 'git merge --abort',
          teach:
            'git merge --abort cancels the entire merge: markers vanish, the file returns to your pre-merge version, the merge state dissolves. As if it never happened — because in git, it un-happened.',
          expect: '(no output — silence, and peace)',
          note: 'The critics\u2019 branch still exists. You can merge it later, braver.',
          check: all(
            { kind: 'cmdRan', pattern: '^git merge --abort\\s*$' },
            { kind: 'fileContains', path: '/home/tako/ship-log/recipe.txt', pattern: 'so many tears' },
            { kind: 'fileNotContains', path: '/home/tako/ship-log/recipe.txt', pattern: 'sourdough|<<<<<<<' },
          ),
        }),
        g({
          id: 's3',
          text: 'Confirm the ledger never knew:',
          cmd: 'git status',
          teach: 'nothing to commit, working tree clean — the abort restored the world precisely. Escape hatches only work because git keeps perfect records.',
          expect: 'nothing to commit, working tree clean',
          check: all(
            { kind: 'cmdRan', pattern: '^git status\\s*$' },
            { kind: 'gitClean' },
          ),
        }),
      ],
    },
    {
      id: 'ch20.m4',
      chapterId: 'ch20',
      type: 'scenario',
      title: 'The Recipe Feud',
      emoji: '🚨',
      xp: 95,
      story: [
        'Two cooks, one chowder file, zero communication. Cook A added kraken; cook B added saffron — same line of the ingredient list.',
        'The tavern opens in an hour. The town LOVES both. Your job: keep both, markers gone, merge done, everyone eats.',
      ],
      briefing: [
        'YOUR GOAL: resolve the conflict in chowder.txt keeping BOTH the kraken line AND the saffron line, then finish the merge with a commit.',
        'The file is already mid-conflict (git status will show Unmerged paths). Edit, add, commit — the peace treaty is yours to sign.',
      ],
      motd: [
        '  Mission 4 · The Recipe Feud',
        '  Kraken or saffron? Wrong question. Both.',
      ],
      gitSeed: {
        dir: 'tavern',
        commits: [
          { msg: 'Chowder base recipe', files: { 'chowder.txt': 'chowder: clams, cream, potato\n' } },
          { msg: 'Main tweak: extra cream', files: { 'chowder.txt': 'chowder: clams, EXTRA cream, potato\n' } },
        ],
        branches: [
          {
            name: 'cook-a',
            at: 0,
            commits: [{ msg: 'Cook A: add the kraken', files: { 'chowder.txt': 'chowder: clams, cream, potato\nkraken meat (optional, brave)\n' } }],
          },
          {
            name: 'cook-b',
            at: 0,
            commits: [{ msg: 'Cook B: add the saffron', files: { 'chowder.txt': 'chowder: clams, cream, potato\nsaffron (a pinch, expensive)\n' } }],
          },
        ],
        mergeConflict: { branch: 'cook-b' },
      },
      goal: {
        text: 'chowder.txt contains kraken AND saffron, has no conflict markers left, the merge is committed, and the tree is clean.',
        check: all(
          { kind: 'fileContains', path: '/home/tako/tavern/chowder.txt', pattern: 'kraken' },
          { kind: 'fileContains', path: '/home/tako/tavern/chowder.txt', pattern: 'saffron' },
          { kind: 'fileNotContains', path: '/home/tako/tavern/chowder.txt', pattern: '<<<<<<<|>>>>>>>|^=======\s*$' },
          { kind: 'gitCommitHas', msgPattern: 'Merge' },
          { kind: 'gitClean' },
        ),
        hints: {
          idea: 'The file holds both versions between markers. The resolution is: everything above the =======, everything below it, no markers.',
          tool: 'echo the full combined file with > (or edit line by line), then git add chowder.txt, then git commit -m.',
          example: 'echo -e "chowder: clams, cream, potato\nkraken meat (optional, brave)\nsaffron (a pinch, expensive)" > chowder.txt — note the -e for the \n newlines.',
          solution:
            'echo -e "chowder: clams, cream, potato\nkraken meat (optional, brave)\nsaffron (a pinch, expensive)" > chowder.txt  →  git add chowder.txt  →  git commit -m "Merge both cooks: kraken meets saffron"',
        },
      },
    },
  ],
}

export { CHAPTER_20 }
