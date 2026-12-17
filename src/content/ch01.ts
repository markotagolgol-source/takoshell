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
        'This black window is the shell — the most powerful way to talk to a Linux machine. One command per line. Type it, press Enter, watch things happen.',
        'You cannot break anything here. The island resets anytime. Promise.',
        'First rule of the island: you learn by typing, not by reading. Off you go.',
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
          text: 'Introduce yourself. Type the command that asks the shell exactly this question: who am I?',
          check: { kind: 'cmdRan', pattern: '^whoami\\s*$' },
          hints: {
            idea: 'The command is literally the question — three words mashed into one lowercase word.',
            tool: 'who + am + i. No spaces, no capitals.',
            example: 'Type: whoami',
            solution: 'whoami',
          },
        },
        {
          id: 's2',
          text: 'Where on the island did you wash up? Ask the shell to print your working directory.',
          check: { kind: 'cmdRan', pattern: '^pwd\\s*$' },
          hints: {
            idea: "There's a command whose initials are exactly its job: Print Working Directory.",
            tool: 'Three letters. p, w, d.',
            example: 'Type: pwd',
            solution: 'pwd',
          },
        },
        {
          id: 's3',
          text: "See what's lying on the beach around you — list what's here.",
          check: { kind: 'cmdRan', pattern: '^ls( +-\\w+)*\\s*$' },
          hints: {
            idea: "You want to see what's here. The command means 'list'.",
            tool: "It's 'list' with the vowels removed. Two letters.",
            example: 'Type: ls',
            solution: 'ls',
          },
        },
        {
          id: 's4',
          text: "There's an old scroll on this beach (a file named scroll.txt). Read it.",
          check: {
            kind: 'allOf',
            checks: [
              { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +(.*/)?scroll\\.txt\\s*$' },
              { kind: 'outputMatches', pattern: 'Scroll of First Words' },
            ],
          },
          hints: {
            idea: "You don't open files here — one command prints their contents to the screen.",
            tool: 'The reading command sounds like a happy animal.',
            example: 'Type: cat scroll.txt',
            solution: 'cat scroll.txt',
          },
        },
        {
          id: 's5',
          text: 'Now YOU talk. Make the shell repeat something back — echo your own battle cry into the island.',
          check: { kind: 'cmdRan', pattern: '^echo\\s+.+' },
          hints: {
            idea: 'One command repeats whatever words you put after it. Its name is a sound waves make.',
            tool: 'The command is echo. Words after it get printed back.',
            example: 'For example: echo the penguin fears my typing speed',
            solution: 'echo the penguin fears my typing speed',
          },
        },
        {
          id: 's6',
          text: 'Every hero builds a dojo. Make a directory called dojo right here.',
          check: {
            kind: 'allOf',
            checks: [
              { kind: 'cmdRan', pattern: '^mkdir\\b' },
              { kind: 'fileExists', path: '/home/tux/dojo', fileKind: 'dir' },
            ],
          },
          hints: {
            idea: "Directories aren't found — they're made. The tool's name is literally its job.",
            tool: 'mk (make) + dir (directory). One space, then the name.',
            example: 'Type: mkdir dojo',
            solution: 'mkdir dojo',
          },
        },
        {
          id: 's7',
          text: 'Step inside your dojo (change into it), then confirm where you are.',
          check: { kind: 'cwdIs', path: '/home/tux/dojo' },
          hints: {
            idea: 'Two commands: one moves you, one confirms the move.',
            tool: 'cd changes directory. pwd never lies.',
            example: 'Type: cd dojo   then: pwd',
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
