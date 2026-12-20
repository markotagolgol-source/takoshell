// ---------------------------------------------------------------------------
// ch07.ts — Chapter 7: Packets & Packages (4 missions) — apt + network basics
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_7: Chapter = {
  id: 'ch7',
  title: 'Packets & Packages',
  emoji: '📦',
  blurb: 'Install software, fetch pages, and meet a talking cow.',
  missions: [
    {
      id: 'ch7.m1',
      chapterId: 'ch7',
      type: 'guided',
      title: 'apt First Install',
      emoji: '🐄',
      xp: 70,
      briefing: [
        'Linux installs software from curated online catalogs called repositories, using a package manager — here, apt. Search the catalog, install with sudo, run your new program.',
        'Note: apt installs SYSTEM-WIDE, so it always needs sudo. Watch for the permission error if you forget.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Refresh the package catalog. Type:',
          cmd: 'sudo apt update',
          teach:
            'apt update re-downloads the catalog of what is available (it installs nothing). Real admins run it before installing anything so they see fresh versions.',
          expect: 'a couple of Hit: lines and "All packages are up to date."',
          check: { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+update\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Search the catalog for cows. Type:',
          cmd: 'apt search cow',
          teach:
            'apt search TERM looks through the catalog without installing anything. Linux culture has strong opinions about cows — you are about to meet the most famous one.',
          expect: 'cowsay — a configurable talking cow',
          check: all(
            { kind: 'cmdRan', pattern: '^apt\\s+search\\s+cow\\s*$' },
            { kind: 'outputMatches', pattern: 'cowsay' },
          ),
        }),
        g({
          id: 's3',
          text: 'Install it — with super powers. Type:',
          cmd: 'sudo apt install cowsay',
          teach:
            'apt install downloads and sets up the package system-wide. This is EXACTLY how real software lands on Ubuntu/Debian machines: sudo apt install vim, htop, docker… everything.',
          expect: 'Reading package lists… unpacking… setting up… Done.',
          note: 'Try apt install cowsay WITHOUT sudo first if you want to meet the permission error.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+cowsay\\s*$' },
            { kind: 'pkgInstalled', name: 'cowsay' },
          ),
        }),
        g({
          id: 's4',
          text: 'Meet your cow. Type:',
          cmd: 'cowsay hello',
          teach:
            'The cow says things. That is it. That is the whole program. It has been charming Linux users since 1999 — your first installed program should be memorable.',
          expect: 'an ASCII cow in a speech bubble saying hello',
          check: all(
            { kind: 'cmdRan', pattern: '^cowsay\\s+hello\\s*$' },
            { kind: 'outputMatches', pattern: '\\^__\\^' },
          ),
        }),
      ],
    },
    {
      id: 'ch7.m2',
      chapterId: 'ch7',
      type: 'guided',
      title: 'The Network Neighborhood',
      emoji: '🌐',
      xp: 65,
      briefing: [
        'Servers talk to each other constantly: ping asks "are you alive?", curl fetches pages, wget downloads files. On this island the internet is simulated — the SKILLS are not.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Check the island website is alive. Type:',
          cmd: 'ping takoshell.io',
          teach:
            'ping sends small packets and times the replies — the universal "is it reachable?" test. 0% packet loss and low times mean a healthy connection.',
          expect: '4 reply lines with times in ms, then statistics',
          note: 'ping runs a few rounds then stops here (real ping runs forever until Ctrl+C).',
          check: all(
            { kind: 'cmdRan', pattern: '^ping\\s+takoshell\\.io\\s*$' },
            { kind: 'outputMatches', pattern: '0% packet loss' },
          ),
        }),
        g({
          id: 's2',
          text: 'Fetch a web page INTO your terminal. Type:',
          cmd: 'curl http://takoshell.io',
          teach:
            'curl prints a URL\'s content to the screen. Web pages are just text — reading them in the terminal is surprisingly addictive. Note the tip about a secret /academy page…',
          expect: 'the TakoShell Island gazette, mentioning an /academy secret',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+http://takoshell\\.io/?\\s*$' },
            { kind: 'outputMatches', pattern: 'academy' },
          ),
        }),
        g({
          id: 's3',
          text: 'Download the homepage as a file. Type:',
          cmd: 'wget http://takoshell.io',
          teach:
            'wget saves the URL as a FILE instead of printing. It names the file after the page (index.html here). Look with ls, read with cat — a "web page" is just text on disk.',
          expect: "saving progress and \"'index.html' saved\"",
          check: all(
            { kind: 'cmdRan', pattern: '^wget\\s+http://takoshell\\.io/?\\s*$' },
            { kind: 'fileExists', path: '/home/tako/index.html' },
          ),
        }),
      ],
    },
    {
      id: 'ch7.m3',
      chapterId: 'ch7',
      type: 'puzzle',
      title: 'The Academy Password',
      emoji: '🔐',
      xp: 80,
      story: [
        'The island academy hides today\'s password somewhere on takoshell.io. The homepage hints at a /academy page…',
      ],
      briefing: [
        'YOUR GOAL: make today\'s academy password appear in your terminal. It looks like honk-honk-something.',
        'You know how to fetch pages. You know how to READ. Explore the site.',
      ],
      goal: {
        text: 'The password (honk-honk-42) must appear in your terminal output.',
        check: { kind: 'outputMatches', pattern: 'honk-honk-42' },
        hints: {
          idea: 'curl the homepage again and READ it carefully — it names a path.',
          tool: 'curl http://takoshell.io/academy',
          example: 'curl http://takoshell.io/academy   — the password is printed right there',
          solution: 'curl http://takoshell.io/academy',
        },
      },
    },
    {
      id: 'ch7.m4',
      chapterId: 'ch7',
      type: 'guided',
      title: 'Install & Uninstall',
      emoji: '♻️',
      xp: 55,
      briefing: [
        'What apt installs, apt can remove. Today you install the infamous sl (a train that punishes people who typo ls), run it, then tidy up by removing it. Full package lifecycle.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Install the infamous train. Type:',
          cmd: 'sudo apt install sl',
          teach:
            'sl exists because generations of admins typed sl instead of ls and someone made the typo into a steam locomotive. Installing joke programs is a beloved Linux tradition.',
          expect: 'unpacking and setting up sl',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+sl\\s*$' },
            { kind: 'pkgInstalled', name: 'sl' },
          ),
        }),
        g({
          id: 's2',
          text: 'Run the train. Type:',
          cmd: 'sl',
          teach:
            'The locomotive crosses your terminal. Why? Because it can. Also: now you know that a "command not found" for something you expected CAN mean it is simply not installed.',
          expect: 'an ASCII steam locomotive',
          check: all(
            { kind: 'cmdRan', pattern: '^sl\\s*$' },
            { kind: 'outputMatches', pattern: '____' },
          ),
        }),
        g({
          id: 's3',
          text: 'Tidy up — remove it. Type:',
          cmd: 'sudo apt remove sl',
          teach:
            'apt remove uninstalls. Keeping systems clean — only installed software you actually use — is quiet professionalism. The cow stays though. Obviously.',
          expect: 'Removing sl ...',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+remove\\s+sl\\s*$' },
            { kind: 'pkgAbsent', name: 'sl' },
          ),
        }),
      ],
    },
  ],
}

export { CHAPTER_7 }
