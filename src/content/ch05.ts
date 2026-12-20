// ---------------------------------------------------------------------------
// ch05.ts — Chapter 5: Who Goes There (4 missions) — users & permissions
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_5: Chapter = {
  id: 'ch5',
  title: 'Who Goes There',
  emoji: '🛡️',
  blurb: 'Users, groups, permissions — the bouncer of the Linux club.',
  missions: [
    {
      id: 'ch5.m1',
      chapterId: 'ch5',
      type: 'guided',
      title: 'Decoding ls -l',
      emoji: '🔤',
      xp: 60,
      briefing: [
        'Every file carries a tiny sign: WHO owns it and WHO may read, write, or run it. ls -l reveals the signs. Today you learn to read them — a skill you will use forever.',
      ],
      seed: {
        'notes.txt': 'milk, bread, learn ls -l\n',
        'hello.sh': 'echo hello\n',
      },
      steps: [
        g({
          id: 's1',
          text: 'Print your identity card. Type:',
          cmd: 'id',
          teach:
            'id shows your numeric identity: uid (user id), gid (group id), and every group you belong to. Notice sudo in the list — that membership is what lets you use sudo at all.',
          expect: 'uid=1000(tako) gid=1000(tako) groups=1000(tako),27(sudo)',
          check: { kind: 'cmdRan', pattern: '^id\\s*$' },
        }),
        g({
          id: 's2',
          text: 'List your group names only. Type:',
          cmd: 'groups',
          teach:
            'Groups are teams: membership decides what you may touch. tako is in the sudo team (administrators) — on a bad day, being in the WRONG team is why a file "randomly" refuses to open.',
          expect: 'tako sudo',
          check: { kind: 'cmdRan', pattern: '^groups\\s*$' },
        }),
        g({
          id: 's3',
          text: 'See the signs on your files. Type:',
          cmd: 'ls -l ~',
          teach:
            'The first column is the permission sign, e.g. -rw-r--r-- : position 1 is the type (- file, d directory), then three trios: owner (rw-), group (r--), everyone else (r--). Read = r, write = w, execute/run = x.',
          expect: 'a line like: -rw-r--r-- 1 tako tako 220 <date> scroll.txt',
          note: 'So scroll.txt: you may read+write; your group may read; everyone else may read. Nobody may execute it.',
          check: all(
            { kind: 'cmdRan', pattern: '^ls\\s+-l\\s+.*$' },
            { kind: 'outputMatches', pattern: '^-rw-r--r--' },
          ),
        }),
        g({
          id: 's4',
          text: 'Look at a locked room you cannot enter. Type:',
          cmd: 'ls -l /',
          teach:
            'Find the "root" line in the output: drwx------ — that trio says ONLY the owner (root) may enter. When you later get "Permission denied", there is a sign like this somewhere explaining why. Linux always tells you; now you can read it.',
          expect: 'a line with drwx------ root root for the root directory entry',
          check: { kind: 'cmdRan', pattern: '^ls\\s+-l\\s+/\\s*$' },
        }),
      ],
    },
    {
      id: 'ch5.m2',
      chapterId: 'ch5',
      type: 'guided',
      title: 'chmod Practice',
      emoji: '🔏',
      xp: 65,
      briefing: [
        'chmod CHANGES the signs. Two dialects: numbers (r=4, w=2, x=1 — add per trio: 7=rwx, 6=rw-, 5=r-x) and symbols (u+x = give the user execute).',
        'Today: lock a secret down to 600, then make a script runnable with +x.',
      ],
      seed: { 'secret.txt': 'the biscuit stash is behind the third palm\n', 'greet.sh': 'echo hi from greet.sh\n' },
      steps: [
        g({
          id: 's1',
          text: 'Lock your secret to yourself only. Type:',
          cmd: 'chmod 600 secret.txt',
          teach:
            '600 = rw- --- --- : you read+write, group nothing, others nothing. This is THE mode for private keys on real servers (like ~/.ssh/id_rsa). Verify with ls -l secret.txt and read the sign.',
          expect: '(silence — ls -l secret.txt now shows -rw-------)',
          check: all(
            { kind: 'cmdRan', pattern: '^chmod\\s+600\\s+secret\\.txt\\s*$' },
            { kind: 'fileModeIs', path: '/home/tako/secret.txt', mode: '600' },
          ),
        }),
        g({
          id: 's2',
          text: 'Try running the script as-is. Type:',
          cmd: './greet.sh',
          teach:
            'Permission denied! The file has no x bit — Linux refuses to RUN a file that is not marked executable. This is not a bug; it is the bouncer doing his job.',
          expect: 'bash: ./greet.sh: Permission denied',
          note: 'To run a script in the current folder you write ./ before its name.',
          check: all(
            { kind: 'cmdRan', pattern: '^\\./greet\\.sh\\s*$' },
            { kind: 'exitCodeIs', code: 126 },
          ),
        }),
        g({
          id: 's3',
          text: 'Grant execute. Type:',
          cmd: 'chmod +x greet.sh',
          teach:
            'Symbolic mode: +x ADDS execute for user, group and others (u+x would add it for you only). Scripts must be executable before Linux will run them — chmod +x is burned into every admin\'s muscle memory.',
          expect: '(silence — ls -l greet.sh now shows -rwxr-xr-x)',
          check: all(
            { kind: 'cmdRan', pattern: '^chmod\\s+\\+x\\s+greet\\.sh\\s*$' },
            { kind: 'fileModeIs', path: '/home/tako/greet.sh', mode: '755' },
          ),
        }),
        g({
          id: 's4',
          text: 'Now run it for real. Type:',
          cmd: './greet.sh',
          teach:
            'It runs! create file → chmod +x → run: that three-beat rhythm is how every script in history got started. Remember it for chapter 8.',
          expect: 'hi from greet.sh',
          check: all(
            { kind: 'cmdRan', pattern: '^\\./greet\\.sh\\s*$' },
            { kind: 'outputMatches', pattern: 'hi from greet\\.sh' },
          ),
        }),
      ],
    },
    {
      id: 'ch5.m3',
      chapterId: 'ch5',
      type: 'scenario',
      title: 'The Read-Only Website',
      emoji: '🚧',
      xp: 110,
      story: [
        'The island website is down. The intern says: "I edited /var/www/site/index.html but it refused to save!"',
        'Of course it did — that file belongs to www-data, the web server user. tako cannot write there.',
      ],
      briefing: [
        'YOUR GOAL: the file /var/www/site/index.html must be owned by tako AND contain the line OPEN (in caps) — the signal that the site is back.',
        'Two moves: take ownership with sudo chown, then edit with nano (any edit works — add the word OPEN).',
      ],
      goal: {
        text: '/var/www/site/index.html owned by tako and containing OPEN.',
        check: all(
          { kind: 'fileOwnerIs', path: '/var/www/site/index.html', owner: 'tako' },
          { kind: 'fileContains', path: '/var/www/site/index.html', pattern: 'OPEN' },
        ),
        hints: {
          idea: 'First look with ls -l /var/www/site — read the owner column. Then think: who is allowed to change OWNERSHIP? The superuser.',
          tool: 'sudo chown tako /var/www/site/index.html   then edit with nano',
          example: 'sudo chown tako /var/www/site/index.html  →  nano /var/www/site/index.html  →  add OPEN, save',
          solution: 'sudo chown tako /var/www/site/index.html  then  nano /var/www/site/index.html (add OPEN, Ctrl+O Enter, Ctrl+X)',
        },
      },
    },
    {
      id: 'ch5.m4',
      chapterId: 'ch5',
      type: 'guided',
      title: 'sudo, Politely',
      emoji: '👑',
      xp: 60,
      briefing: [
        'sudo borrows the superuser\'s power for ONE command. Great power, great responsibility, and a lecture on first use.',
        'Today: first fail WITHOUT sudo (on purpose), then succeed with it. Feel the difference.',
      ],
      absoluteSeed: {
        '/root/secret_note.txt':
          'Reminder for root only:\nthe penguin banquet is on Friday. Bring fish. Do NOT tell tako.\n',
      },
      steps: [
        g({
          id: 's1',
          text: 'Try to read the root user\'s private note. Type:',
          cmd: 'cat /root/secret_note.txt',
          teach:
            'Permission denied — and now you can read WHY: /root is drwx------ (root-only). Your cat never even reached the file; the bouncer stopped you at the door. Failing on purpose is how you learn the error by heart.',
          expect: 'cat: /root/secret_note.txt: Permission denied',
          check: all(
            { kind: 'cmdRan', pattern: '^cat\\s+/root/secret_note\\.txt\\s*$' },
            { kind: 'outputMatches', pattern: 'Permission denied' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now with borrowed powers. Type:',
          cmd: 'sudo cat /root/secret_note.txt',
          teach:
            'sudo runs the command AS ROOT, who may read anything. First sudo use shows the famous lecture: respect privacy, think before you type. This is exactly how admins read protected files on real systems.',
          expect: 'the secret note about the penguin banquet',
          note: 'sudo asks nothing because this island\'s tako is already in the sudo group (see id).',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+cat\\s+/root/secret_note\\.txt\\s*$' },
            { kind: 'outputMatches', pattern: 'penguin banquet' },
          ),
        }),
      ],
    },
  ],
}

export { CHAPTER_5 }
