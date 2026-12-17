// ---------------------------------------------------------------------------
// ch01.ts — Chapter 1: First Contact. Vertical slice ships Mission 1.
// ---------------------------------------------------------------------------

import { Chapter } from './types'

const MISSION_1_SEED = {
  'scroll.txt': `~ The Scroll of First Words ~

You found me. Good. The penguin trusts you already.

Three truths of the shell:
  1. The shell listens to one line at a time.
  2. echo shouts your words back at you. Try it. Loudly.
  3. A directory is a folder. On this island we say directory.

The dojo you build today builds you.

                                  — Elder Tux, Fourth of His Name
`,
  'message_in_bottle.txt': `If you can read this, the tide brought you here on purpose.

Tab completes what you started typing. Ctrl+C cancels a line.
The elders hide small truths in files that start with a dot.

                        — a friend
`,
  '.hidden_treasure': `You found the hidden file! Not everything shows itself to plain ls.
Mastery tip: real servers keep their secrets in dotfiles too.
`,
}

const CHAPTER_1: Chapter = {
  id: 'ch1',
  title: 'First Contact',
  emoji: '🌊',
  blurb: 'Meet the shell — the fastest way humans talk to Linux machines.',
  missions: [
    {
      id: 'ch1.m1',
      chapterId: 'ch1',
      type: 'guided',
      title: 'Hello, Shell',
      emoji: '🐧',
      xp: 60,
      story: [
        'You wash ashore on Shell Island. A penguin in a tiny martial-arts gi hands you a black window with a blinking cursor.',
        '"Talk," he says.',
      ],
      briefing: [
        'This black window is the shell — the most powerful way to talk to a Linux machine. Every step SHOWS you the command and what it does. You type it, press Enter, and watch it work.',
        'You cannot break anything here. The island resets anytime. Promise.',
        'Type what you see. Curiosity is free: wrong commands are safe, and `help` never judges.',
      ],
      motd: [
        '  Mission 1 · Hello, Shell',
        '  A penguin in a tiny gi hands you this black window.',
        '  Talk, he says. (One command per line. Enter to send.)',
      ],
      seed: MISSION_1_SEED,
      steps: [
        {
          id: 's1',
          text: 'Meet yourself. Type this, press Enter:',
          command: 'whoami',
          teach:
            'whoami prints the username you are logged in as. On real servers you use it constantly — half of all "why can\'t I do X?" moments happen because you are not the user you think you are.',
          note: 'It is one word, all lowercase — commands always are.',
          check: { kind: 'cmdRan', pattern: '^whoami\\s*$' },
          hints: {
            idea: 'Type the command shown above, exactly as written.',
            tool: 'The command is whoami — no spaces, no capitals.',
            example: 'Type: whoami   then press Enter',
            solution: 'whoami',
          },
        },
        {
          id: 's2',
          text: 'Now ask WHERE you are. Type:',
          command: 'pwd',
          teach:
            'pwd prints your working directory — the folder you are currently "standing in". It is the first thing you ask on any unfamiliar machine, because every command you run happens HERE.',
          note: 'pwd = print working directory. Expect /home/tux — that is your home folder.',
          check: { kind: 'cmdRan', pattern: '^pwd\\s*$' },
          hints: {
            idea: 'Type the command shown above.',
            tool: 'The command is pwd — three letters.',
            example: 'Type: pwd   then press Enter',
            solution: 'pwd',
          },
        },
        {
          id: 's3',
          text: "See what's lying on the beach. Type:",
          command: 'ls',
          teach:
            'ls lists the contents of the current directory — files and folders around you. You will type ls thousands of times in your life. It is the look-around command.',
          note: 'Try ls -a later (in free play): it reveals hidden files whose names start with a dot.',
          check: { kind: 'cmdRan', pattern: '^ls( +-\\w+)*\\s*$' },
          hints: {
            idea: 'Type the command shown above.',
            tool: 'The command is ls — two letters, lowercase.',
            example: 'Type: ls   then press Enter',
            solution: 'ls',
          },
        },
        {
          id: 's4',
          text: 'An old scroll lies on this beach. Read it. Type:',
          command: 'cat scroll.txt',
          teach:
            'cat prints a file\'s contents straight into the terminal — the fastest way to read a small file. (The name is short for "catenate", meaning to chain things together. The animal is a bonus.)',
          note: 'Give cat the filename after a space: cat scroll.txt',
          check: {
            kind: 'allOf',
            checks: [
              { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +(.*/)?scroll\\.txt\\s*$' },
              { kind: 'outputMatches', pattern: 'Scroll of First Words' },
            ],
          },
          hints: {
            idea: 'Type the command shown above.',
            tool: 'cat + a space + the filename.',
            example: 'Type: cat scroll.txt   then press Enter',
            solution: 'cat scroll.txt',
          },
        },
        {
          id: 's5',
          text: 'Your turn to talk. Make the shell repeat your own words. Type:',
          command: 'echo your battle cry here',
          teach:
            'echo prints whatever words follow it back to the screen. It looks trivial now, but echo is how scripts talk, how files get written, and how you test things. Swap in YOUR words if you like.',
          note: 'Keep the words after echo — that part is yours to choose.',
          check: { kind: 'cmdRan', pattern: '^echo\\s+.+' },
          hints: {
            idea: 'Type echo, a space, then any words you like.',
            tool: 'echo prints everything after it.',
            example: 'For example: echo the penguin fears my typing speed',
            solution: 'echo the penguin fears my typing speed',
          },
        },
        {
          id: 's6',
          text: 'Every hero builds a dojo. Create the folder. Type:',
          command: 'mkdir dojo',
          teach:
            'mkdir makes a directory — a folder. (mk = make, dir = directory.) You just added a piece to the filesystem yourself. ls will now show it.',
          note: 'Want to see it worked? Type ls afterwards — the dojo is there.',
          check: {
            kind: 'allOf',
            checks: [
              { kind: 'cmdRan', pattern: '^mkdir\\b' },
              { kind: 'fileExists', path: '/home/tux/dojo', fileKind: 'dir' },
            ],
          },
          hints: {
            idea: 'Type the command shown above.',
            tool: 'mkdir + a space + the folder name.',
            example: 'Type: mkdir dojo   then press Enter',
            solution: 'mkdir dojo',
          },
        },
        {
          id: 's7',
          text: 'Step inside your dojo. Type:',
          command: 'cd dojo',
          teach:
            'cd changes directory — it moves YOU. Type cd dojo and the prompt changes from ~ to ~/dojo. Run pwd afterwards to prove the move (cd alone or cd ~ always takes you home).',
          note: 'Two dots mean "up one level": cd .. — you will use that constantly.',
          check: { kind: 'cwdIs', path: '/home/tux/dojo' },
          hints: {
            idea: 'Type the command shown above.',
            tool: 'cd + a space + the folder name.',
            example: 'Type: cd dojo   then: pwd to confirm',
            solution: 'cd dojo',
          },
        },
      ],
    },
  ],
  planned: [
    'Tab Slalom — history, Tab, and the Ctrl-keys that make you fast',
    'The Manual — learn to fish with man and which',
    'Lost & Found — a cd maze across the island (puzzle)',
    'The Sandbox — free-play terminal with experiment quests',
  ],
}

export { CHAPTER_1 }
