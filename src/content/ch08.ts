// ---------------------------------------------------------------------------
// ch08.ts — Chapter 8: ScriptCraft (5 missions) — scripting + final boss
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_8: Chapter = {
  id: 'ch8',
  title: 'ScriptCraft',
  emoji: '📜',
  blurb: 'Teach the shell to do your chores. Final boss included.',
  missions: [
    {
      id: 'ch8.m1',
      chapterId: 'ch8',
      type: 'guided',
      title: 'Your First Script',
      emoji: '🐣',
      xp: 75,
      briefing: [
        'A script is just a FILE full of shell commands. Make it executable, run it, and the shell performs them in order. You have used every ingredient already — now they become automation.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Create the script file. Type:',
          cmd: 'nano hello.sh',
          teach:
            'The .sh ending is a convention meaning "shell script" — Linux does not require it, but humans do. You are creating a program. Feel the power.',
          expect: 'nano opens an empty hello.sh',
          check: { kind: 'cmdRan', pattern: '^nano\\s+hello\\.sh\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Type this line inside nano, then Ctrl+O, Enter, Ctrl+X to save & exit:',
          cmd: 'echo Hello from TakoShell',
          teach:
            'One line, one command — scripts start small. echo prints; when this file runs, that echo fires. Every giant deployment script started exactly like this.',
          expect: 'back at the prompt',
          check: all(
            { kind: 'fileExists', path: '/home/tako/hello.sh' },
            { kind: 'fileContains', path: '/home/tako/hello.sh', pattern: 'echo Hello from TakoShell' },
          ),
        }),
        g({
          id: 's3',
          text: 'Make it executable. Type:',
          cmd: 'chmod +x hello.sh',
          teach:
            'Chapter 5 pays off: without the +x bit, Linux refuses to run scripts. chmod +x is the handshake that turns a text file into a program.',
          expect: '(silence)',
          check: all(
            { kind: 'cmdRan', pattern: '^chmod\\s+\\+x\\s+hello\\.sh\\s*$' },
            { kind: 'fileModeIs', path: '/home/tako/hello.sh', mode: '755' },
          ),
        }),
        g({
          id: 's4',
          text: 'RUN YOUR PROGRAM. Type:',
          cmd: './hello.sh',
          teach:
            './ means "right here, this file". The shell reads hello.sh, executes every line, and vanishes. You just automated something. Everything else in this chapter builds on this beat: write, chmod, run.',
          expect: 'Hello from TakoShell',
          check: all(
            { kind: 'cmdRan', pattern: '^\\./hello\\.sh\\s*$' },
            { kind: 'outputMatches', pattern: 'Hello from TakoShell' },
          ),
        }),
      ],
    },
    {
      id: 'ch8.m2',
      chapterId: 'ch8',
      type: 'guided',
      title: 'Variables & Arguments',
      emoji: '🧩',
      xp: 75,
      briefing: [
        'Scripts get interesting when they take INPUT. $1 is the first argument you pass; variables ($NAME) remember things. Together: scripts that respond to you.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Create greet.sh with these EXACT two lines inside nano, save, exit:',
          cmd: 'NAME=${1:-friend}   /   echo "hello, $NAME"',
          teach:
            'Line 1: NAME = the first argument ($1), or "friend" if none was given (that is what :- means). Line 2: echo prints it. $NAME is a variable — a labeled box holding text.',
          expect: 'nano with the two lines; save with Ctrl+O Enter, exit Ctrl+X',
          note: 'Type exactly:  NAME=${1:-friend}  on line 1 and  echo "hello, $NAME"  on line 2.',
          check: { kind: 'cmdRan', pattern: '^nano\\s+greet\\.sh\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Save the file if you have not (Ctrl+O, Enter), then run it WITHOUT arguments:',
          cmd: 'bash greet.sh',
          teach:
            'Running with bash FILE also executes scripts (no +x needed that way — handy). No argument came in, so $1 was empty, and the :- default kicked in: friend.',
          expect: 'hello, friend',
          check: all(
            { kind: 'cmdRan', pattern: '^bash\\s+greet\\.sh\\s*$' },
            { kind: 'outputMatches', pattern: 'hello, friend' },
          ),
        }),
        g({
          id: 's3',
          text: 'Now pass an argument:',
          cmd: 'bash greet.sh Tako',
          teach:
            'Tako landed in $1, so the script greeted YOU. Arguments are how real tools take input: cp a b, kill 666 — every command you have learned takes arguments the same way.',
          expect: 'hello, Tako',
          check: all(
            { kind: 'cmdRan', pattern: '^bash\\s+greet\\.sh\\s+Tako\\s*$' },
            { kind: 'outputMatches', pattern: 'hello, Tako' },
          ),
        }),
      ],
    },
    {
      id: 'ch8.m3',
      chapterId: 'ch8',
      type: 'guided',
      title: 'Loops & Logic',
      emoji: '🔁',
      xp: 80,
      briefing: [
        'Scripts repeat and decide. for loops run a block per item; if runs a block only when a test passes. These two ideas are 90% of scripting.',
      ],
      seed: { dojo: {} },
      steps: [
        g({
          id: 's1',
          text: 'Create count.sh with these EXACT four lines, save, exit:',
          cmd: 'for fruit in apple pear mango   /   do   /   echo "fruit: $fruit"   /   done',
          teach:
            'for ITEM in LIST … do … done repeats the block once per item, with $fruit holding the current one. do and done bracket the repeated block — indentation is just for humans.',
          expect: 'nano with the four lines; save & exit',
          note: 'Type it as four lines:  for fruit in apple pear mango  /  do  /  echo "fruit: $fruit"  /  done',
          check: { kind: 'cmdRan', pattern: '^nano\\s+count\\.sh\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Save the file if you have not (Ctrl+O, Enter), then run the loop:',
          cmd: 'bash count.sh',
          teach:
            'Three lines out — the loop ran your echo once per fruit. If the list were every file (for f in *), this becomes a batch tool. Same shape, bigger lists.',
          expect: 'fruit: apple / fruit: pear / fruit: mango — three lines',
          check: all(
            { kind: 'cmdRan', pattern: '^bash\\s+count\\.sh\\s*$' },
            { kind: 'fileContains', path: '/home/tako/count.sh', pattern: 'for fruit in' },
            { kind: 'fileContains', path: '/home/tako/count.sh', pattern: 'echo "fruit: \\$fruit"' },
            { kind: 'outputMatches', pattern: 'fruit: mango' },
          ),
        }),
        g({
          id: 's3',
          text: 'Add a decision to the end of count.sh — open it again and ADD this line, then save:',
          cmd: '[ -d ~/dojo ] && echo "the dojo still stands"',
          teach:
            'This is an if in disguise: [ -d ~/dojo ] tests "is ~/dojo a directory?" and && runs the echo ONLY if the test passed. Mission 1\'s dojo should still be there… unless you reset it.',
          expect: 'back at the prompt after saving',
          check: all(
            { kind: 'fileContains', path: '/home/tako/count.sh', pattern: '-d ~?/dojo' },
          ),
        }),
        g({
          id: 's4',
          text: 'Run it again and watch the decision fire:',
          cmd: 'bash count.sh',
          teach:
            'Three fruit lines AND the dojo line — your script now repeats AND decides. Loops + tests + variables: you can automate almost anything with just these.',
          expect: 'the three fruit lines, plus: the dojo still stands',
          check: all(
            { kind: 'cmdRan', pattern: '^bash\\s+count\\.sh\\s*$' },
            { kind: 'outputMatches', pattern: 'the dojo still stands' },
          ),
        }),
      ],
    },
    {
      id: 'ch8.m4',
      chapterId: 'ch8',
      type: 'scenario',
      title: 'The Disk Saver',
      emoji: '💾',
      xp: 130,
      story: [
        'DISK ALERT: df shows the island nearly full. The culprit: /var/log/disk_hog.log — a runaway log, hundreds of megabytes of the same panic.',
        'Write a cleanup script that deletes the hog and writes "cleaned" to ~/cleanup_status.txt — then RUN it. On-call engineers do exactly this at 3 a.m.',
      ],
      briefing: [
        'YOUR GOAL: the hog file must be GONE, and ~/cleanup_status.txt must contain "cleaned".',
        'Check df -h first if you want to see the fire. Then: write the script, chmod +x, run it.',
      ],
      // the story quotes numbers — so the sim must show them: a 1G island disk
      // at 94% (512M system + the 448M hog), and the hog really is hundreds of M
      disk: { totalMb: 1024, baselineMb: 512 },
      absoluteSeed: { '/var/log/disk_hog.log': { content: 'panic panic panic\n', size: 448 * 1024 * 1024 } },

      goal: {
        text: '/var/log/disk_hog.log deleted and ~/cleanup_status.txt contains cleaned.',
        check: all(
          { kind: 'fileMissing', path: '/var/log/disk_hog.log' },
          { kind: 'fileContains', path: '/home/tako/cleanup_status.txt', pattern: 'cleaned' },
        ),
        hints: {
          idea: 'The script needs two lines: sudo rm /var/log/disk_hog.log and echo cleaned > ~/cleanup_status.txt. The > writes echo\'s words INTO the file.',
          tool: 'nano cleanup.sh → sudo rm /var/log/disk_hog.log → echo cleaned > /home/tako/cleanup_status.txt',
          example: 'nano cleanup.sh, type those two lines, Ctrl+O Enter Ctrl+X, chmod +x cleanup.sh, ./cleanup.sh',
          solution: 'nano cleanup.sh (2 lines: sudo rm /var/log/disk_hog.log   then   echo cleaned > /home/tako/cleanup_status.txt), chmod +x cleanup.sh, ./cleanup.sh',
        },
      },
    },
    {
      id: 'ch8.m5',
      chapterId: 'ch8',
      type: 'scenario',
      title: 'FINAL BOSS: Save the Island',
      emoji: '🏰',
      xp: 150,
      story: [
        'Midnight. The lighthouse is dark. Three failures at once:',
        '1. Its config /etc/lighthouse.conf says enabled=no (it needs to say enabled=yes).',
        '2. A zombie process (PID 777, "lighthouse-loop") is jamming the ignition.',
        '3. Nobody has restarted the ignition script since the last penguin quit.',
      ],
      briefing: [
        'YOUR GOAL: config fixed (enabled=yes), zombie 777 killed, and ~/start_lighthouse.sh run successfully (it prints LIGHTHOUSE ON when the island is ready).',
        'Everything you learned — sudo, sed, kill, nano, chmod, ./ — now fires in sequence. The island believes in you.',
      ],
      seed: {
        '.lighthouse_hint.txt': 'sudo sed -i "s/enabled=no/enabled=yes/" /etc/lighthouse.conf\nkill 777\nthen run your start script\n',
      },
      absoluteSeed: { '/etc/lighthouse.conf': 'enabled=no\n' },
      procSeed: [{ pid: 777, user: 'root', cmd: 'lighthouse-loop (zombie)', cpu: 42.0, mem: 30 }],
      goal: {
        text: 'Config says enabled=yes · process 777 killed · start_lighthouse.sh ran and printed LIGHTHOUSE ON.',
        check: all(
          { kind: 'fileContains', path: '/etc/lighthouse.conf', pattern: 'enabled=yes' },
          { kind: 'procKilled', pid: 777 },
          { kind: 'cmdRan', pattern: '^(\\./|bash\\s+|sh\\s+)start_lighthouse\\.sh\\s*$' },
          { kind: 'outputMatches', pattern: 'LIGHTHOUSE ON' },
        ),
        hints: {
          idea: 'Three separate problems, three separate fixes. Look at the hint file: cat .lighthouse_hint.txt',
          tool: 'sudo sed -i for the config · kill 777 · then write & run the start script',
          example: 'sudo sed -i "s/enabled=no/enabled=yes/" /etc/lighthouse.conf   then:   kill 777',
          solution:
            '1) sudo sed -i "s/enabled=no/enabled=yes/" /etc/lighthouse.conf   2) sudo kill 777   3) nano start_lighthouse.sh with:  echo LIGHTHOUSE ON   4) chmod +x start_lighthouse.sh   5) ./start_lighthouse.sh',
        },
      },
    },
  ],
}

export { CHAPTER_8 }
