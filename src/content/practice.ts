// ---------------------------------------------------------------------------
// practice.ts — "🔁 Need more practice" exercise sets, one per exercise
// mission. Each set swaps the sandbox data AND the steps/goal so a practice
// round means NEW exercises over the same skills — never the identical ones.
// The playground (ch1.m5) is intentionally absent: free play needs no practice.
//
// `solution` is the golden path the robot test drives to prove every practice
// set is completable; it doubles as the author's intended answer.
// ---------------------------------------------------------------------------

import { MissionPractice } from './types'
import { all, g } from './guide'

export const PRACTICE: Record<string, MissionPractice> = {
  // ---- ch1 First Contact --------------------------------------------------

  'ch1.m1': {
    label: 'practice: a fresh beach',
    steps: [
      g({
        id: 'p1',
        text: 'Warm up: where are you standing? Type:',
        cmd: 'pwd',
        teach: 'pwd never lies. Ask it before every risky move — that habit pays rent.',
        expect: '/home/tako',
        check: { kind: 'cmdRan', pattern: '^pwd\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'This beach hides secrets. Reveal them. Type:',
        cmd: 'ls -a',
        teach: 'ls -a lists ALL names, including the dot-files plain ls keeps quiet about.',
        expect: '.hidden_treasure appears in the list',
        check: all(
          { kind: 'cmdRan', pattern: '^ls( +-\\w+)*\\s*$' },
          { kind: 'outputMatches', pattern: 'hidden_treasure' },
        ),
      }),
      g({
        id: 'p3',
        text: 'A bottle washed up overnight. Read it. Type:',
        cmd: 'cat message_in_bottle.txt',
        teach: 'cat FILE prints it whole — the quickest read in Linux.',
        expect: 'the bottle note, starting "If you can read this…"',
        check: all(
          { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +(.*/)?message_in_bottle\\.txt\\s*$' },
          { kind: 'outputMatches', pattern: 'tide brought you here' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Make the shell shout something of yours. Type (words are yours):',
        cmd: 'echo tako was here',
        teach: 'echo repeats whatever follows it. Scripts, banners, logs — all echo underneath.',
        expect: 'tako was here',
        check: { kind: 'cmdRan', pattern: '^echo\\s+.+' },
      }),
      g({
        id: 'p5',
        text: 'Build a second hideout — a cove this time. Type:',
        cmd: 'mkdir cove',
        teach: 'mkdir makes a directory. Same three letters, new rooms, every time.',
        expect: '(silence — prove it with ls)',
        check: all(
          { kind: 'cmdRan', pattern: '^mkdir\\b' },
          { kind: 'fileExists', path: '/home/tako/cove', fileKind: 'dir' },
        ),
      }),
      g({
        id: 'p6',
        text: 'Step into the cove. Type:',
        cmd: 'cd cove',
        teach: 'cd moves YOU — watch the prompt become ~/cove.',
        expect: 'the prompt changes to tako@takoshell:~/cove$',
        check: { kind: 'cwdIs', path: '/home/tako/cove' },
      }),
    ],
    solution: ['pwd', 'ls -a', 'cat message_in_bottle.txt', 'echo tako was here', 'mkdir cove', 'cd cove'],
  },

  'ch1.m2': {
    label: 'practice: slalom again, new gates',
    steps: [
      g({
        id: 'p1',
        text: 'Fresh screen, fresh mind. Type:',
        cmd: 'clear',
        teach: 'clear (or Ctrl+L) wipes the display — history survives, only pixels reset.',
        expect: 'an empty terminal with just the prompt',
        check: { kind: 'cmdRan', pattern: '^clear\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Break something else ON PURPOSE — two words this time. Type:',
        cmd: 'banana split',
        teach: 'Linux reads banana as the command and split as an argument; banana is still not a program. Errors are information, not failure.',
        expect: "bash: banana: command not found",
        check: { kind: 'cmdRan', pattern: '^banana\\s+split\\s*$' },
      }),
      g({
        id: 'p3',
        text: 'Autocomplete your way to history — type hist, press Tab, then Enter:',
        cmd: 'history  (type: hist, then Tab, then Enter)',
        teach: 'Tab completes command names too, not just files. hist + Tab → history.',
        expect: 'the numbered list of everything you have typed',
        check: { kind: 'cmdRan', pattern: '^history\\s*$' },
      }),
      g({
        id: 'p4',
        text: 'One more Tab trick — type who, press Tab, then Enter:',
        cmd: 'whoami  (type: who, then Tab, then Enter)',
        teach: 'The shell finished who into whoami for you. Muscle memory starts here.',
        expect: 'tako',
        check: { kind: 'cmdRan', pattern: '^whoami\\s*$' },
      }),
    ],
    solution: ['clear', 'banana split', 'history', 'whoami'],
  },

  'ch1.m3': {
    label: 'practice: read three more pages',
    steps: [
      g({
        id: 'p1',
        text: 'Look up the read-everything command. Type:',
        cmd: 'man cat',
        teach: 'man PAGER — same drill as man ls: read, then press q.',
        expect: 'the cat manual page',
        check: { kind: 'cmdRan', pattern: '^man\\s+cat\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Look up the shouting command. Type:',
        cmd: 'man echo',
        teach: 'Every command you have met has a page. The manual never runs out.',
        expect: 'the echo manual page',
        check: { kind: 'cmdRan', pattern: '^man\\s+echo\\s*$' },
      }),
      g({
        id: 'p3',
        text: 'Locate a different program on disk. Type:',
        cmd: 'which rm',
        teach: 'which prints the binary path — rm lives in /usr/bin like nearly everything else.',
        expect: '/usr/bin/rm',
        check: { kind: 'cmdRan', pattern: '^which\\s+rm\\s*$' },
      }),
    ],
    solution: ['man cat', 'man echo', 'which rm'],
  },

  'ch1.m4': {
    label: 'practice: a different drawer, a different code',
    briefing: [
      'YOUR GOAL: somewhere in ~/Documents hides a GATE-CODE from 2024. Print it with cat.',
      'Same tools as the lesson: cd, ls, cat — but the folders moved.',
    ],
    seed: {
      Documents: {
        'gardening.txt': 'transplant the kelp seedlings before the equinox\n',
        letters: { 'to_a_friend.txt': 'dear friend, the tide has been kind this month\n' },
        trips: { '2024': { 'gate_code.txt': 'GATE-CODE: 4173\n' } },
      },
    },
    goal: {
      text: 'Print the gate code: the output must contain GATE-CODE.',
      check: { kind: 'outputMatches', pattern: 'GATE-CODE' },
      hints: {
        idea: 'cd into ~/Documents and ls. Folders hide folders — open every one that looks promising.',
        tool: 'cd, ls, cat — the holy trinity of wandering.',
        example: 'cd ~/Documents → ls → cd trips → ls → cd 2024 → cat gate_code.txt',
        solution: 'cd ~/Documents/trips/2024  then: cat gate_code.txt',
      },
    },
    solution: ['cd ~/Documents/trips/2024', 'cat gate_code.txt'],
  },

  // ---- ch2 Files & Finds --------------------------------------------------

  'ch2.m1': {
    label: 'practice: new junk, same lifecycle',
    seed: { junk2: { 'draft1.txt': 'draft one: the tide\n', 'draft2.txt': 'draft two: the tide returns\n' } },
    steps: [
      g({
        id: 'p1',
        text: 'Create a fresh empty file. Type:',
        cmd: 'touch shopping.txt',
        teach: 'touch makes an empty file — the first beat of the lifecycle.',
        expect: '(silence — ls shows shopping.txt)',
        check: all(
          { kind: 'cmdRan', pattern: '^touch\\b' },
          { kind: 'fileExists', path: '/home/tako/shopping.txt' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Back it up before touching it. Type:',
        cmd: 'cp shopping.txt shopping.bak',
        teach: 'cp SOURCE DEST — the safety-copy reflex.',
        expect: '(silence — two files now)',
        check: all(
          { kind: 'cmdRan', pattern: '^cp\\b' },
          { kind: 'fileExists', path: '/home/tako/shopping.bak' },
        ),
      }),
      g({
        id: 'p3',
        text: 'File the backup into junk2. Type:',
        cmd: 'mv shopping.bak junk2/',
        teach: 'mv moves into folders (trailing / = "into") — original gone from home.',
        expect: '(silence — shopping.bak now lives in ~/junk2)',
        check: all(
          { kind: 'cmdRan', pattern: '^mv\\b' },
          { kind: 'fileMissing', path: '/home/tako/shopping.bak' },
          { kind: 'fileExists', path: '/home/tako/junk2/shopping.bak' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Delete one draft. Type:',
        cmd: 'rm junk2/draft1.txt',
        teach: 'rm deletes permanently — the island resets, so swing freely.',
        expect: '(silence — ls junk2 shows only draft2.txt)',
        check: { kind: 'fileMissing', path: '/home/tako/junk2/draft1.txt' },
      }),
      g({
        id: 'p5',
        text: 'Take out the whole junk folder. Type:',
        cmd: 'rm -r junk2',
        teach: 'rm -r deletes a folder and everything inside — double-check the path, always.',
        expect: '(silence — junk2 is gone)',
        check: { kind: 'fileMissing', path: '/home/tako/junk2' },
      }),
    ],
    solution: ['touch shopping.txt', 'cp shopping.txt shopping.bak', 'mv shopping.bak junk2/', 'rm junk2/draft1.txt', 'rm -r junk2'],
  },

  'ch2.m2': {
    label: 'practice: wildcards on pictures',
    seed: { pics: { 'x.png': 'pixel\n', 'y.png': 'pixel\n', 'z.png': 'pixel\n', 'x.jpg': 'jpeg\n' } },
    steps: [
      g({
        id: 'p1',
        text: 'List only the .png files in pics. Type:',
        cmd: 'cd pics && ls *.png',
        teach: '*.png expands to every png name before ls even runs — x.jpg never shows up.',
        expect: 'x.png  y.png  z.png  (x.jpg is NOT listed)',
        check: all(
          { kind: 'cwdIs', path: '/home/tako/pics' },
          { kind: 'cmdRan', pattern: 'ls\\s+\\*\\.png' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Make a folder for the keepers. Type:',
        cmd: 'mkdir keep',
        teach: 'Plain mkdir — the destination for your wildcard move.',
        expect: '(silence)',
        check: { kind: 'fileExists', path: '/home/tako/pics/keep', fileKind: 'dir' },
      }),
      g({
        id: 'p3',
        text: 'Move ALL the .png files into keep in one stroke. Type:',
        cmd: 'mv *.png keep/',
        teach: 'One wildcard, three files moved — scales to 3,000 without breaking a sweat.',
        expect: '(silence — ls keep shows all three pngs)',
        check: all(
          { kind: 'cmdRan', pattern: '^mv\\s+\\*\\.png\\s+keep/?\\s*$' },
          { kind: 'fileExists', path: '/home/tako/pics/keep/x.png' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Rename the hero shot. Type:',
        cmd: 'cd keep && mv x.png champ.png',
        teach: 'mv with a new name in the same folder = rename. Same command as moving, because moving IS renaming.',
        expect: '(silence — x.png is now champ.png)',
        check: all(
          { kind: 'fileMissing', path: '/home/tako/pics/keep/x.png' },
          { kind: 'fileExists', path: '/home/tako/pics/keep/champ.png' },
        ),
      }),
    ],
    solution: ['cd pics && ls *.png', 'mkdir keep', 'mv *.png keep/', 'cd keep && mv x.png champ.png'],
  },

  'ch2.m3': {
    label: 'practice: whisper to the tide',
    briefing: [
      'YOUR GOAL: the tide hid TWO files in your home. Find the note, follow it, and make the word PEARL appear on your screen.',
      'The lesson taught the trick — ls -a. The rest is reading.',
    ],
    seed: {
      '.seashell_note': 'whisper to the tide: it hides a pearl at /home/tako/.pearl\n',
      '.pearl': 'PEARL: the shiny truth, kept by the current\n',
    },
    goal: {
      text: 'The pearl must speak: your output must contain PEARL.',
      check: { kind: 'outputMatches', pattern: 'PEARL' },
      hints: {
        idea: 'ls -a reveals the dot-files on this beach. One of them points at another.',
        tool: 'ls -a, then cat the note, then cat what it names.',
        example: 'ls -a → cat .seashell_note → cat .pearl',
        solution: 'ls -a  then:  cat .seashell_note  then:  cat .pearl',
      },
    },
    solution: ['ls -a', 'cat .seashell_note', 'cat .pearl'],
  },

  'ch2.m4': {
    label: 'practice: hunt the logs',
    seed: {
      logs: { 'island.log': 'tide in\n', 'tide.log': 'tide out\n' },
      notes: { 'poem.txt': 'the octopus writes at night\n' },
    },
    steps: [
      g({
        id: 'p1',
        text: 'Hunt for .log files this time. Type:',
        cmd: 'find . -name "*.log"',
        teach: 'find walks the tree from . and matches the name you describe — quotes stay on.',
        expect: 'a list: ./logs/island.log, ./logs/tide.log',
        check: all(
          { kind: 'cmdRan', pattern: '^find\\s+\\.\\s+-name\\s+"\\*\\.log"\\s*$' },
          { kind: 'outputMatches', pattern: 'logs/island\\.log|logs/tide\\.log' },
        ),
      }),
      g({
        id: 'p2',
        text: 'How big is your log folder? Type:',
        cmd: 'du -sh ~/logs',
        teach: 'du -sh answers "how much disk does THIS folder eat?" — point it anywhere.',
        expect: 'something like 8K /home/tako/logs',
        check: { kind: 'cmdRan', pattern: '^du\\s+-sh\\s+~/logs\\s*$' },
      }),
      g({
        id: 'p3',
        text: 'The audit reflex — check the whole disk. Type:',
        cmd: 'df -h',
        teach: 'df -h is always the first thing a sysadmin types when a disk fills up.',
        expect: 'the filesystem table',
        check: { kind: 'cmdRan', pattern: '^df\\s+-h?\\s*$' },
      }),
    ],
    solution: ['find . -name "*.log"', 'du -sh ~/logs', 'df -h'],
  },

  'ch2.m5': {
    label: 'practice: the audit returns',
    story: [
      'The senior penguin is back: "They left MORE temp files. And this time one of them is my evidence."',
      '"Clean every tmp?.tmp under ~/work — but save_me.tmp and notes.txt stay."',
    ],
    briefing: [
      'YOUR GOAL: tmpA.tmp, tmpB.tmp and tmpC.tmp must be gone; save_me.tmp and notes.txt must survive.',
      'One wildcard does it in a stroke — remember which pattern matches tmpX but not save_me.',
    ],
    seed: {
      work: {
        'tmpA.tmp': 'a\n',
        'tmpB.tmp': 'b\n',
        'tmpC.tmp': 'c\n',
        'notes.txt': 'the audit notes themselves\n',
        'save_me.tmp': 'EVIDENCE: the crab did it\n',
      },
    },
    goal: {
      text: 'tmpA/tmpB/tmpC gone; save_me.tmp and notes.txt untouched.',
      check: all(
        { kind: 'fileMissing', path: '/home/tako/work/tmpA.tmp' },
        { kind: 'fileMissing', path: '/home/tako/work/tmpB.tmp' },
        { kind: 'fileMissing', path: '/home/tako/work/tmpC.tmp' },
        { kind: 'fileExists', path: '/home/tako/work/save_me.tmp' },
        { kind: 'fileExists', path: '/home/tako/work/notes.txt' },
      ),
      hints: {
        idea: 'tmp?.tmp matches exactly four-character names starting with tmp — save_me.tmp does not.',
        tool: 'rm tmp?.tmp',
        example: 'cd ~/work  then:  rm tmp?.tmp',
        solution: 'cd ~/work  then:  rm tmp?.tmp   (save_me.tmp survives — check with ls)',
      },
    },
    solution: ['cd ~/work', 'rm tmp?.tmp'],
  },

  // ---- ch3 Pipes & Greps --------------------------------------------------

  'ch3.m1': {
    label: 'practice: a new log to interrogate',
    seed: {
      'web.log': [
        'INFO lighthouse lit',
        'ERROR gull on the lens',
        'INFO kelp delivery arrived',
        'WARN tide unusually high',
        'ERROR gull returned',
        'INFO tea time',
      ].join('\n'),
    },
    steps: [
      g({
        id: 'p1',
        text: 'Read the whole web log first. Type:',
        cmd: 'cat web.log',
        teach: 'Always look at the raw material once before you start filtering it.',
        expect: 'all 6 lines, including two ERROR and one WARN',
        check: { kind: 'cmdRan', pattern: '^cat\\s+web\\.log\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Fish out the WARN lines. Type:',
        cmd: 'grep WARN web.log',
        teach: 'grep PATTERN FILE — one word in, only matching lines out.',
        expect: 'the line "WARN tide unusually high"',
        check: all(
          { kind: 'cmdRan', pattern: '^grep\\s+WARN\\s+web\\.log\\s*$' },
          { kind: 'outputMatches', pattern: 'tide unusually high' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Count the errors with your pipeline. Type:',
        cmd: 'grep ERROR web.log | wc -l',
        teach: 'grep feeds wc -l; the number that comes out is your answer. This time it is 2.',
        expect: '2',
        check: all(
          { kind: 'cmdRan', pattern: '^grep\\s+ERROR\\s+web\\.log\\s*\\|\\s*wc\\s+-l\\s*$' },
          { kind: 'outputMatches', pattern: '^\\s*2\\s*$' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Peek at the first 2 lines. Type:',
        cmd: 'head -n 2 web.log',
        teach: 'head -n N — the polite way to peek at the top.',
        expect: 'the first 2 lines, ending with "ERROR gull on the lens"',
        check: { kind: 'cmdRan', pattern: '^head( +-\\w+)?( +-?\\d+)?\\s+web\\.log\\s*$' },
      }),
      g({
        id: 'p5',
        text: 'And the last 2. Type:',
        cmd: 'tail -n 2 web.log',
        teach: 'tail -n N — the freshest events, no scrolling.',
        expect: 'the last 2 lines, ending with "INFO tea time"',
        check: { kind: 'cmdRan', pattern: '^tail( +-\\w+)?( +-?\\d+)?\\s+web\\.log\\s*$' },
      }),
    ],
    solution: ['cat web.log', 'grep WARN web.log', 'grep ERROR web.log | wc -l', 'head -n 2 web.log', 'tail -n 2 web.log'],
  },

  'ch3.m2': {
    label: 'practice: a new intruder',
    briefing: [
      'YOUR GOAL: a NEW attacker hit the login page last night. Make their username appear in your terminal.',
      'The log is ~/access.log again — grep FAIL, then slice the name out.',
    ],
    seed: {
      'access.log': [
        '00:11 LOGIN user=tako STATUS=OK',
        '02:47 LOGIN user=shadow_octo STATUS=FAIL',
        '02:47 LOGIN user=tako STATUS=OK',
        '05:03 LOGIN user=shadow_octo STATUS=FAIL',
        '11:30 LOGIN user=www-data STATUS=OK',
      ].join('\n'),
    },
    goal: {
      text: 'The new intruder (shadow_octo) must appear in your terminal output.',
      check: { kind: 'outputMatches', pattern: 'shadow_octo' },
      hints: {
        idea: 'Same shape as the lesson: grep the FAIL lines, look at one, find where the name starts.',
        tool: 'grep FAIL access.log, piped into cut -d= -f2',
        example: 'grep FAIL access.log | cut -d= -f2',
        solution: 'grep FAIL access.log | cut -d= -f2',
      },
    },
    solution: ['grep FAIL access.log | cut -d= -f2'],
  },

  'ch3.m3': {
    label: 'practice: the breakfast poll',
    seed: {
      'breakfast.txt': ['kelp', 'kelp', 'shrimp', 'aloe', 'kelp', 'shrimp', 'mango'].join('\n'),
    },
    steps: [
      g({
        id: 'p1',
        text: 'Sort the breakfast votes. Type:',
        cmd: 'sort breakfast.txt',
        teach: 'uniq only collapses NEIGHBORS — sorting first is the whole trick.',
        expect: 'aloe, kelp ×3 (sorted), mango, shrimp ×2',
        check: { kind: 'cmdRan', pattern: '^sort\\s+breakfast\\.txt\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Collapse with counts. Type:',
        cmd: 'sort breakfast.txt | uniq -c',
        teach: 'uniq -c prefixes each group with its count — now the results are numbers.',
        expect: 'counts: 3 kelp, 2 shrimp, 1 aloe, 1 mango',
        check: all(
          { kind: 'cmdRan', pattern: '^sort\\s+breakfast\\.txt\\s*\\|\\s*uniq\\s+-c\\s*$' },
          { kind: 'outputMatches', pattern: '3 kelp' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Crown the breakfast champion. Type:',
        cmd: 'sort breakfast.txt | uniq -c | sort -nr',
        teach: 'The famous tally pipeline — biggest first. It works on votes, logs, anything.',
        expect: '3 kelp on top, then 2 shrimp, then the singles',
        check: all(
          { kind: 'cmdRan', pattern: '^sort\\s+breakfast\\.txt\\s*\\|\\s*uniq\\s+-c\\s*\\|\\s*sort\\s+-nr\\s*$' },
          { kind: 'outputMatches', pattern: '3 kelp' },
        ),
      }),
    ],
    solution: ['sort breakfast.txt', 'sort breakfast.txt | uniq -c', 'sort breakfast.txt | uniq -c | sort -nr'],
  },

  'ch3.m4': {
    label: 'practice: theme swap',
    seed: { 'settings.txt': 'host=reef\ntheme=dark\nsound=yes\n' },
    steps: [
      g({
        id: 'p1',
        text: 'Preview changing dark to light — no touching the file. Type:',
        cmd: "sed 's/dark/light/' settings.txt",
        teach: 'sed s/old/new/ prints the edit; without -i the file on disk is untouched.',
        expect: 'same settings but theme=light (file unchanged)',
        check: all(
          { kind: 'cmdRan', pattern: "^sed\\s+'s/dark/light/'\\s+settings\\.txt\\s*$" },
          { kind: 'outputMatches', pattern: 'theme=light' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Now commit the change to disk. Type:',
        cmd: "sed -i 's/dark/light/g' settings.txt",
        teach: '-i writes in place, g covers every occurrence on the line. Preview, then commit: the sed rhythm.',
        expect: '(silence — cat settings.txt to prove it)',
        check: all(
          { kind: 'cmdRan', pattern: "^sed\\s+-i\\s+'s/dark/light/g'\\s+settings\\.txt\\s*$" },
          { kind: 'fileContains', path: '/home/tako/settings.txt', pattern: 'theme=light' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Last exercise — the host renamed itself. Commit that too. Type:',
        cmd: "sed -i 's/host=reef/host=lagoon/' settings.txt",
        teach: 'Same rhythm, new pair: aim OLD and NEW, -i commits. sed rewrites any text — configs, logs, lists.',
        expect: '(silence — cat settings.txt shows host=lagoon)',
        check: all(
          { kind: 'cmdRan', pattern: "^sed\\s+-i\\s+'s/host=reef/host=lagoon/'\\s+settings\\.txt\\s*$" },
          { kind: 'fileContains', path: '/home/tako/settings.txt', pattern: 'host=lagoon' },
        ),
      }),
    ],
    solution: ["sed 's/dark/light/' settings.txt", "sed -i 's/dark/light/g' settings.txt", "sed -i 's/host=reef/host=lagoon/' settings.txt"],
  },

  'ch3.m5': {
    label: 'practice: triple-logged this time',
    story: [
      'The logger broke WORSE: some events now appear three times. The elder needs the unique count again.',
      'The log is ~/log.txt. Save the number of UNIQUE lines into ~/count.txt.',
    ],
    briefing: [
      'YOUR GOAL: a file ~/count.txt containing the NUMBER of unique log lines (this round has 4 unique events).',
      'Same recipe: sort | uniq | wc -l, redirected with >.',
    ],
    seed: {
      'log.txt': [
        'crab dance',
        'storm',
        'net mending',
        'crab dance',
        'bioluminescence',
        'storm',
        'net mending',
        'crab dance',
      ].join('\n'),
    },
    goal: {
      text: 'count.txt exists and contains 4.',
      check: all(
        { kind: 'fileExists', path: '/home/tako/count.txt' },
        { kind: 'fileContains', path: '/home/tako/count.txt', pattern: '\\b4\\b' },
      ),
      hints: {
        idea: 'Build it in pieces: sort log.txt | uniq — count the lines you see, then let wc do it.',
        tool: 'sort log.txt | uniq | wc -l > count.txt',
        example: 'The > writes the final number INTO the file.',
        solution: 'sort log.txt | uniq | wc -l > count.txt',
      },
    },
    solution: ['sort log.txt | uniq | wc -l > count.txt'],
  },

  // ---- ch4 The Editors Guild ----------------------------------------------

  'ch4.m1': {
    label: 'practice: draft a speech',
    steps: [
      g({
        id: 'p1',
        text: 'Open (and create) a speech file. Type:',
        cmd: 'nano speech.txt',
        teach: 'nano FILE — nonexistent file gets created the moment you save.',
        expect: 'the nano editor, titled speech.txt',
        check: { kind: 'cmdRan', pattern: '^nano\\s+speech\\.txt\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Type this line inside nano, then Ctrl+O, Enter, Ctrl+X:',
        cmd: 'thank the octopus',
        teach: 'Ctrl+O writes out, Enter confirms, Ctrl+X exits. The 95% of nano you need.',
        expect: 'back at the shell — speech.txt now holds your line',
        check: all(
          { kind: 'fileExists', path: '/home/tako/speech.txt' },
          { kind: 'fileContains', path: '/home/tako/speech.txt', pattern: 'thank the octopus' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Verify from the outside. Type:',
        cmd: 'cat speech.txt',
        teach: 'Edit → look. Trust nothing. cat is the proof.',
        expect: 'thank the octopus',
        check: all(
          { kind: 'cmdRan', pattern: '^cat\\s+speech\\.txt\\s*$' },
          { kind: 'outputMatches', pattern: 'thank the octopus' },
        ),
      }),
    ],
    solution: ['nano speech.txt', 'echo "thank the octopus" > speech.txt', 'cat speech.txt'],
  },

  'ch4.m2': {
    label: 'practice: a second verse',
    steps: [
      g({
        id: 'p1',
        text: 'Open verse.txt in the modal one. Type:',
        cmd: 'vim verse.txt',
        teach: 'vim opens in NORMAL mode — it will not accept typing until you press i.',
        expect: 'line numbers and -- NORMAL -- at the bottom',
        check: { kind: 'cmdRan', pattern: '^vim\\s+verse\\.txt\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Inside vim: i, type a verse (any words), Esc, :wq, Enter.',
        cmd: 'i + type + Esc + :wq (do this inside vim)',
        teach: 'i → INSERT, Esc → NORMAL, :wq → save & quit. You have survived vim twice now.',
        expect: 'back at the prompt — verse.txt holds your line',
        check: all(
          { kind: 'fileExists', path: '/home/tako/verse.txt' },
          { kind: 'fileContains', path: '/home/tako/verse.txt', pattern: '\\S' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Read it back. Type:',
        cmd: 'cat verse.txt',
        teach: 'vim writes plain text — cat reads it like any file.',
        expect: 'your verse line',
        check: { kind: 'cmdRan', pattern: '^cat\\s+verse\\.txt\\s*$' },
      }),
    ],
    solution: ['vim verse.txt', 'echo "tentacles on keys, calm and precise" > verse.txt', 'cat verse.txt'],
  },

  'ch4.m3': {
    label: 'practice: another sabotaged config',
    story: [
      'The same intern found site_settings.txt. Now it is full of "junk" lines with ONE real setting: core-on.',
      'The site boots only when core-on survives and every junk line is gone.',
    ],
    briefing: [
      'YOUR GOAL: ~/site_settings.txt must contain "core-on" and no "junk" lines at all.',
      'nano + Ctrl+K strips lines fast — or sed -i with a /d rule, your call.',
    ],
    seed: {
      'site_settings.txt': ['junk: aaa', 'core-on', 'junk: bbb', 'junk: ccc'].join('\n'),
    },
    goal: {
      text: 'site_settings.txt keeps core-on and loses every junk line.',
      check: all(
        { kind: 'fileContains', path: '/home/tako/site_settings.txt', pattern: 'core-on' },
        { kind: 'fileNotContains', path: '/home/tako/site_settings.txt', pattern: 'junk' },
      ),
      hints: {
        idea: 'nano site_settings.txt — cursor on a junk line, cut it. Three cuts total.',
        tool: 'Ctrl+K per junk line, then Ctrl+O Enter, Ctrl+X — or: sed -i "/junk/d" site_settings.txt',
        example: 'nano site_settings.txt → Ctrl+K ×3 → save → exit → cat site_settings.txt',
        solution: 'nano site_settings.txt (Ctrl+K the junk lines), save, exit. Or: sed -i "/junk/d" site_settings.txt',
      },
    },
    solution: ['sed -i "/junk/d" site_settings.txt'],
  },

  // ---- ch5 Who Goes There --------------------------------------------------

  'ch5.m1': {
    label: 'practice: read three more signs',
    steps: [
      g({
        id: 'p1',
        text: 'Read one file\'s sign directly. Type:',
        cmd: 'ls -l /home/tako/notes.txt',
        teach: 'ls -l on a single file prints just its sign: type trios, owner, group.',
        expect: 'a line like: -rw-r--r-- 1 tako tako … notes.txt',
        check: all(
          { kind: 'cmdRan', pattern: '^ls\\s+-l\\s+.*$' },
          { kind: 'outputMatches', pattern: '^-rw-r--r--' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Inspect a root-owned room. Type:',
        cmd: 'ls -l /var/log',
        teach: 'System folders belong to root — the owner column proves it. Reading their SIGNS is fine; entering uninvited is not.',
        expect: 'entries owned by root, e.g. drwxr-xr-x root root',
        check: all(
          { kind: 'cmdRan', pattern: '^ls\\s+-l\\s+.*$' },
          { kind: 'outputMatches', pattern: 'root' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Read the sign on the user database. Type:',
        cmd: 'ls -l /etc/passwd',
        teach: '/etc/passwd is world-READABLE (r--) but not writable by you — that sign is why just cat works but editing would not.',
        expect: '-rw-r--r-- … root root /etc/passwd',
        check: all(
          { kind: 'cmdRan', pattern: '^ls\\s+-l\\s+.*$' },
          { kind: 'outputMatches', pattern: 'passwd' },
        ),
      }),
    ],
    solution: ['ls -l /home/tako/notes.txt', 'ls -l /var/log', 'ls -l /etc/passwd'],
  },

  'ch5.m2': {
    label: 'practice: lock a diary, free a script',
    seed: {
      'diary.txt': 'dear diary, the tide is lovely today\n',
      'runme.sh': 'echo runme says hi\n',
    },
    steps: [
      g({
        id: 'p1',
        text: 'Lock the diary to yourself only. Type:',
        cmd: 'chmod 600 diary.txt',
        teach: '600 = rw- --- ---: private keys and diaries get exactly this on real servers.',
        expect: '(silence — ls -l diary.txt shows -rw-------)',
        check: all(
          { kind: 'cmdRan', pattern: '^chmod\\s+600\\s+diary\\.txt\\s*$' },
          { kind: 'fileModeIs', path: '/home/tako/diary.txt', mode: '600' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Free the script to run. Type:',
        cmd: 'chmod +x runme.sh',
        teach: '+x adds execute for everyone — the handshake before any script runs.',
        expect: '(silence — ls -l runme.sh shows -rwxr-xr-x)',
        check: all(
          { kind: 'cmdRan', pattern: '^chmod\\s+\\+x\\s+runme\\.sh\\s*$' },
          { kind: 'fileModeIs', path: '/home/tako/runme.sh', mode: '755' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Run it. Type:',
        cmd: './runme.sh',
        teach: 'Locked diary, runnable script: you just set policy like a real admin.',
        expect: 'runme says hi',
        check: all(
          { kind: 'cmdRan', pattern: '^\\./runme\\.sh\\s*$' },
          { kind: 'outputMatches', pattern: 'runme says hi' },
        ),
      }),
    ],
    solution: ['chmod 600 diary.txt', 'chmod +x runme.sh', './runme.sh'],
  },

  'ch5.m3': {
    label: 'practice: the second page comes back',
    story: [
      'The homepage is back up — but /var/www/site/about.html is still root-owned and frozen.',
      'Take it over and raise your signal word: HELLO.',
    ],
    briefing: [
      'YOUR GOAL: /var/www/site/about.html must be owned by tako AND contain the line HELLO.',
      'Same two moves as the lesson: sudo chown, then edit (any edit that adds HELLO).',
    ],
    absoluteSeed: { '/var/www/site/about.html': '<p>about the island</p>\n' },
    goal: {
      text: 'about.html owned by tako and containing HELLO.',
      check: all(
        { kind: 'fileOwnerIs', path: '/var/www/site/about.html', owner: 'tako' },
        { kind: 'fileContains', path: '/var/www/site/about.html', pattern: 'HELLO' },
      ),
      hints: {
        idea: 'ls -l /var/www/site first — read who owns about.html.',
        tool: 'sudo chown tako /var/www/site/about.html   then edit it',
        example: 'sudo chown tako /var/www/site/about.html  →  nano /var/www/site/about.html  →  add HELLO, save',
        solution: 'sudo chown tako /var/www/site/about.html  then  nano /var/www/site/about.html (add HELLO, Ctrl+O Enter, Ctrl+X)',
      },
    },
    solution: ['sudo chown tako /var/www/site/about.html', 'echo "HELLO" >> /var/www/site/about.html'],
  },

  'ch5.m4': {
    label: 'practice: borrow power again',
    absoluteSeed: {
      '/root/lighthouse_key.txt': 'root-only: the lighthouse key is a piece of sea-glass. Do NOT tell the intern.\n',
    },
    steps: [
      g({
        id: 'p1',
        text: 'Try to read root\'s key file. Type:',
        cmd: 'cat /root/lighthouse_key.txt',
        teach: 'Permission denied before the file is even opened — /root is drwx------. Feel the bouncer again.',
        expect: 'cat: /root/lighthouse_key.txt: Permission denied',
        check: all(
          { kind: 'cmdRan', pattern: '^cat\\s+/root/lighthouse_key\\.txt\\s*$' },
          { kind: 'outputMatches', pattern: 'Permission denied' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Now politely borrow the power. Type:',
        cmd: 'sudo cat /root/lighthouse_key.txt',
        teach: 'sudo = "do as root". Root reads anything — the lecture only nags the first time.',
        expect: 'the note about the sea-glass key',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+cat\\s+/root/lighthouse_key\\.txt\\s*$' },
          { kind: 'outputMatches', pattern: 'sea-glass' },
        ),
      }),
    ],
    solution: ['cat /root/lighthouse_key.txt', 'sudo cat /root/lighthouse_key.txt'],
  },

  // ---- ch6 Process Hunt ----------------------------------------------------

  'ch6.m1': {
    label: 'practice: hunt different processes',
    steps: [
      g({
        id: 'p1',
        text: 'Filter the table for the login daemon. Type:',
        cmd: 'ps aux | grep sshd',
        teach: 'The ps | grep pipeline answers "is X running?" — swap the word, swap the question.',
        expect: 'the sshd line with its PID',
        check: all(
          { kind: 'cmdRan', pattern: '^ps\\s+aux\\s*\\|\\s*grep\\s+sshd\\s*$' },
          { kind: 'outputMatches', pattern: 'sshd' },
        ),
      }),
      g({
        id: 'p2',
        text: "And for the island's pet daemon. Type:",
        cmd: 'ps aux | grep fishd',
        teach: 'Same pipeline, different question: "is the fish server alive?" Swap the word, swap the answer.',
        expect: 'the fishd line with its PID',
        check: all(
          { kind: 'cmdRan', pattern: '^ps\\s+aux\\s*\\|\\s*grep\\s+fishd\\s*$' },
          { kind: 'outputMatches', pattern: 'fishd' },
        ),
      }),
    ],
    solution: ['ps aux | grep sshd', 'ps aux | grep fishd'],
  },

  'ch6.m2': {
    label: 'practice: top, then a trim',
    steps: [
      g({
        id: 'p1',
        text: 'Open the live feed. Type:',
        cmd: 'top',
        teach: 'top owns the keyboard until you press q — busiest process on top.',
        expect: 'the live table, sorted by %CPU',
        check: { kind: 'cmdRan', pattern: '^top\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Leave with the q key.',
        cmd: 'q  (press inside top)',
        teach: 'q quits full-screen programs. If anything ever swallows your typing: q or Ctrl+C.',
        expect: 'the prompt returns: tako@takoshell:~$',
        check: { kind: 'cmdRan', pattern: '^q\\s*$' },
      }),
      g({
        id: 'p3',
        text: 'Now grab just the first 5 lines of the table. Type:',
        cmd: 'ps aux | head -n 5',
        teach: 'ps is the frozen snapshot; pipe it into head for the top of the list without the firehose.',
        expect: 'the header line plus the first few processes',
        check: all(
          { kind: 'cmdRan', pattern: '^ps\\s+aux\\s*\\|\\s*head\\s+-n\\s+5\\s*$' },
          { kind: 'outputMatches', pattern: 'PID' },
        ),
      }),
    ],
    solution: ['top', 'q', 'ps aux | head -n 5'],
  },

  'ch6.m3': {
    label: 'practice: a second runaway',
    story: [
      'ANOTHER one: a stress test escaped on the island and is pinning the CPU at 87%.',
      'Find it. End it. The beach calms.',
    ],
    briefing: [
      'YOUR GOAL: the runaway process (PID 411) must be killed.',
      'ps aux to find it (look at %CPU), kill PID to end it.',
    ],
    procSeed: [{ pid: 411, user: 'tako', cmd: 'stress --cpu 8 (runaway!)', cpu: 87.1, mem: 3 }],
    goal: {
      text: 'Process 411 must be dead.',
      check: { kind: 'procKilled', pid: 411 },
      hints: {
        idea: 'ps aux and sort your eyes by the %CPU column — 87.1 jumps out.',
        tool: 'kill 411',
        example: 'kill 411   then confirm with ps aux',
        solution: 'kill 411',
      },
    },
    solution: ['kill 411'],
  },

  'ch6.m4': {
    label: 'practice: a longer nap',
    steps: [
      g({
        id: 'p1',
        text: 'Launch a LONGER nap in the background. Type:',
        cmd: 'sleep 100 &',
        teach: '& throws the command into the background and hands the prompt straight back.',
        expect: '[1] 1234 — prompt returns instantly',
        check: { kind: 'cmdRan', pattern: '^sleep\\s+100\\s*&\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'See it sleeping. Type:',
        cmd: 'jobs',
        teach: 'jobs lists YOUR background jobs — [1] Running means still going.',
        expect: '[1]  Running    sleep 100',
        check: all(
          { kind: 'cmdRan', pattern: '^jobs\\s*$' },
          { kind: 'outputMatches', pattern: 'Running' },
        ),
      }),
      g({
        id: 'p3',
        text: 'End it by job number. Type:',
        cmd: 'kill %1',
        teach: '%1 targets job one. No goodbye, very Unix — jobs again to confirm it is gone.',
        expect: '(silence — jobs shows nothing now)',
        check: { kind: 'cmdRan', pattern: '^kill\\s+%1\\s*$' },
      }),
    ],
    solution: ['sleep 100 &', 'jobs', 'kill %1'],
  },

  // ---- ch7 Packets & Packages ----------------------------------------------

  'ch7.m1': {
    label: 'practice: install the fortune teller',
    steps: [
      g({
        id: 'p1',
        text: 'Search the catalog for wisdom. Type:',
        cmd: 'apt search fortune',
        teach: 'apt search TERM browses the catalog without installing anything.',
        expect: 'fortune — random wisdom, mostly dubious',
        check: all(
          { kind: 'cmdRan', pattern: '^apt\\s+search\\s+fortune\\s*$' },
          { kind: 'outputMatches', pattern: 'fortune' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Install it system-wide. Type:',
        cmd: 'sudo apt install fortune',
        teach: 'apt touches the whole system — sudo required, always.',
        expect: 'unpacking… setting up… done.',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+fortune\\s*$' },
          { kind: 'pkgInstalled', name: 'fortune' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Demand wisdom. Type:',
        cmd: 'fortune',
        teach: 'You installed a program and now the machine speaks. That loop — search, install, run — is half of Linux.',
        expect: 'a random pearl of dubious wisdom',
        check: { kind: 'cmdRan', pattern: '^fortune\\s*$' },
      }),
    ],
    solution: ['apt search fortune', 'sudo apt install fortune', 'fortune'],
  },

  'ch7.m2': {
    label: 'practice: check the weather',
    steps: [
      g({
        id: 'p1',
        text: 'Ping the island weather station. Type:',
        cmd: 'ping weather.island',
        teach: 'ping works on ANY host the island knows — same four packets, different destination.',
        expect: '4 reply lines and 0% packet loss',
        check: all(
          { kind: 'cmdRan', pattern: '^ping\\s+weather\\.island\\s*$' },
          { kind: 'outputMatches', pattern: '0% packet loss' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Fetch today\'s forecast. Type:',
        cmd: 'curl http://weather.island',
        teach: 'curl prints any page the island serves — even a one-liner forecast.',
        expect: 'Sun, with a chance of flying fish.',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+http://weather\\.island/?\\s*$' },
          { kind: 'outputMatches', pattern: 'flying fish' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Save the forecast to a file. Type:',
        cmd: 'wget http://weather.island',
        teach: 'wget stores the page as index.html — a "web page" is just text on disk.',
        expect: "'index.html' saved",
        check: all(
          { kind: 'cmdRan', pattern: '^wget\\s+http://weather\\.island/?\\s*$' },
          { kind: 'fileExists', path: '/home/tako/index.html' },
        ),
      }),
    ],
    solution: ['ping weather.island', 'curl http://weather.island', 'wget http://weather.island'],
  },

  'ch7.m3': {
    label: 'practice: a different secret page',
    story: ['Rumor says the island serves more than the gazette and the academy…'],
    briefing: [
      'YOUR GOAL: make today\'s weather word (flying fish) appear in your terminal — but the island will NOT tell you the address outright.',
      'Hint: try to reach an address that does not exist. The error is friendlier than it looks.',
    ],
    goal: {
      text: 'The forecast word (flying fish) must appear in your terminal output.',
      check: { kind: 'outputMatches', pattern: 'flying fish' },
      hints: {
        idea: 'curl a made-up address — the "Name or service not known" error lists every host the island knows. One of them is new.',
        tool: 'curl http://weather.island',
        example: 'curl http://nowhere.island  →  read the list  →  curl http://weather.island',
        solution: 'curl http://weather.island',
      },
    },
    solution: ['curl http://weather.island'],
  },

  'ch7.m4': {
    label: 'practice: the full lifecycle, then proof',
    steps: [
      g({
        id: 'p1',
        text: 'Install the train again. Type:',
        cmd: 'sudo apt install sl',
        teach: 'Install — run — remove — VERIFY: the full package lifecycle, this time with proof.',
        expect: 'unpacking and setting up sl',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+sl\\s*$' },
          { kind: 'pkgInstalled', name: 'sl' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Let it ride. Type:',
        cmd: 'sl',
        teach: 'The locomotive forgives you again.',
        expect: 'an ASCII steam locomotive',
        check: all(
          { kind: 'cmdRan', pattern: '^sl\\s*$' },
          { kind: 'outputMatches', pattern: '____' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Remove it. Type:',
        cmd: 'sudo apt remove sl',
        teach: 'apt remove uninstalls — the system goes back to how it was.',
        expect: 'Removing sl …',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+remove\\s+sl\\s*$' },
          { kind: 'pkgAbsent', name: 'sl' },
        ),
      }),
      g({
        id: 'p4',
        text: 'PROVE it is gone — run the ghost. Type:',
        cmd: 'sl',
        teach: '"command not found" is the receipt: the package really left. Errors are information.',
        expect: 'bash: sl: command not found',
        check: all(
          { kind: 'cmdRan', pattern: '^sl\\s*$' },
          { kind: 'outputMatches', pattern: 'command not found' },
        ),
      }),
    ],
    solution: ['sudo apt install sl', 'sl', 'sudo apt remove sl', 'sl'],
  },

  // ---- ch8 ScriptCraft -----------------------------------------------------

  'ch8.m1': {
    label: 'practice: a second program',
    steps: [
      g({
        id: 'p1',
        text: 'Create the file. Type:',
        cmd: 'nano second.sh',
        teach: 'Every script starts as an empty file and a plan.',
        expect: 'nano opens an empty second.sh',
        check: { kind: 'cmdRan', pattern: '^nano\\s+second\\.sh\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Type this inside nano, then Ctrl+O, Enter, Ctrl+X:',
        cmd: 'echo Tako strikes again',
        teach: 'One line is a program. Every deployment script you will ever meet grew from this beat.',
        expect: 'back at the prompt',
        check: all(
          { kind: 'fileExists', path: '/home/tako/second.sh' },
          { kind: 'fileContains', path: '/home/tako/second.sh', pattern: 'Tako strikes again' },
        ),
      }),
      g({
        id: 'p3',
        text: 'The handshake. Type:',
        cmd: 'chmod +x second.sh',
        teach: 'No +x, no run — the bouncer remembers you from chapter 5.',
        expect: '(silence)',
        check: all(
          { kind: 'cmdRan', pattern: '^chmod\\s+\\+x\\s+second\\.sh\\s*$' },
          { kind: 'fileModeIs', path: '/home/tako/second.sh', mode: '755' },
        ),
      }),
      g({
        id: 'p4',
        text: 'RUN IT. Type:',
        cmd: './second.sh',
        teach: 'Second program shipped. Write → chmod → run: the rhythm is permanent now.',
        expect: 'Tako strikes again',
        check: all(
          { kind: 'cmdRan', pattern: '^\\./second\\.sh\\s*$' },
          { kind: 'outputMatches', pattern: 'Tako strikes again' },
        ),
      }),
    ],
    solution: ['nano second.sh', "echo 'echo Tako strikes again' > second.sh", 'chmod +x second.sh', './second.sh'],
  },

  'ch8.m2': {
    label: 'practice: a cheer with arguments',
    steps: [
      g({
        id: 'p1',
        text: 'Create cheer.sh with these EXACT two lines inside nano, save, exit:',
        cmd: 'NAME=${1:-buddy}   /   echo "go $NAME go"',
        teach: 'Same bones as greet.sh: $1 with a :- default, then echo the variable.',
        expect: 'nano with the two lines; save with Ctrl+O Enter, exit Ctrl+X',
        note: 'Type exactly:  NAME=${1:-buddy}  on line 1 and  echo "go $NAME go"  on line 2.',
        check: { kind: 'cmdRan', pattern: '^nano\\s+cheer\\.sh\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Run it WITHOUT arguments:',
        cmd: 'bash cheer.sh',
        teach: 'No $1 came in, so :- handed the script its default: buddy.',
        expect: 'go buddy go',
        check: all(
          { kind: 'cmdRan', pattern: '^bash\\s+cheer\\.sh\\s*$' },
          { kind: 'outputMatches', pattern: 'go buddy go' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Pass an argument:',
        cmd: 'bash cheer.sh island',
        teach: 'island lands in $1 and the cheer changes. Arguments make scripts responsive.',
        expect: 'go island go',
        check: all(
          { kind: 'cmdRan', pattern: '^bash\\s+cheer\\.sh\\s+island\\s*$' },
          { kind: 'outputMatches', pattern: 'go island go' },
        ),
      }),
    ],
    solution: [
      'nano cheer.sh',
      "echo 'NAME=${1:-buddy}' > cheer.sh",
      "echo 'echo \"go $NAME go\"' >> cheer.sh",
      'bash cheer.sh',
      'bash cheer.sh island',
    ],
  },

  'ch8.m3': {
    label: 'practice: a loop by the cove',
    seed: { cove: {} },
    steps: [
      g({
        id: 'p1',
        text: 'Create tide.sh with these EXACT four lines, save, exit:',
        cmd: 'for shell in clam mussel winkle   /   do   /   echo "shell: $shell"   /   done',
        teach: 'A new loop, new list, same skeleton: for ITEM in LIST … do … done.',
        expect: 'nano with the four lines; save & exit',
        note: 'Type it as four lines:  for shell in clam mussel winkle  /  do  /  echo "shell: $shell"  /  done',
        check: { kind: 'cmdRan', pattern: '^nano\\s+tide\\.sh\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Run the loop:',
        cmd: 'bash tide.sh',
        teach: 'Three lines out — once per shell in the list.',
        expect: 'shell: clam / shell: mussel / shell: winkle',
        check: all(
          { kind: 'cmdRan', pattern: '^bash\\s+tide\\.sh\\s*$' },
          { kind: 'fileContains', path: '/home/tako/tide.sh', pattern: 'for shell in' },
          { kind: 'outputMatches', pattern: 'shell: winkle' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Add a decision to the end of tide.sh — open it and ADD this line, then save:',
        cmd: '[ -d ~/cove ] && echo "the cove is calm"',
        teach: '[ -d ~/cove ] tests "is ~/cove a directory?" — this round\'s seed built one.',
        expect: 'back at the prompt after saving',
        check: all(
          { kind: 'fileContains', path: '/home/tako/tide.sh', pattern: '-d ~?/cove' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Run it again — loop AND decision:',
        cmd: 'bash tide.sh',
        teach: 'Three shell lines plus the cove line. Loops + tests: automate anything.',
        expect: 'the three shell lines, plus: the cove is calm',
        check: all(
          { kind: 'cmdRan', pattern: '^bash\\s+tide\\.sh\\s*$' },
          { kind: 'outputMatches', pattern: 'the cove is calm' },
        ),
      }),
    ],
    solution: [
      'nano tide.sh',
      "echo 'for shell in clam mussel winkle' > tide.sh",
      "echo 'do' >> tide.sh",
      "echo '  echo \"shell: $shell\"' >> tide.sh",
      "echo 'done' >> tide.sh",
      'bash tide.sh',
      "echo '[ -d ~/cove ] && echo \"the cove is calm\"' >> tide.sh",
      'bash tide.sh',
    ],
  },

  'ch8.m4': {
    label: 'practice: the tide overflows',
    story: [
      'New alert: /var/log/tide_overflow.log is ballooning — the tide logger panicked during the storm.',
      'Same cure as the lesson: a cleanup script, run it, leave a status file. Different hog, different status word: tide-safe.',
    ],
    briefing: [
      'YOUR GOAL: /var/log/tide_overflow.log must be GONE, and ~/cleanup_done.txt must contain "tide-safe".',
      'df -h if you want to see the water level. Then: script it, chmod +x, run it.',
    ],
    absoluteSeed: { '/var/log/tide_overflow.log': 'the tide writes fast at night\n' },
    goal: {
      text: 'tide_overflow.log deleted and ~/cleanup_done.txt contains tide-safe.',
      check: all(
        { kind: 'fileMissing', path: '/var/log/tide_overflow.log' },
        { kind: 'fileContains', path: '/home/tako/cleanup_done.txt', pattern: 'tide-safe' },
      ),
      hints: {
        idea: 'Two lines in the script: sudo rm the hog, then echo tide-safe > ~/cleanup_done.txt.',
        tool: 'nano fix_tide.sh → sudo rm /var/log/tide_overflow.log → echo tide-safe > /home/tako/cleanup_done.txt',
        example: 'nano fix_tide.sh, type the two lines, Ctrl+O Enter Ctrl+X, chmod +x fix_tide.sh, ./fix_tide.sh',
        solution: 'nano fix_tide.sh (2 lines: sudo rm /var/log/tide_overflow.log   then   echo tide-safe > /home/tako/cleanup_done.txt), chmod +x fix_tide.sh, ./fix_tide.sh',
      },
    },
    solution: [
      "echo 'sudo rm /var/log/tide_overflow.log' > fix_tide.sh",
      "echo 'echo tide-safe > /home/tako/cleanup_done.txt' >> fix_tide.sh",
      'chmod +x fix_tide.sh',
      './fix_tide.sh',
    ],
  },

  'ch8.m5': {
    label: 'boss rematch: the beacon relay',
    story: [
      'Same night, different tower. The RELAY beacon is dark, and three things are wrong at once:',
      '1. /etc/beacon.conf says lit=no (it must say lit=yes).',
      '2. A stuck process (PID 555, "beacon-stuck") is jamming the relay.',
      '3. signal_beacon.sh has not been written or run.',
    ],
    briefing: [
      'YOUR GOAL: beacon.conf says lit=yes · process 555 killed · ~/signal_beacon.sh run successfully (it prints BEACON LIT).',
      'You beat the lighthouse — this is the same fight with a new name. Hint file: cat .beacon_hint.txt',
    ],
    seed: {
      '.beacon_hint.txt': 'sudo sed -i "s/lit=no/lit=yes/" /etc/beacon.conf\nkill 555\nthen run your signal script\n',
    },
    absoluteSeed: { '/etc/beacon.conf': 'lit=no\n' },
    procSeed: [{ pid: 555, user: 'root', cmd: 'beacon-stuck (zombie)', cpu: 38.5, mem: 28 }],
    goal: {
      text: 'Config says lit=yes · process 555 killed · signal_beacon.sh ran and printed BEACON LIT.',
      check: all(
        { kind: 'fileContains', path: '/etc/beacon.conf', pattern: 'lit=yes' },
        { kind: 'procKilled', pid: 555 },
        { kind: 'cmdRan', pattern: '^(\\./|bash\\s+|sh\\s+)signal_beacon\\.sh\\s*$' },
        { kind: 'outputMatches', pattern: 'BEACON LIT' },
      ),
      hints: {
        idea: 'Three problems, three fixes — the hint file spells them out: cat .beacon_hint.txt',
        tool: 'sudo sed -i for the config · kill 555 · then write & run the signal script',
        example: 'sudo sed -i "s/lit=no/lit=yes/" /etc/beacon.conf   then:   kill 555',
        solution:
          '1) sudo sed -i "s/lit=no/lit=yes/" /etc/beacon.conf   2) sudo kill 555   3) nano signal_beacon.sh with:  echo BEACON LIT   4) chmod +x signal_beacon.sh   5) ./signal_beacon.sh',
      },
    },
    solution: [
      'sudo sed -i "s/lit=no/lit=yes/" /etc/beacon.conf',
      'sudo kill 555',
      "echo 'echo BEACON LIT' > signal_beacon.sh",
      'chmod +x signal_beacon.sh',
      './signal_beacon.sh',
    ],
  },
}
