// ---------------------------------------------------------------------------
// ch01.ts — Chapter 1: First Contact (5 missions)
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const SCROLL_TEXT = `~ The Scroll of First Words ~

You found me. Good. The penguin trusts you already.

Three truths of the shell:
  1. The shell listens to one line at a time.
  2. echo shouts your words back at you. Try it. Loudly.
  3. A directory is a folder. On this island we say directory.

The dojo you build today builds you.

                                  — Elder Tux, Fourth of His Name
`

const MISSION_1_SEED = {
  'scroll.txt': SCROLL_TEXT,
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
        'This black window is the shell — the most powerful way to talk to a Linux machine. Every step shows you the command and what it does. You type it, press Enter, and watch it work.',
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
        g({
          id: 's1',
          text: 'Meet yourself. Type this, press Enter:',
          cmd: 'whoami',
          teach:
            'whoami prints the username you are logged in as. On real servers you run it constantly — half of all "why can\'t I do X?" moments happen because you are not the user you think you are.',
          expect: 'tako',
          note: 'One word, all lowercase — commands always are.',
          check: { kind: 'cmdRan', pattern: '^whoami\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Now ask WHERE you are. Type:',
          cmd: 'pwd',
          teach:
            'pwd prints your working directory — the folder you are currently "standing in". It is the first thing you run on any unfamiliar machine, because every command you type happens HERE.',
          expect: '/home/tako',
          note: 'pwd = print working directory. /home/tako is your home folder.',
          check: { kind: 'cmdRan', pattern: '^pwd\\s*$' },
        }),
        g({
          id: 's3',
          text: "See what's lying on the beach. Type:",
          cmd: 'ls',
          teach:
            'ls lists the contents of the current directory — the files and folders around you. You will type ls thousands of times in your life. It is the look-around command.',
          expect: 'Documents  Downloads  Music  Pictures  message_in_bottle.txt  scroll.txt',
          note: 'Later, ls -a reveals hidden files whose names start with a dot.',
          check: { kind: 'cmdRan', pattern: '^ls( +-\\w+)*\\s*$' },
        }),
        g({
          id: 's4',
          text: 'An old scroll lies on this beach. Read it. Type:',
          cmd: 'cat scroll.txt',
          teach:
            'cat prints a file\'s contents straight into the terminal — the fastest way to read a small file. (The name is short for "catenate", to chain. The animal is a bonus.)',
          expect: 'the full text of the scroll, starting with "~ The Scroll of First Words ~"',
          note: 'cat takes the filename after a space: cat scroll.txt',
          check: all(
            { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +(.*/)?scroll\\.txt\\s*$' },
            { kind: 'outputMatches', pattern: 'Scroll of First Words' },
          ),
        }),
        g({
          id: 's5',
          text: 'Your turn to talk. Make the shell repeat YOUR words. Type (or swap in your own):',
          cmd: 'echo your battle cry here',
          teach:
            'echo prints whatever words follow it back to the screen. It looks trivial, but echo is how scripts talk, how files get written, and how you test things.',
          expect: 'your battle cry here',
          note: 'Keep the word echo, then change the words after it — that part is yours.',
          check: { kind: 'cmdRan', pattern: '^echo\\s+.+' },
        }),
        g({
          id: 's6',
          text: 'Every hero builds a dojo. Create the folder. Type:',
          cmd: 'mkdir dojo',
          teach:
            'mkdir makes a directory — a folder. (mk = make, dir = directory.) You just added a piece to the filesystem yourself. Run ls and you will see it standing there.',
          expect: '(no output — silence means success in Linux; confirm with ls)',
          check: all(
            { kind: 'cmdRan', pattern: '^mkdir\\b' },
            { kind: 'fileExists', path: '/home/tako/dojo', fileKind: 'dir' },
          ),
        }),
        g({
          id: 's7',
          text: 'Step inside your dojo. Type:',
          cmd: 'cd dojo',
          teach:
            'cd changes directory — it moves YOU. The prompt changes from ~ to ~/dojo so you always know where you stand. (cd alone or cd ~ always takes you home; cd .. goes up one level.)',
          expect: 'the prompt changes to tako@takoshell:~/dojo$ — run pwd to prove it',
          check: { kind: 'cwdIs', path: '/home/tako/dojo' },
        }),
      ],
    },
    {
      id: 'ch1.m2',
      chapterId: 'ch1',
      type: 'guided',
      title: 'Tab Slalom',
      emoji: '⌨️',
      xp: 45,
      briefing: [
        'Fast hands are made of shortcuts. This mission teaches the four keys that make shell users fast: Tab, ↑, Ctrl+C, and Ctrl+L.',
        'You cannot break anything here. Ready? Type.',
      ],
      steps: [
        g({
          id: 's1',
          text: "Don't type the whole word. Type the first three letters, then press Tab — the shell finishes it for you. Then Enter:",
          cmd: 'whoami  (type: who, then Tab, then Enter)',
          teach:
            'Tab completion is the single biggest speed trick in Linux. Type the start of a command or filename, press Tab, and the shell completes it. Press Tab twice to see all options.',
          expect: 'tako',
          note: 'If Tab does nothing, you typed a prefix it cannot uniquely complete — press Tab twice for suggestions.',
          check: { kind: 'cmdRan', pattern: '^whoami\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Get the list of every command you can use. Type:',
          cmd: 'help',
          teach:
            'help prints the commands this island knows. On real Linux machines you would use help for shell built-ins and man for everything else.',
          expect: 'a grouped cheat-sheet of commands — scroll the terminal to read it all',
          check: { kind: 'cmdRan', pattern: '^help\\s*$' },
        }),
        g({
          id: 's3',
          text: 'Now break something ON PURPOSE. Type this nonsense and press Enter:',
          cmd: 'banana',
          teach:
            'Errors in Linux are not scary — they are information. "command not found" simply means: there is no program with that name. Note the gentle hint the island adds.',
          expect: "bash: banana: command not found (did you mean 'banana peel'? just kidding — read the hint)",
          note: 'You cannot damage the island by trying things. Reset sandbox exists.',
          check: { kind: 'cmdRan', pattern: '^banana\\s*$' },
        }),
        g({
          id: 's4',
          text: 'See the record of every command you have typed so far. Type:',
          cmd: 'history',
          teach:
            'history lists your past commands with numbers. Pro tip: the ↑ arrow key walks back through this list — press Enter to re-run one. Real humans almost never retype long commands.',
          expect: 'a numbered list — banana is in there, no judgment',
          check: { kind: 'cmdRan', pattern: '^history\\s*$' },
        }),
        g({
          id: 's5',
          text: 'Wipe the screen clean. Type:',
          cmd: 'clear',
          teach:
            'clear empties the screen (history is kept — only the display resets). The keyboard shortcut Ctrl+L does the same thing and is faster.',
          expect: 'a fresh, empty terminal with just the prompt',
          note: 'Ctrl+L = clear, Ctrl+C = cancel the line you are typing. Two lifesavers.',
          check: { kind: 'cmdRan', pattern: '^clear\\s*$' },
        }),
      ],
    },
    {
      id: 'ch1.m3',
      chapterId: 'ch1',
      type: 'guided',
      title: 'The Manual',
      emoji: '📜',
      xp: 45,
      briefing: [
        'Real Linux users are not memorized robots — they know how to LOOK THINGS UP. The manual (man) is always on the machine, works offline, and never runs out of battery.',
        'Learn to fish once, eat forever.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Open the manual page for ls. Type:',
          cmd: 'man ls',
          teach:
            'man COMMAND shows the official documentation. Real man pages are longer than these — same idea. The island\'s pages are shortened to what a beginner needs.',
          expect: 'a page with NAME / SYNOPSIS / DESCRIPTION / OPTIONS / EXAMPLES',
          note: 'Scroll with j and k (or arrows). Quit with q. Press q now to come back.',
          check: { kind: 'cmdRan', pattern: '^man\\s+ls\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Read up on the command you used to make the dojo. Type:',
          cmd: 'man mkdir',
          teach:
            'Every well-behaved Linux command has a man page. When a colleague asks "how does X work?", the senior answer is usually "man X".',
          expect: 'the mkdir manual — look for the -p option description',
          note: 'The EXAMPLES section is usually the fastest way to learn a command.',
          check: { kind: 'cmdRan', pattern: '^man\\s+mkdir\\s*$' },
        }),
        g({
          id: 's3',
          text: 'Find out WHERE a command lives on disk. Type:',
          cmd: 'which cat',
          teach:
            'which prints the full path of the program that would run. Commands are just files — usually in /usr/bin. Curious learners can try: ls /usr/bin',
          expect: '/usr/bin/cat',
          check: { kind: 'cmdRan', pattern: '^which\\s+cat\\s*$' },
        }),
      ],
    },
    {
      id: 'ch1.m4',
      chapterId: 'ch1',
      type: 'puzzle',
      title: 'Lost & Found',
      emoji: '🗝️',
      xp: 75,
      story: [
        'The island janitor locked the storage room and forgot the code. He mutters: "I wrote it down somewhere in my Documents… somewhere."',
        'His Documents folder is your home: ~/Documents.',
      ],
      briefing: [
        'YOUR GOAL: find the file that contains the door code and print it with cat. The output should show DOOR-CODE.',
        'You already know every tool you need: cd, ls, cat. Wander. Look in folders. This is what real exploration feels like.',
      ],
      seed: {
        Documents: {
          'meeting_notes.txt': 'action items: fix dock, yell at seagulls (lovingly)\n',
          projects: { 'plans.txt': 'build a bigger boat (someday)\n' },
          archive: { '2025': { 'door_code.txt': 'DOOR-CODE: 8231\n' } },
        },
      },
      goal: {
        text: 'Print the door code: the output must contain DOOR-CODE.',
        check: { kind: 'outputMatches', pattern: 'DOOR-CODE' },
        hints: {
          idea: 'cd into ~/Documents and run ls. Folders can hide more folders — keep opening them.',
          tool: 'cd, ls, and cat — that is genuinely all you need.',
          example: 'cd ~/Documents, then ls, then cd into anything that looks promising, ls again…',
          solution: 'cd ~/Documents/archive/2025  then: cat door_code.txt',
        },
      },
    },
    {
      id: 'ch1.m5',
      chapterId: 'ch1',
      type: 'playground',
      title: 'The Sandbox',
      emoji: '🏖️',
      xp: 30,
      briefing: [
        'No steps. No script. Just you and a free island. Try things, break things, poke things.',
        'Complete the mission by running at least 6 DIFFERENT commands (any 6). The suggestions below are a start — the island rewards curiosity.',
      ],
      seed: {
        'scroll.txt': SCROLL_TEXT,
        'message_in_bottle.txt': `If you can read this, the tide brought you here on purpose.

Tab completes what you started typing. Ctrl+C cancels a line.
The elders hide small truths in files that start with a dot.

                        — a friend
`,
        '.hidden_treasure': `You found the hidden file! Not everything shows itself to plain ls.
Mastery tip: real servers keep their secrets in dotfiles too.
`,
        '.island_secrets.txt': `The elders keep a list, tucked where only ls -a can find it:

  · A train punishes those who type sl instead of ls... once packages exist.
  · The manual has a manual. man man.
  · Everything in Linux is a file. Even this file. Even you, somehow.
`,
        Pictures: {
          'beach.png': '[a beautiful ASCII sunset: ~~~ ~~ ~~ ~~~]',
        },
      },
      suggestions: [
        'ls -a (reveal hidden files — try to find the treasure)',
        'cat .hidden_treasure',
        'cat message_in_bottle.txt',
        'echo $HOME (variables! $HOME holds your home path)',
        'date',
        'uname -a',
        'mkdir -p big/deep/nest',
        'history',
      ],
      goal: {
        text: 'Run at least 6 different commands.',
        check: { kind: 'distinctCmds', min: 6 },
        hints: {
          idea: 'Any commands count — the ones in the suggestion list are a good start.',
          tool: 'There is no wrong answer; the island counts distinct commands.',
          example: 'date, uname -a, echo hi, ls -a, cat .hidden_treasure, mkdir zoo',
          solution: 'There is no single solution — explore!',
        },
      },
    },
  ],
}

export { CHAPTER_1 }
