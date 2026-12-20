// ---------------------------------------------------------------------------
// ch02.ts — Chapter 2: Files & Finds (5 missions)
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_2: Chapter = {
  id: 'ch2',
  title: 'Files & Finds',
  emoji: '🗂️',
  blurb: 'Create, copy, move, delete — and find anything, anywhere.',
  missions: [
    {
      id: 'ch2.m1',
      chapterId: 'ch2',
      type: 'guided',
      title: 'Make & Break',
      emoji: '🛠️',
      xp: 60,
      briefing: [
        'The lifecycle of every file: create, copy, move, delete. Master these four and you can organize any Linux machine in the world.',
        'Remember: nothing here is real, nothing here is permanent, Reset sandbox always works.',
      ],
      seed: { junk: { 'old_report.txt': 'Q1: seagull incidents up 12%\n' } },
      steps: [
        g({
          id: 's1',
          text: 'Create an empty file. Type:',
          cmd: 'touch notes.txt',
          teach:
            'touch creates an empty file (if it does not exist yet). Why "touch"? Because on real systems it also "touches" a file\'s timestamp without changing its contents.',
          expect: '(silence — check with ls and you will see notes.txt)',
          check: all({ kind: 'cmdRan', pattern: '^touch\\b' }, { kind: 'fileExists', path: '/home/tako/notes.txt' }),
        }),
        g({
          id: 's2',
          text: 'Make a safety copy. Type:',
          cmd: 'cp notes.txt backup.txt',
          teach:
            'cp copies a file: cp SOURCE DEST. Before editing any important file on a real server, senior admins make exactly this kind of backup copy. Now you know why.',
          expect: '(silence — two identical files now exist)',
          check: all(
            { kind: 'cmdRan', pattern: '^cp\\b' },
            { kind: 'fileExists', path: '/home/tako/backup.txt' },
          ),
        }),
        g({
          id: 's3',
          text: 'Move the backup into Documents. Type:',
          cmd: 'mv backup.txt Documents/',
          teach:
            'mv moves a file to a new place — and if the destination is just a new NAME, it renames. mv does not leave a copy behind; the original is gone from where it was.',
          expect: '(silence — backup.txt now lives in ~/Documents)',
          note: 'The trailing / in Documents/ means "into that folder". Without it, mv would RENAME the file to "Documents".',
          check: all(
            { kind: 'cmdRan', pattern: '^mv\\b' },
            { kind: 'fileMissing', path: '/home/tako/backup.txt' },
            { kind: 'fileExists', path: '/home/tako/Documents/backup.txt' },
          ),
        }),
        g({
          id: 's4',
          text: 'Delete one junk file. Type:',
          cmd: 'rm junk/old_report.txt',
          teach:
            'rm removes a file. Permanently. Real Linux has no recycle bin — which is why we practice here first. The island resets, so delete fearlessly.',
          expect: '(silence — the file is gone; ls junk to confirm)',
          check: { kind: 'fileMissing', path: '/home/tako/junk/old_report.txt' },
        }),
        g({
          id: 's5',
          text: 'Now remove the whole empty-ish junk folder. Type:',
          cmd: 'rm -r junk',
          teach:
            'rm -r removes a directory and everything inside (r = recursive). This is the famous rm -rf territory — powerful, so real admins double-check the path before pressing Enter.',
          expect: '(silence — the junk folder is gone)',
          note: 'rm refuses to delete the folder you are standing in — the island protects your footing.',
          check: { kind: 'fileMissing', path: '/home/tako/junk' },
        }),
      ],
    },
    {
      id: 'ch2.m2',
      chapterId: 'ch2',
      type: 'guided',
      title: 'Wildcards',
      emoji: '🃏',
      xp: 60,
      briefing: [
        'Typing filenames one by one is for tourists. Wildcards let one command act on many files at once: * means "anything".',
        'This is where Linux starts feeling like a superpower.',
      ],
      seed: { docs: { 'a.txt': 'alpha\n', 'b.txt': 'bravo\n', 'c.txt': 'charlie\n', 'a.log': 'log data\n' } },
      steps: [
        g({
          id: 's1',
          text: 'Go to the docs folder and list only the .txt files. Type:',
          cmd: 'cd docs && ls *.txt',
          teach:
            'The shell expands *.txt to every name ending in .txt BEFORE the command even runs — so ls receives a plain list of files. * matches "anything"; you will also meet ? (one character).',
          expect: 'a.txt  b.txt  c.txt  (a.log is NOT listed)',
          note: '&& runs the second command only if the first succeeds. Two commands, one line.',
          check: all(
            { kind: 'cwdIs', path: '/home/tako/docs' },
            // the cwdIs above already proves they got to docs — this regex only
            // vouches for the wildcard (the lesson), any cd spelling passes
            { kind: 'cmdRan', pattern: 'ls\\s+\\*\\.txt' },
          ),
        }),
        g({
          id: 's2',
          text: 'Make a copies folder. Type:',
          cmd: 'mkdir copies',
          teach:
            'Plain old mkdir — you know this one. We need somewhere to put the copies.',
          expect: '(silence)',
          check: { kind: 'fileExists', path: '/home/tako/docs/copies', fileKind: 'dir' },
        }),
        g({
          id: 's3',
          text: 'Copy ALL the .txt files into copies in one stroke. Type:',
          cmd: 'cp *.txt copies/',
          teach:
            'The shell expands *.txt into a.txt b.txt c.txt, so this really runs: cp a.txt b.txt c.txt copies/. One wildcard, three files, zero typing. This pattern scales to 3,000 files.',
          expect: '(silence — run ls copies to see all three)',
          check: all(
            { kind: 'cmdRan', pattern: '^cp\\s+\\*\\.txt\\s+copies/?\\s*$' },
            { kind: 'fileExists', path: '/home/tako/docs/copies/a.txt' },
            { kind: 'fileExists', path: '/home/tako/docs/copies/c.txt' },
          ),
        }),
        g({
          id: 's4',
          text: 'Rename one file. Type:',
          cmd: 'mv a.txt 1-a.txt',
          teach:
            'mv with a new name in the same folder = rename. Same command as moving, because in Linux "moving" and "renaming" are the same operation under the hood.',
          expect: '(silence — a.txt is now called 1-a.txt)',
          note: 'The new name starts with the DIGIT 1 (one) — but mv is the lesson: any new name you pick completes this step.',
          check: all(
            { kind: 'fileMissing', path: '/home/tako/docs/a.txt' },
            { kind: 'someFileBesides', dir: '/home/tako/docs', exclude: ['b.txt', 'c.txt', 'a.log', 'copies'] },
          ),
        }),
      ],
    },
    {
      id: 'ch2.m3',
      chapterId: 'ch2',
      type: 'puzzle',
      title: 'Hidden Things',
      emoji: '🫥',
      xp: 75,
      story: [
        'The elders hide their truths in files whose names start with a dot. Hidden files do not show up in plain ls — you have to ASK.',
      ],
      briefing: [
        'YOUR GOAL: find the hidden treasure map in your home directory and print its contents with cat. The output must mention "X marks".',
        'One new trick unlocks this: hidden files. The rest you know.',
      ],
      seed: {
        '.treasure_map': 'X marks /home/tako/.treasure — bring a shovel (or just cat)\n',
        '.treasure': 'You dug it up! The real treasure was the pipes you learned along the way.\n',
      },
      goal: {
        text: 'cat the treasure map — the output must contain "X marks".',
        check: { kind: 'outputMatches', pattern: 'X marks' },
        hints: {
          idea: 'Plain ls hides names starting with a dot. There is an ls option to include them.',
          tool: 'ls -a — then cat the interesting one.',
          example: 'ls -a  →  you will see .treasure_map and .treasure  →  cat .treasure_map',
          solution: 'ls -a  then:  cat .treasure_map',
        },
      },
    },
    {
      id: 'ch2.m4',
      chapterId: 'ch2',
      type: 'guided',
      title: 'Find Anything',
      emoji: '🔍',
      xp: 60,
      briefing: [
        'find is the bloodhound of Linux: it walks entire directory trees looking for whatever you describe. Combined with du and df, you can audit a whole machine.',
      ],
      seed: {
        notes: { 'idea.txt': 'a wind-powered fan for the boat\n', 'todo.txt': 'sleep\n' },
      },
      steps: [
        g({
          id: 's1',
          text: 'Find every .txt file under your home. Type:',
          cmd: 'find . -name "*.txt"',
          teach:
            'find walks a tree and prints everything matching. . means "start here", -name matches filenames. The quotes matter: they stop the shell from expanding * before find sees it.',
          expect: 'a list: ./scroll.txt, ./notes/idea.txt, ./notes/todo.txt … every .txt, at any depth',
          check: all(
            { kind: 'cmdRan', pattern: '^find\\s+\\.\\s+-name\\s+"\\*\\.txt"\\s*$' },
            { kind: 'outputMatches', pattern: 'notes/idea\\.txt|notes/todo\\.txt' },
          ),
        }),
        g({
          id: 's2',
          text: 'How big are the island logs? Type:',
          cmd: 'du -sh /var/log',
          teach:
            'du estimates disk usage (disk usage — get it?). -s gives one total, -h makes it human-readable (K, M, G). When a server disk fills up, du finds the guilty folder.',
          expect: 'something like 12K /var/log',
          check: { kind: 'cmdRan', pattern: '^du\\s+-sh\\s+/var/log\\s*$' },
        }),
        g({
          id: 's3',
          text: 'Check the whole disk. Type:',
          cmd: 'df -h',
          teach:
            'df shows the filesystems and how full they are. "disk full" is one of the most common real-world server failures — df -h is always the first diagnostic.',
          expect: 'a table: Filesystem, Size, Used, Avail, Use%, Mounted on',
          check: { kind: 'cmdRan', pattern: '^df\\s+-h?\\s*$' },
        }),
      ],
    },
    {
      id: 'ch2.m5',
      chapterId: 'ch2',
      type: 'scenario',
      title: 'The Cleanup',
      emoji: '🧹',
      xp: 90,
      story: [
        'Your senior penguin squints at your work folder: "Temp files everywhere. The audit is at dawn."',
        '"Delete every .tmp under ~/work — but NOT keep_me.tmp. That one is evidence."',
      ],
      briefing: [
        'YOUR GOAL: every .tmp file under ~/work must be gone, EXCEPT keep_me.tmp which must survive.',
        'Hint: you may delete them one by one, or use a wildcard. The choice is yours — both are correct.',
      ],
      seed: {
        work: {
          'tmp1.tmp': 'scratch scratch\n',
          'tmp2.tmp': 'more scratch\n',
          'keep_me.tmp': 'EVIDENCE: the seagull was framed\n',
          'report.txt': 'the report itself, pristine\n',
        },
      },
      goal: {
        text: 'tmp1.tmp and tmp2.tmp gone; keep_me.tmp still there.',
        check: all(
          { kind: 'fileMissing', path: '/home/tako/work/tmp1.tmp' },
          { kind: 'fileMissing', path: '/home/tako/work/tmp2.tmp' },
          { kind: 'fileExists', path: '/home/tako/work/keep_me.tmp' },
          { kind: 'fileExists', path: '/home/tako/work/report.txt' },
        ),
        hints: {
          idea: 'cd ~/work, then rm the two .tmp files by name — or think about which wildcard would spare keep_me.tmp.',
          tool: 'rm, and optionally a wildcard like rm tmp?.tmp',
          example: 'cd ~/work  then:  rm tmp1.tmp tmp2.tmp',
          solution: 'cd ~/work  then:  rm tmp1.tmp tmp2.tmp   (keep_me.tmp untouched)',
        },
      },
    },
  ],
}

export { CHAPTER_2 }
