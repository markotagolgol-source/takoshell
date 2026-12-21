// ---------------------------------------------------------------------------
// ch06.ts — Chapter 6: Process Hunt (4 missions) — processes & jobs
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_6: Chapter = {
  id: 'ch6',
  title: 'Process Hunt',
  emoji: '🎯',
  blurb: 'Find what is running, stop what should not be.',
  missions: [
    {
      id: 'ch6.m1',
      chapterId: 'ch6',
      type: 'guided',
      title: 'ps aux',
      emoji: '👁️',
      xp: 50,
      briefing: [
        'Everything running on a Linux machine is a process with a number (PID). ps lists them. "The server is slow!" always starts with ps.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'See everything running. Type:',
          cmd: 'ps aux',
          teach:
            'ps aux lists ALL processes from ALL users: PID (its number), %CPU (how much brain it uses), %MEM (memory), and the COMMAND. This one screen answers "what is this machine doing?".',
          expect: 'a table with systemd, sshd, fishd, nginx and your bash — each with a PID',
          note: 'Find the PID of nginx: 412. You will need PIDs constantly.',
          check: all(
            { kind: 'cmdRan', pattern: '^ps\\s+aux\\s*$' },
            { kind: 'outputMatches', pattern: 'fishd' },
          ),
        }),
        g({
          id: 's2',
          text: 'Filter the table for one program. Type:',
          cmd: 'ps aux | grep nginx',
          teach:
            'Chapter 3 pipes meet chapter 6: grep filters the ps table to just nginx lines. This exact pipeline is typed on real servers a million times a day to answer "is X running?".',
          expect: 'the nginx line: www-data 412 ... nginx: worker process',
          check: all(
            { kind: 'cmdRan', pattern: '^ps\\s+aux\\s*\\|\\s*grep\\s+nginx\\s*$' },
            { kind: 'outputMatches', pattern: 'nginx: worker process' },
          ),
        }),
      ],
    },
    {
      id: 'ch6.m2',
      chapterId: 'ch6',
      type: 'guided',
      title: 'top Watcher',
      emoji: '📊',
      xp: 40,
      briefing: [
        'ps is a snapshot; top is the live feed — processes sorted by CPU, refreshing as things change. When a machine melts down, top shows the culprit first.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Open the live process table. Type:',
          cmd: 'top',
          teach:
            'top fills the screen with processes, busiest CPU first. It updates as things happen. This island is peaceful — the penguin load average is low.',
          expect: 'a live table, fishd/nginx/systemd sorted by %CPU',
          note: 'Press q to quit — top owns the keyboard until you do.',
          check: { kind: 'cmdRan', pattern: '^top\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Quit top with the q key, then come back here.',
          cmd: 'q  (press inside top)',
          teach:
            'Full-screen programs (top, vim, nano) take over the terminal and need q or their own exit keys. If a program ever swallows your typing, q or Ctrl+C are your universal escape hatches.',
          expect: 'the regular prompt returns: tako@takoshell:~$',
          check: { kind: 'cmdRan', pattern: '^q\\s*$' },
        }),
      ],
    },
    {
      id: 'ch6.m3',
      chapterId: 'ch6',
      type: 'scenario',
      title: 'The Runaway',
      emoji: '🔥',
      xp: 110,
      story: [
        'ALERT: the island is burning up. Some process called "yes" is spewing infinite output into /dev/null and eating 99% of the CPU.',
        'Find it. Kill it. The island holds its breath.',
      ],
      briefing: [
        'YOUR GOAL: the runaway process (PID 666) must be killed.',
        'Recipe you already know: ps aux to find it, kill PID to end it.',
      ],
      procSeed: [{ pid: 666, user: 'tako', cmd: 'yes > /dev/null (runaway!)', cpu: 99.7, mem: 2 }],
      goal: {
        text: 'Process 666 must be dead.',
        check: { kind: 'procKilled', pid: 666 },
        hints: {
          idea: 'ps aux and look at the %CPU column — who is at 99.7?',
          tool: 'kill 666 (kill takes the PID as its argument)',
          example: 'kill 666   then confirm with ps aux that it is gone',
          solution: 'kill 666',
        },
      },
    },
    {
      id: 'ch6.m4',
      chapterId: 'ch6',
      type: 'guided',
      title: 'Jobs & Background',
      emoji: '🎭',
      xp: 60,
      briefing: [
        'Commands can run in the BACKGROUND while you keep working. The & symbol launches them there; jobs lists them; kill stops them. This is how long downloads and servers coexist with real work.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Start a slow timer in the background. Type:',
          cmd: 'sleep 30 &',
          teach:
            'sleep 30 just waits 30 seconds (great for testing). The & launches it in the background: you get your prompt back IMMEDIATELY, and the shell prints the job number [1] and PID.',
          expect: '[1] 1234   (some PID) — and your prompt comes back instantly',
          check: { kind: 'cmdRan', pattern: '^sleep\\s+30\\s*&\\s*$' },
        }),
        g({
          id: 's2',
          text: 'List your background jobs. Type:',
          cmd: 'jobs',
          teach:
            'jobs shows YOUR background jobs for this session with their job numbers. [1]+ Running means it is still going. Background jobs are per-session — a new terminal would not see this one. If it says Done instead, your 30 seconds ran out while you were reading — start a fresh timer (sleep 30 &) and run jobs again to catch it in the act.',
          expect: '[1]  Running    sleep 30   (says Done if your 30 seconds already ran out)',
          check: all(
            { kind: 'cmdRan', pattern: '^jobs\\s*$' },
            { kind: 'outputMatches', pattern: '^\\[\\d+\\]\\s+(Running|Done)\\s+sleep' },
          ),
        }),
        g({
          id: 's3',
          text: 'Stop the sleepy job. Type:',
          cmd: 'kill %1',
          teach:
            'kill %1 targets JOB number 1 (the percent means "by job number"); kill 1234 would target the same job by PID. Terminated jobs are gone — no goodbye, very Unix.',
          expect: 'run jobs again: it says Killed (or Done if the timer beat you to it) — the sleepy job is finished either way',
          note: 'Ctrl+C does the same thing to the FOREGROUND job you are watching.',
          check: { kind: 'cmdRan', pattern: '^kill\\s+%1\\s*$' },
        }),
      ],
    },
  ],
}

export { CHAPTER_6 }
