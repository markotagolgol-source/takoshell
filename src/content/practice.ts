// ---------------------------------------------------------------------------
// practice.ts — "🔁 Need more practice" exercise sets, one per exercise
// mission. Each set swaps the sandbox data AND the steps/goal so a practice
// round means NEW exercises over the same skills — never the identical ones.
// A mission's value may be a single set OR an ARRAY of distinct rounds: the
// practice button walks the array (never repeating the previous round), so
// replaying practice keeps serving fresh problems. The playground (ch1.m5)
// is intentionally absent: free play needs no practice.
//
// `solution` is the golden path the robot test drives to prove every practice
// set is completable; it doubles as the author's intended answer.
// ---------------------------------------------------------------------------

import { MissionPractice } from './types'
import { all, g } from './guide'

/** the quieter practice log used by the Night Watch sets */
const QUIET_LOG = `Mar 02 01:14:09 takoshell sshd[7011]: Failed password for tako from 192.0.2.44 port 55001 ssh2
Mar 02 01:41:52 takoshell sshd[7011]: Failed password for tako from 192.0.2.44 port 55003 ssh2
Mar 02 02:03:17 takoshell sshd[7012]: Failed password for invalid user admin from 192.0.2.44 port 55005 ssh2
Mar 02 02:44:03 takoshell sshd[7012]: Accepted password for tako from 10.0.0.15 port 55020 ssh2
`

/** one set, or a rotation of distinct sets (see the header note above) */
export const PRACTICE: Record<string, MissionPractice | MissionPractice[]> = {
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
        teach: 'jobs lists YOUR background jobs — [1] Running means still going. Says Done if the 100 seconds already passed: start a fresh timer (sleep 100 &) and catch it Running.',
        expect: '[1]  Running    sleep 100   (says Done if the 100 seconds already ran out)',
        check: all(
          { kind: 'cmdRan', pattern: '^jobs\\s*$' },
          { kind: 'outputMatches', pattern: '^\\[\\d+\\]\\s+(Running|Done)\\s+sleep' },
        ),
      }),
      g({
        id: 'p3',
        text: 'End it by job number. Type:',
        cmd: 'kill %1',
        teach: '%1 targets job one. No goodbye, very Unix — jobs again to confirm: it says Killed (or Done if the timer beat you).',
        expect: 'jobs now reports the job finished — Killed, or Done if it ran out on its own',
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
    // same fire, same numbers (inherits the lesson's 1G disk): the tide log is the hog
    absoluteSeed: { '/var/log/tide_overflow.log': { content: 'the tide writes fast at night\n', size: 448 * 1024 * 1024 } },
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

  // The boss rotates through THREE genuinely different final exams — same
  // arsenal (sudo, sed, kill, ps, nano, chmod, ./), three different nights.
  // Variant order matters: `practice` (the lesson-view sample) is variant 0.
  'ch8.m5': [
    {
      label: 'boss rematch: the beacon relay',
      story: [
        'Same night, different tower. The RELAY beacon is dark, and three things are wrong at once:',
        '1. /etc/beacon.conf says lit=no (it must say lit=yes).',
        '2. A stuck process (PID 555, "beacon-stuck") is jamming the relay.',
        '3. signal_beacon.sh has not been written or run.',
      ],
      briefing: [
        'YOUR GOAL: beacon.conf says lit=yes · process 555 killed · ./signal_beacon.sh run successfully (it prints BEACON LIT).',
        'You beat the lighthouse — now keep the whole island safe, one tower at a time. Hint file: cat .beacon_hint.txt',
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
    {
      label: 'boss rematch: the generator room',
      story: [
        'Dawn after the storm. The school bell rings at eight — but the backup generator is dead, and three things are wrong at once:',
        '1. /etc/generator.conf is double-broken: power=auto must say power=full, and hours=sunset must say hours=always.',
        '2. A runaway process is hogging the starter motor — ps aux shows it as the hungriest line (91% CPU). Its PID is NOT written here: find it yourself.',
        '3. The ignition script was never written, and this one must also leave a trace: a "started" line in ~/generator.log.',
      ],
      briefing: [
        'YOUR GOAL: generator.conf says power=full AND hours=always · the runaway (91% CPU) is dead · ./start_generator.sh prints GENERATOR ON and logs "started".',
        'New twists on old friends: TWO sed fixes, a PID you hunt down yourself, and a script that writes a log line. Hint file: cat .generator_hint.txt',
      ],
      seed: {
        '.generator_hint.txt':
          'sudo sed -i "s/power=auto/power=full/" /etc/generator.conf\nsudo sed -i "s/hours=sunset/hours=always/" /etc/generator.conf\nps aux — the runaway wears the biggest %CPU; kill that PID\nscript: echo GENERATOR ON, then: echo started >> /home/tako/generator.log\n',
      },
      absoluteSeed: { '/etc/generator.conf': 'power=auto\nhours=sunset\nfuel=full\n' },
      procSeed: [{ pid: 909, user: 'root', cmd: 'sparkloop (runaway)', cpu: 91.2, mem: 25 }],
      goal: {
        text: 'Config says power=full and hours=always · runaway killed · ./start_generator.sh ran, printed GENERATOR ON, logged "started".',
        check: all(
          { kind: 'fileContains', path: '/etc/generator.conf', pattern: 'power=full' },
          { kind: 'fileContains', path: '/etc/generator.conf', pattern: 'hours=always' },
          { kind: 'procKilled', pid: 909 },
          { kind: 'cmdRan', pattern: '^(\\./|bash\\s+|sh\\s+)start_generator\\.sh\\s*$' },
          { kind: 'outputMatches', pattern: 'GENERATOR ON' },
          { kind: 'fileContains', path: '/home/tako/generator.log', pattern: 'started' },
        ),
        hints: {
          idea: 'Three problems, three fixes — the hint file walks them: cat .generator_hint.txt',
          tool: 'sudo sed -i twice for the config · ps aux to find the runaway, kill its PID · then write & run the ignition script',
          example: 'sudo sed -i "s/power=auto/power=full/" /etc/generator.conf   ·   ps aux → the 91% CPU line is your target',
          solution:
            '1) sudo sed -i "s/power=auto/power=full/" /etc/generator.conf   2) sudo sed -i "s/hours=sunset/hours=always/" /etc/generator.conf   3) ps aux — the 91% CPU runaway is PID 909 — sudo kill 909   4) nano start_generator.sh with:  echo GENERATOR ON  and:  echo started >> /home/tako/generator.log   5) chmod +x start_generator.sh   6) ./start_generator.sh',
        },
      },
      solution: [
        "sudo sed -i 's/power=auto/power=full/' /etc/generator.conf",
        "sudo sed -i 's/hours=sunset/hours=always/' /etc/generator.conf",
        'ps aux',
        'sudo kill 909',
        "echo 'echo GENERATOR ON' > start_generator.sh",
        "echo 'echo started >> /home/tako/generator.log' >> start_generator.sh",
        'chmod +x start_generator.sh',
        './start_generator.sh',
      ],
    },
    {
      label: 'boss rematch: the radio tower',
      story: [
        'A storm is inbound and the radio tower is mute. The harbor master counts THREE faults:',
        '1. /etc/radio.conf has two switches down: tx=off must say tx=on, and squelch=high must say squelch=low.',
        '2. Static howls from a stuck process (PID 666, "radio-static") that will not quit on its own.',
        '3. The broadcast script does not exist — and this one speaks WITH you: it takes your message as an argument.',
      ],
      briefing: [
        'YOUR GOAL: radio.conf says tx=on AND squelch=low · process 666 killed · ./broadcast.sh storm prints broadcasting: storm.',
        'Same arsenal, new combinations: two sed flips, one kill, and a script that uses $1. Hint file: cat .radio_hint.txt',
      ],
      seed: {
        '.radio_hint.txt':
          'sudo sed -i "s/tx=off/tx=on/" /etc/radio.conf\nsudo sed -i "s/squelch=high/squelch=low/" /etc/radio.conf\nkill 666\nscript line: echo "broadcasting: $1" — your argument lands in $1\n',
      },
      absoluteSeed: { '/etc/radio.conf': 'tx=off\nsquelch=high\nband=fm\n' },
      procSeed: [{ pid: 666, user: 'root', cmd: 'radio-static (zombie)', cpu: 12.0, mem: 9 }],
      goal: {
        text: 'Config says tx=on and squelch=low · process 666 killed · ./broadcast.sh ran with an argument and echoed it back.',
        check: all(
          { kind: 'fileContains', path: '/etc/radio.conf', pattern: 'tx=on' },
          { kind: 'fileContains', path: '/etc/radio.conf', pattern: 'squelch=low' },
          { kind: 'procKilled', pid: 666 },
          { kind: 'cmdRan', pattern: '^(\\./|bash\\s+|sh\\s+)broadcast\\.sh\\s+\\S+\\s*$' },
          { kind: 'outputMatches', pattern: 'broadcasting: ' },
        ),
        hints: {
          idea: 'Three problems, three fixes — the hint file spells them out: cat .radio_hint.txt',
          tool: 'sudo sed -i twice · kill 666 · then a script whose one line is: echo "broadcasting: $1"',
          example: 'sudo sed -i "s/tx=off/tx=on/" /etc/radio.conf   then:   kill 666',
          solution:
            '1) sudo sed -i "s/tx=off/tx=on/" /etc/radio.conf   2) sudo sed -i "s/squelch=high/squelch=low/" /etc/radio.conf   3) sudo kill 666   4) nano broadcast.sh with:  echo "broadcasting: $1"   5) chmod +x broadcast.sh   6) ./broadcast.sh storm',
        },
      },
      solution: [
        "sudo sed -i 's/tx=off/tx=on/' /etc/radio.conf",
        "sudo sed -i 's/squelch=high/squelch=low/' /etc/radio.conf",
        'sudo kill 666',
        "echo 'echo \"broadcasting: $1\"' > broadcast.sh",
        'chmod +x broadcast.sh',
        './broadcast.sh storm',
      ],
    },
  ],

  // ---- course 2 · ch9 Charted Waters ---------------------------------------

  'ch9.m1': {
    label: 'practice: a second walk around the harbor',
    steps: [
      g({
        id: 'p1',
        text: 'Meet the machine talking to itself — the loopback. Type:',
        cmd: 'ip a show lo',
        teach: 'lo is the loopback interface: 127.0.0.1 always means "this machine, to itself". Services test on loopback before exposing a real door.',
        expect: 'the lo entry with inet 127.0.0.1/8',
        check: all(
          { kind: 'cmdRan', pattern: '^ip\\s+(a|addr|address)\\s+show\\s+lo\\s*$' },
          { kind: 'outputMatches', pattern: '127\\.0\\.0\\.1' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Filter the list down to the wired plug. Type:',
        cmd: 'ip a show eth0',
        teach: 'ip a show DEVICE narrows the flood to one interface — the trick when a box has six plugs and you care about one.',
        expect: 'just eth0, with inet 10.0.0.15/24',
        check: all(
          { kind: 'cmdRan', pattern: '^ip\\s+(a|addr|address)\\s+show\\s+eth0\\s*$' },
          { kind: 'outputMatches', pattern: '10\\.0\\.0\\.15' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Ask the short way for the routes (ip r is the same word). Type:',
        cmd: 'ip r',
        teach: 'ip r is the same as ip route — the second word abbreviates. Your fingers will thank you ten years from now.',
        expect: 'default via 10.0.0.1 dev eth0 — the gateway line',
        check: all(
          { kind: 'cmdRan', pattern: '^ip\\s+(route|r)\\s*$' },
          { kind: 'outputMatches', pattern: 'default via 10\\.0\\.0\\.1' },
        ),
      }),
      g({
        id: 'p4',
        text: 'A second way to ask the machine its name. Type:',
        cmd: 'uname -n',
        teach: 'uname -n prints the hostname — the -n flag means "nodename". Same answer as hostname, different door.',
        expect: 'takoshell',
        check: all(
          { kind: 'cmdRan', pattern: '^uname\\s+-n\\s*$' },
          { kind: 'outputMatches', pattern: '^takoshell$' },
        ),
      }),
    ],
    solution: ['ip a show lo', 'ip a show eth0', 'ip r', 'uname -n'],
  },

  'ch9.m2': {
    label: 'practice: more names for the book',
    steps: [
      g({
        id: 'p1',
        text: 'Resolve the weather station by name. Type:',
        cmd: 'nslookup weather.island',
        teach: 'Same phone-book query, new name. The Address: line is what every resolver question is really about.',
        expect: 'Non-authoritative answer with Address: 10.0.0.4',
        check: all(
          { kind: 'cmdRan', pattern: '^nslookup\\s+weather\\.island\\s*$' },
          { kind: 'outputMatches', pattern: '10\\.0\\.0\\.4' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Confirm the local book already knows that name. Type:',
        cmd: 'cat /etc/hosts',
        teach: 'weather.island is in /etc/hosts — that is why the island reaches it without real DNS. Reading the local book first is the fastest resolver check there is.',
        expect: 'the hosts file with a line for weather.island',
        check: all(
          { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +/etc/hosts\\s*$' },
          { kind: 'outputMatches', pattern: 'weather\\.island' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Teach this machine a market street: 10.0.0.41, named kelp.market. Type:',
        cmd: 'echo "10.0.0.41 kelp.market" | sudo tee -a /etc/hosts',
        teach: 'The sudo tee -a idiom again — echo writes the line, tee (as root) appends it to the file plain sudo cannot touch.',
        expect: 'your line echoed back',
        check: all(
          { kind: 'cmdRan', pattern: '^echo\\s+.+\\|\\s*sudo\\s+tee\\s+-a\\s+/etc/hosts\\s*$' },
          { kind: 'fileContains', path: '/etc/hosts', pattern: '10\\.0\\.0\\.41\\s+kelp\\.market' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Ring the market bell. Type:',
        cmd: 'ping kelp.market',
        teach: 'The new name resolves before the network even blinks — /etc/hosts is checked first, every time.',
        expect: 'PING kelp.market (10.0.0.41) … 0% packet loss',
        check: all(
          { kind: 'cmdRan', pattern: '^ping( +-\\w+)*\\s+kelp\\.market\\s*$' },
          { kind: 'outputMatches', pattern: '0% packet loss' },
        ),
      }),
    ],
    solution: ['nslookup weather.island', 'cat /etc/hosts', 'echo "10.0.0.41 kelp.market" | sudo tee -a /etc/hosts', 'ping kelp.market'],
  },

  'ch9.m3': {
    label: 'practice: name the garden',
    story: [
      'Another slip of paper: the garden gate sits at 10.0.0.33. The harbor master wants it callable by one word: garden.',
    ],
    briefing: [
      'YOUR GOAL: /etc/hosts must carry 10.0.0.33 garden, and ping garden must answer with 0% packet loss.',
    ],
    goal: {
      text: '/etc/hosts maps garden to 10.0.0.33, and ping garden answers with 0% packet loss.',
      check: all(
        { kind: 'fileContains', path: '/etc/hosts', pattern: '10\\.0\\.0\\.33\\s+garden' },
        { kind: 'cmdRan', pattern: '^ping( +-\\w+)*\\s+garden\\s*$' },
        { kind: 'outputMatches', pattern: '0% packet loss' },
      ),
      hints: {
        idea: 'One line into the local phone book, then call the name.',
        tool: 'echo | sudo tee -a /etc/hosts, then ping.',
        example: 'echo "10.0.0.33 garden" | sudo tee -a /etc/hosts   then:   ping garden',
        solution: 'echo "10.0.0.33 garden" | sudo tee -a /etc/hosts  then:  ping garden',
      },
    },
    solution: ['echo "10.0.0.33 garden" | sudo tee -a /etc/hosts', 'ping garden'],
  },

  // ---- course 2 · ch10 The Remote Rope --------------------------------------

  'ch10.m1': {
    label: 'practice: a different far shore',
    steps: [
      g({
        id: 'p1',
        text: 'ssh to the island website\'s machine and ask its name. Type:',
        cmd: 'ssh tako@takoshell.io hostname',
        teach: 'Same rope, different dock: takoshell.io resolves through the island DNS zone this time. Everything after USER@HOST happens over there.',
        expect: 'takoshell',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s+hostname\\s*$' },
          { kind: 'outputMatches', pattern: '^takoshell$' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Ask how long it has been up. Type:',
        cmd: 'ssh tako@takoshell.io uptime',
        teach: 'uptime is the classic "is this box healthy and awake?" question — load averages and all, straight from the far machine.',
        expect: 'a time, an up-count, and load average: numbers',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s+uptime\\s*$' },
          { kind: 'outputMatches', pattern: 'load average' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Check the far disk. Type:',
        cmd: 'ssh tako@takoshell.io df -h',
        teach: 'df -h through ssh reports THEIR disk, not yours. Remote disk checks are half of all homelab peace of mind.',
        expect: '/dev/vda1 with a Use% column',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s+df\\s+-h\\s*$' },
          { kind: 'outputMatches', pattern: '/dev/vda1' },
        ),
      }),
      g({
        id: 'p4',
        text: 'And confirm who you are over there. Type:',
        cmd: 'ssh tako@takoshell.io whoami',
        teach: 'whoami through the rope answers with the user you logged in as — your very first command, now with a passport.',
        expect: 'tako',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s+whoami\\s*$' },
          { kind: 'outputMatches', pattern: '^tako$' },
        ),
      }),
    ],
    solution: ['ssh tako@takoshell.io hostname', 'ssh tako@takoshell.io uptime', 'ssh tako@takoshell.io df -h', 'ssh tako@takoshell.io whoami'],
  },

  'ch10.m2': {
    label: 'practice: a second key, a second lock',
    steps: [
      g({
        id: 'p1',
        text: 'Forge the older classic key type this time. Type:',
        cmd: 'ssh-keygen -t rsa',
        teach: 'rsa is the long-standing key type — older servers still ask for it. The pair lands in ~/.ssh just like the ed25519 one.',
        expect: 'Your identification has been saved in ~/.ssh/id_rsa',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh-keygen\\s+-t\\s+rsa\\s*$' },
          { kind: 'fileExists', path: '/home/tako/.ssh/id_rsa.pub', fileKind: 'file' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Admire the public half. Type:',
        cmd: 'cat ~/.ssh/id_rsa.pub',
        teach: 'The .pub line starts ssh-rsa — same guest-list idea, different key family.',
        expect: 'one line starting with ssh-rsa AAAA…',
        check: all(
          { kind: 'cmdRan', pattern: '^cat( +-\\w+)*\\s+~?/?\\.ssh/id_rsa\\.pub\\s*$' },
          { kind: 'outputMatches', pattern: 'ssh-rsa' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Put it on the website\'s server. Type:',
        cmd: 'ssh-copy-id tako@takoshell.io',
        teach: 'One command appends your public key to their authorized_keys — the guest list grows by one name: yours.',
        expect: 'Number of key(s) added: 1',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh-copy-id\\s+tako@takoshell\\.io\\s*$' },
          { kind: 'outputMatches', pattern: 'Number of key\\(s\\) added' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Walk in like a regular. Type:',
        cmd: 'ssh tako@takoshell.io',
        teach: 'The banner now names YOU as key-authenticated. Two servers, two locks, one private key — that is the whole trick of ssh.',
        expect: 'the welcome banner — authenticated with YOUR key',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s*$' },
          { kind: 'outputMatches', pattern: 'authenticated with YOUR key' },
        ),
      }),
    ],
    solution: ['ssh-keygen -t rsa', 'cat ~/.ssh/id_rsa.pub', 'ssh-copy-id tako@takoshell.io', 'ssh tako@takoshell.io'],
  },

  'ch10.m3': {
    label: 'practice: cargo run',
    steps: [
      g({
        id: 'p1',
        text: 'Pack a different crate. Type:',
        cmd: 'echo "cargo list: 3 crates of ink" > cargo.txt',
        teach: 'Redirect makes the file; scp will make it somebody else\'s file.',
        expect: '(silence)',
        check: all(
          { kind: 'cmdRan', pattern: '^echo\\s+.+\\s*>\\s*cargo\\.txt\\s*$' },
          { kind: 'fileContains', path: '/home/tako/cargo.txt', pattern: 'cargo' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Ship it to the website\'s machine. Type:',
        cmd: 'scp cargo.txt tako@takoshell.io:~/',
        teach: 'The colon says "far side". Everything before it is the login, everything after it is the path over there.',
        expect: 'cargo.txt  100% … 00:00',
        check: all(
          { kind: 'cmdRan', pattern: '^scp\\s+cargo\\.txt\\s+tako@takoshell\\.io:\\S*\\s*$' },
          { kind: 'outputMatches', pattern: '100%' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Unpack it from afar. Type:',
        cmd: 'ssh tako@takoshell.io cat cargo.txt',
        teach: 'ssh + cat proves the cargo exists over there — trust output, not hope.',
        expect: 'cargo list: 3 crates of ink',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s+cat\\s+cargo\\.txt\\s*$' },
          { kind: 'outputMatches', pattern: 'crates of ink' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Bring a copy home under a new name. Type:',
        cmd: 'scp tako@takoshell.io:~/cargo.txt ./back_home.txt',
        teach: 'Remote source, local destination: the pull direction. Backups are this, on a timer.',
        expect: 'cargo.txt  100% … and back_home.txt appears',
        check: all(
          { kind: 'cmdRan', pattern: '^scp\\s+tako@takoshell\\.io:\\S*cargo\\.txt\\s+\\./?\\S*\\s*$' },
          { kind: 'fileContains', path: '/home/tako/back_home.txt', pattern: 'crates of ink' },
        ),
      }),
    ],
    solution: ['echo "cargo list: 3 crates of ink" > cargo.txt', 'scp cargo.txt tako@takoshell.io:~/', 'ssh tako@takoshell.io cat cargo.txt', 'scp tako@takoshell.io:~/cargo.txt ./back_home.txt'],
  },

  'ch10.m4': {
    label: 'practice: hide the scroll',
    story: [
      'This time it is an old scroll with ink only the moon pool reveals. Same keeper, same rule: copies live on OTHER machines.',
    ],
    briefing: [
      'YOUR GOAL: read scroll.txt FROM homelab with ssh, so the line SECRET-INK appears in your terminal.',
    ],
    seed: {
      'scroll.txt': 'SECRET-INK: meet me at the moon pool, bring snacks\n',
    },
    goal: {
      text: 'ssh tako@homelab cat scroll.txt prints the line with SECRET-INK.',
      check: all(
        { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+cat\\s+scroll\\.txt\\s*$' },
        { kind: 'outputMatches', pattern: 'SECRET-INK' },
      ),
      hints: {
        idea: 'Ship the scroll, then read it from the far side.',
        tool: 'scp scroll.txt tako@homelab:~/  then  ssh tako@homelab cat scroll.txt',
        example: 'if the far cat says No such file or directory, the ship has not sailed',
        solution: 'scp scroll.txt tako@homelab:~/  then:  ssh tako@homelab cat scroll.txt',
      },
    },
    solution: ['scp scroll.txt tako@homelab:~/', 'ssh tako@homelab cat scroll.txt'],
  },

  // ---- course 2 · ch11 Guarding the Reef ------------------------------------

  'ch11.m1': {
    label: 'practice: doors first, walls second',
    steps: [
      g({
        id: 'p1',
        text: 'One door, filtered. Type:',
        cmd: 'ss -tln | grep 80',
        teach: 'ss lists the doors, the | pipe hands the list to grep, grep keeps only what matches — three tools, one line, security work.',
        expect: 'the single LISTEN line for 0.0.0.0:80',
        check: all(
          { kind: 'cmdRan', pattern: '^ss( +-[tulnp]+)*\\s*\\|\\s*grep\\s+80\\s*$' },
          { kind: 'outputMatches', pattern: ':80' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Raise the walls first this time. Type:',
        cmd: 'sudo ufw enable',
        teach: 'Same switch as the lesson — from inactive to default-deny-incoming. Order with allow-rules is up to you; the rules remember.',
        expect: 'the y/n note, then: Firewall is active and enabled on system startup',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+enable\\s*$' },
          { kind: 'fwEnabled', enabled: true },
        ),
      }),
      g({
        id: 'p3',
        text: 'Read the walls you raised. Type:',
        cmd: 'sudo ufw status verbose',
        teach: 'verbose is the readback habit: active, default policy, and every rule you have made.',
        expect: 'Status: active and the Default: deny (incoming) line',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s+verbose\\s*$' },
          { kind: 'outputMatches', pattern: 'Default: deny \\(incoming\\)' },
        ),
      }),
    ],
    solution: ['ss -tln | grep 80', 'sudo ufw enable', 'sudo ufw status verbose'],
  },

  'ch11.m2': {
    label: 'practice: a different shop, different doors',
    steps: [
      g({
        id: 'p1',
        text: 'Open the encrypted web door (https lives here). Type:',
        cmd: 'sudo ufw allow 443/tcp',
        teach: '443 tcp is https — the padlock door of the web. Same rule shape as 80, new number.',
        expect: 'Rule added',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+allow\\s+(443/tcp|443)\\s*$' },
          { kind: 'fwRule', pattern: 'allow 443/tcp' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Explicitly refuse the ftp attic. Type:',
        cmd: 'sudo ufw deny 21/tcp',
        teach: '21 is ftp — file transfer from 1971, also unencrypted, also still rattled by bots. deny closes it loudly.',
        expect: 'Rule added',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+deny\\s+(21/tcp|21)\\s*$' },
          { kind: 'fwRule', pattern: 'deny 21/tcp' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Read the rulebook back. Type:',
        cmd: 'sudo ufw status numbered',
        teach: 'numbered indexes rules — and shows the [N] handle you would use for ufw delete N later.',
        expect: 'a numbered list including 443/tcp ALLOW and 21/tcp DENY',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s+numbered\\s*$' },
          { kind: 'outputMatches', pattern: '443/tcp' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Change your mind about the attic — remove that rule. Type:',
        cmd: 'sudo ufw delete deny 21/tcp',
        teach: 'delete takes the rule name as you wrote it. Rules are cheap and reversible — read, change, read again.',
        expect: 'Rule deleted',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+delete\\s+deny\\s+(21/tcp|21)\\s*$' },
          { kind: 'outputMatches', pattern: 'Rule deleted' },
        ),
      }),
    ],
    solution: ['sudo ufw allow 443/tcp', 'sudo ufw deny 21/tcp', 'sudo ufw status numbered', 'sudo ufw delete deny 21/tcp'],
  },

  'ch11.m3': {
    label: 'practice: a quieter night, same instincts',
    absoluteSeed: {
      '/var/log/auth.log':
        'Jan 03 04:02:09 takoshell sshd[5101]: Failed password for tako from 192.0.2.44 port 44301 ssh2\nJan 03 04:02:12 takoshell sshd[5101]: Failed password for tako from 192.0.2.44 port 44303 ssh2\nJan 03 04:02:15 takoshell sshd[5102]: Failed password for invalid user oracle from 192.0.2.44 port 44305 ssh2\nJan 03 04:02:18 takoshell sshd[5102]: Failed password for invalid user guest from 192.0.2.44 port 44307 ssh2\nJan 03 04:05:44 takoshell sshd[5103]: Accepted password for tako from 10.0.0.15 port 44320 ssh2\n',
    },
    steps: [
      g({
        id: 'p1',
        text: 'Pull the failures again — a different night, same shape. Type:',
        cmd: 'sudo grep "Failed password" /var/log/auth.log',
        teach: 'The pipeline never changes: sudo to read, grep for the event class. New log, same reflex.',
        expect: 'four Failed password lines, all from one address',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+grep\\s+"Failed password"\\s+/var/log/auth\\.log\\s*$' },
          { kind: 'outputMatches', pattern: 'Failed password' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Reduce it to one number. Type:',
        cmd: 'sudo grep "Failed password" /var/log/auth.log | wc -l',
        teach: 'The count is what you would quote in an incident note: "4 failures in 9 seconds."',
        expect: '4',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+grep\\s+"Failed password"\\s+/var/log/auth\\.log\\s*\\|\\s*wc\\s+-l\\s*$' },
          { kind: 'outputMatches', pattern: '^\\s*4$' },
        ),
      }),
      g({
        id: 'p3',
        text: 'And check whether anyone DID get in. Type:',
        cmd: 'sudo grep "Accepted password" /var/log/auth.log',
        teach: 'Failures are noise until compared with successes. One Accepted line from YOUR address = the all-clear. This two-grep audit is the whole nightly ritual.',
        expect: 'the Accepted password line — from 10.0.0.15 (you)',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+grep\\s+"Accepted password"\\s+/var/log/auth\\.log\\s*$' },
          { kind: 'outputMatches', pattern: 'Accepted password' },
        ),
      }),
    ],
    solution: ['sudo grep "Failed password" /var/log/auth.log', 'sudo grep "Failed password" /var/log/auth.log | wc -l', 'sudo grep "Accepted password" /var/log/auth.log'],
  },

  'ch11.m4': {
    label: 'practice: bounce the night visitor',
    story: [
      'The practice log fingered 192.0.2.44 — four guesses, then silence. The harbor master wants the whole address gone.',
    ],
    briefing: [
      'YOUR GOAL: ufw active AND a rule denying everything from 192.0.2.44.',
    ],
    absoluteSeed: {
      '/var/log/auth.log':
        'Jan 03 04:02:09 takoshell sshd[5101]: Failed password for tako from 192.0.2.44 port 44301 ssh2\nJan 03 04:02:12 takoshell sshd[5101]: Failed password for tako from 192.0.2.44 port 44303 ssh2\nJan 03 04:02:15 takoshell sshd[5102]: Failed password for invalid user oracle from 192.0.2.44 port 44305 ssh2\nJan 03 04:02:18 takoshell sshd[5102]: Failed password for invalid user guest from 192.0.2.44 port 44307 ssh2\nJan 03 04:05:44 takoshell sshd[5103]: Accepted password for tako from 10.0.0.15 port 44320 ssh2\n',
    },
    goal: {
      text: 'ufw is enabled AND carries a rule denying all traffic from 192.0.2.44.',
      check: all(
        { kind: 'fwEnabled', enabled: true },
        { kind: 'fwRule', pattern: 'deny from 192\\.0\\.2\\.44' },
      ),
      hints: {
        idea: 'Two facts at once: firewall on, address banned.',
        tool: 'sudo ufw enable  ·  sudo ufw deny from 192.0.2.44',
        example: 'sudo ufw status shows the DENY IN line for the address once you are done',
        solution: 'sudo ufw enable  then:  sudo ufw deny from 192.0.2.44',
      },
    },
    solution: ['sudo ufw enable', 'sudo ufw deny from 192.0.2.44'],
  },

  // ---- course 2 · ch12 Tako's Homelab ---------------------------------------

  'ch12.m1': {
    label: 'practice: name a different crate',
    steps: [
      g({
        id: 'p1',
        text: 'Papers first. Type:',
        cmd: 'hostnamectl',
        teach: 'The identity card — read it on any box before you touch anything.',
        expect: 'Static hostname: takoshell (the fresh box still has its factory name)',
        check: all(
          { kind: 'cmdRan', pattern: '^hostnamectl(\\s+status)?\\s*$' },
          { kind: 'outputMatches', pattern: 'Static hostname: takoshell' },
        ),
      }),
      g({
        id: 'p2',
        text: 'This crate will watch the dock. Name it dockbox. Type:',
        cmd: 'sudo hostnamectl set-hostname dockbox',
        teach: 'Same rename, different name — the point is the reflex, not the word.',
        expect: '(silence — the prompt says tako@dockbox now)',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+hostnamectl\\s+set-hostname\\s+dockbox\\s*$' },
          { kind: 'hostnameIs', name: 'dockbox' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Prove the file changed. Type:',
        cmd: 'cat /etc/hostname',
        teach: 'hostnamectl rewrote /etc/hostname — one word in a file, and the machine becomes someone new.',
        expect: 'dockbox',
        check: all(
          { kind: 'cmdRan', pattern: '^cat( +-\\w+)*\\s+/etc/hostname\\s*$' },
          { kind: 'outputMatches', pattern: '^dockbox$' },
        ),
      }),
    ],
    solution: ['hostnamectl', 'sudo hostnamectl set-hostname dockbox', 'cat /etc/hostname'],
  },

  'ch12.m2': {
    label: 'practice: commission, then verify',
    steps: [
      g({
        id: 'p1',
        text: 'Catalog refresh. Type:',
        cmd: 'sudo apt update',
        teach: 'The ritual stands: fresh catalog before any install.',
        expect: 'Hit: lines and "All packages are up to date."',
        check: { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+update\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Install the door program again. Type:',
        cmd: 'sudo apt install openssh-server',
        teach: 'Same package, same effect: sshd listens, this box accepts logins.',
        expect: 'Setting up openssh-server…',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+openssh-server\\s*$' },
          { kind: 'pkgInstalled', name: 'openssh-server' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Verify the door before any firewall talk. Type:',
        cmd: 'ss -tln',
        teach: 'Owners verify with their own eyes: port 22 LISTENING means the door physically exists.',
        expect: '0.0.0.0:22 in the table',
        check: all(
          { kind: 'cmdRan', pattern: '^ss( +-[tulnp]+)*\\s*$' },
          { kind: 'outputMatches', pattern: ':22' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Now allow it by port number instead of profile. Type:',
        cmd: 'sudo ufw allow 22/tcp',
        teach: 'allow OpenSSH and allow 22/tcp land the same rule — the profile is just a friendlier spelling.',
        expect: 'Rule added',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+allow\\s+(22/tcp|22|OpenSSH)\\s*$' },
          { kind: 'fwRule', pattern: 'allow 22/tcp' },
        ),
      }),
    ],
    solution: ['sudo apt update', 'sudo apt install openssh-server', 'ss -tln', 'sudo ufw allow 22/tcp'],
  },

  'ch12.m3': {
    label: 'practice: the second crate, the same five checks',
    story: [
      'A second crate rolls in — smaller, quieter, meant for the garden. Same checklist, different name and a different rattler in the log.',
    ],
    briefing: [
      'YOUR GOAL: name it lab · install openssh-server · allow OpenSSH · enable ufw · deny the rattler you find in /var/log/auth.log · then ssh tako@localhost hostname prints lab.',
    ],
    seed: {
      '.checklist.txt':
        '~ The Fresh Box Checklist (garden edition) ~\nName it lab · install openssh-server · allow OpenSSH · enable ufw ·\nban the rattler from /var/log/auth.log · prove with: ssh tako@localhost hostname\n',
    },
    absoluteSeed: {
      '/var/log/auth.log':
        'Feb 08 01:12:31 takoshell sshd[6101]: Failed password for tako from 192.0.2.9 port 31001 ssh2\nFeb 08 01:12:34 takoshell sshd[6101]: Failed password for invalid user admin from 192.0.2.9 port 31003 ssh2\nFeb 08 01:12:37 takoshell sshd[6102]: Failed password for root from 192.0.2.9 port 31005 ssh2\nFeb 08 01:15:02 takoshell sshd[6103]: Accepted password for tako from 10.0.0.15 port 31020 ssh2\n',
    },
    goal: {
      text: 'hostname is lab · openssh-server installed · ufw enabled with OpenSSH allowed · the rattler 192.0.2.9 denied · ssh tako@localhost hostname prints lab.',
      check: all(
        { kind: 'hostnameIs', name: 'lab' },
        { kind: 'pkgInstalled', name: 'openssh-server' },
        { kind: 'fwEnabled', enabled: true },
        { kind: 'fwRule', pattern: 'allow 22/tcp' },
        { kind: 'fwRule', pattern: 'deny from 192\\.0\\.2\\.9' },
        { kind: 'cmdRan', pattern: '^ssh\\s+tako@localhost\\s+hostname\\s*$' },
        { kind: 'outputMatches', pattern: '^lab$' },
      ),
      hints: {
        idea: 'Five checks, one proof — the same order every single time.',
        tool: 'hostnamectl · apt install · ufw allow · ufw enable · ufw deny from · ssh localhost',
        example: 'grep "Failed password" /var/log/auth.log finds the rattler address first',
        solution:
          'sudo hostnamectl set-hostname lab  ·  sudo apt install openssh-server  ·  sudo ufw allow OpenSSH  ·  sudo ufw enable  ·  sudo ufw deny from 192.0.2.9  ·  ssh tako@localhost hostname',
      },
    },
    solution: [
      'sudo hostnamectl set-hostname lab',
      'sudo apt install openssh-server',
      'sudo ufw allow OpenSSH',
      'sudo ufw enable',
      'sudo ufw deny from 192.0.2.9',
      'ssh tako@localhost hostname',
    ],
  },

  // ---- course 2 · ch13 Deeper Waters ----------------------------------------

  'ch13.m1': {
    label: 'practice: reading the neighborhood again',
    steps: [
      g({
        id: 'p1',
        text: 'The brief table, first. Type:',
        cmd: 'ip -br a',
        teach: 'One line per plug: name, state, address. The fast look before anything else.',
        expect: 'lo 127.0.0.1/8 · eth0 UP 10.0.0.15/24 · docker0 DOWN',
        check: all(
          { kind: 'cmdRan', pattern: '^ip\\s+-b(r|rief)?\\s+a\\s*$' },
          { kind: 'outputMatches', pattern: '10\\.0\\.0\\.15' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Ring the neighbor twice, not forever. Type:',
        cmd: 'ping -c 2 homelab',
        teach: '-c 2 = two rings then stop — the script-friendly ping shape.',
        expect: 'two replies, 2 transmitted, 2 received',
        check: all(
          { kind: 'cmdRan', pattern: '^ping\\s+-c+\\s*\\d+\\s+(.*/)?homelab\\s*$' },
          { kind: 'outputMatches', pattern: '2 packet[s]? transmitted' },
        ),
      }),
      g({
        id: 'p3',
        text: 'And check your own street still stands — the gateway. Type:',
        cmd: 'ping -c 1 10.0.0.1',
        teach: 'The gateway is the router: the front door of the 10.0.0.x neighborhood. Gateway answers = your LAN is fine.',
        expect: 'one reply from 10.0.0.1',
        check: all(
          { kind: 'cmdRan', pattern: '^ping\\s+-c+\\s*\\d+\\s+10\\.0\\.0\\.1\\s*$' },
          { kind: 'outputMatches', pattern: '0% packet loss' },
        ),
      }),
    ],
    solution: ['ip -br a', 'ping -c 2 homelab', 'ping -c 1 10.0.0.1'],
  },

  'ch13.m2': {
    label: 'practice: another road to walk',
    steps: [
      g({
        id: 'p1',
        text: 'Walk the road to the weather station. Type:',
        cmd: 'traceroute weather.island',
        teach: 'Same trail-walking, different destination: hop 1 is always your router.',
        expect: '3 hops, first the gateway 10.0.0.1, ending at weather.island',
        check: all(
          { kind: 'cmdRan', pattern: '^traceroute\\s+(.*/)?weather\\.island\\s*$' },
          { kind: 'outputMatches', pattern: '10\\.0\\.0\\.1' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Time the road with three rings. Type:',
        cmd: 'ping -c 3 weather.island',
        teach: 'traceroute shows the road; ping times it — jumpiness means the road, not the destination.',
        expect: '3 replies, 3 transmitted, 3 received',
        check: all(
          { kind: 'cmdRan', pattern: '^ping\\s+-c+\\s*\\d+\\s+(.*/)?weather\\.island\\s*$' },
          { kind: 'outputMatches', pattern: '3 packet[s]? transmitted' },
        ),
      }),
      g({
        id: 'p3',
        text: 'And compare the short hop next door. Type:',
        cmd: 'traceroute homelab',
        teach: 'Neighbor trips cross the same first hop — every journey starts at the gateway.',
        expect: '3 hops ending at homelab',
        check: all(
          { kind: 'cmdRan', pattern: '^traceroute\\s+(.*/)?homelab\\s*$' },
          { kind: 'outputMatches', pattern: 'homelab' },
        ),
      }),
    ],
    solution: ['traceroute weather.island', 'ping -c 3 weather.island', 'traceroute homelab'],
  },

  'ch13.m3': {
    label: 'practice: more cards from the catalog',
    steps: [
      g({
        id: 'p1',
        text: 'Read the A record of the weather station. Type:',
        cmd: 'dig weather.island',
        teach: 'The plain dig: QUESTION, ANSWER SECTION (the A record), and the server that replied.',
        expect: 'weather.island. IN A 10.0.0.4',
        check: all(
          { kind: 'cmdRan', pattern: '^dig\\s+(.*/)?weather\\.island\\s*$' },
          { kind: 'outputMatches', pattern: 'IN\\s+A\\t10\\.0\\.0\\.4' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Resolve the island mail machine by name. Type:',
        cmd: 'dig mail.takoshell.io',
        teach: 'The MX record pointed at mail.takoshell.io — and that name has its own A record. Catalogs all the way down.',
        expect: 'mail.takoshell.io. IN A 10.0.0.11',
        check: all(
          { kind: 'cmdRan', pattern: '^dig\\s+(.*/)?mail\\.takoshell\\.io\\s*$' },
          { kind: 'outputMatches', pattern: '10\\.0\\.0\\.11' },
        ),
      }),
      g({
        id: 'p3',
        text: 'And name the server that answers all of this. Type:',
        cmd: 'cat /etc/resolv.conf',
        teach: 'resolv.conf: the note saying which DNS server your machine trusts. Wrong file, wrong answers everywhere.',
        expect: 'the nameserver line (10.0.0.2)',
        check: all(
          { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +/etc/resolv\\.conf\\s*$' },
          { kind: 'outputMatches', pattern: 'nameserver' },
        ),
      }),
    ],
    solution: ['dig weather.island', 'dig mail.takoshell.io', 'cat /etc/resolv.conf'],
  },

  'ch13.m4': {
    label: 'practice: pin the garden gate',
    story: [
      'The garden camera drifts too: every reboot, a new address. The harbor master wants it pinned at 10.0.0.60/24 (gateway 10.0.0.1) in /etc/netplan/98-garden.yaml.',
    ],
    briefing: [
      'YOUR GOAL: the yaml sets 10.0.0.60/24 with gateway 10.0.0.1, then sudo netplan apply.',
    ],
    goal: {
      text: '/etc/netplan/98-garden.yaml sets 10.0.0.60/24 with gateway 10.0.0.1, and the config has been applied.',
      check: all(
        { kind: 'fileContains', path: '/etc/netplan/98-garden.yaml', pattern: '10\\.0\\.0\\.60/24' },
        { kind: 'fileContains', path: '/etc/netplan/98-garden.yaml', pattern: '10\\.0\\.0\\.1' },
        { kind: 'cmdRan', pattern: '^sudo\\s+netplan\\s+apply\\s*$' },
      ),
      hints: {
        idea: 'Same yaml shape as the lesson, new file and numbers — then apply.',
        tool: 'echo -e with \\n newlines, piped through sudo tee into /etc/netplan/98-garden.yaml, then sudo netplan apply',
        example: 'echo -e "network:\\n  ethernets:\\n    eth0:\\n      addresses: [10.0.0.60/24]\\n      routes:\\n        - to: default\\n          via: 10.0.0.1" | sudo tee /etc/netplan/98-garden.yaml',
        solution:
          'echo -e "network:\\n  ethernets:\\n    eth0:\\n      addresses: [10.0.0.60/24]\\n      routes:\\n        - to: default\\n          via: 10.0.0.1" | sudo tee /etc/netplan/98-garden.yaml  then:  sudo netplan apply',
      },
    },
    solution: [
      'echo -e "network:\\n  ethernets:\\n    eth0:\\n      addresses: [10.0.0.60/24]\\n      routes:\\n        - to: default\\n          via: 10.0.0.1" | sudo tee /etc/netplan/98-garden.yaml',
      'sudo netplan apply',
    ],
  },

  // ---- course 2 · ch14 The Long Rope ----------------------------------------

  'ch14.m1': {
    label: 'practice: another nickname to dial',
    steps: [
      g({
        id: 'p0',
        text: 'Fresh box — ssh\'s folder comes first. Type:',
        cmd: 'mkdir -p ~/.ssh',
        teach: '-p keeps it quiet if it already exists. Keys, known hosts and the address book all live here.',
        expect: '(silence)',
        check: { kind: 'fileExists', path: '/home/tako/.ssh', fileKind: 'dir' },
      }),
      g({
        id: 'p1',
        text: 'Open the address book. Type:',
        cmd: 'nano ~/.ssh/config',
        teach: 'Your per-user ssh settings — no sudo, it lives next to your keys.',
        expect: 'nano opens the (empty) config',
        check: { kind: 'cmdRan', pattern: '^nano\\s+~?/?\\.ssh/config\\s*$' },
      }),
      g({
        id: 'p2',
        text: 'Add a dock entry — these three lines, then save & exit:',
        cmd: 'Host dock   /   HostName 10.0.0.7   /   User tako',
        teach: 'Host names the alias; HostName is the real address; User is who you log in as.',
        expect: 'back at the prompt',
        note: 'Three lines:  Host dock  /  HostName 10.0.0.7  /  User tako',
        check: all(
          { kind: 'fileContains', path: '/home/tako/.ssh/config', pattern: 'Host\\s+dock' },
          { kind: 'fileContains', path: '/home/tako/.ssh/config', pattern: 'HostName\\s+10\\.0\\.0\\.7' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Dial by nickname. Type:',
        cmd: 'ssh dock hostname',
        teach: 'ssh expands dock → tako@10.0.0.7 automatically. One word, whole journey.',
        expect: 'homelab',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+dock\\s+hostname\\s*$' },
          { kind: 'outputMatches', pattern: '^homelab$' },
        ),
      }),
    ],
    solution: [
      'mkdir -p ~/.ssh',
      'nano ~/.ssh/config',
      "echo 'Host dock' > ~/.ssh/config",
      "echo '  HostName 10.0.0.7' >> ~/.ssh/config",
      "echo '  User tako' >> ~/.ssh/config",
      'ssh dock hostname',
    ],
  },

  'ch14.m2': {
    label: 'practice: a barge run to the web dock',
    steps: [
      g({
        id: 'p1',
        text: 'Pack a different crate. Type:',
        cmd: 'echo "cargo: spare sails, one lantern" > cargo.txt',
        teach: 'The > one-line file maker again — today it is the cargo rsync will carry.',
        expect: '(silence)',
        check: all(
          { kind: 'cmdRan', pattern: '^echo\\s+.+\\s*>\\s*cargo\\.txt\\s*$' },
          { kind: 'fileContains', path: '/home/tako/cargo.txt', pattern: 'cargo' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Barge it to the website machine. Type:',
        cmd: 'rsync cargo.txt tako@takoshell.io:~/',
        teach: 'rsync speaks to any ssh target — the colon says "far side" just like scp.',
        expect: 'sending incremental file list / cargo.txt',
        check: all(
          { kind: 'cmdRan', pattern: '^rsync\\s+cargo\\.txt\\s+tako@takoshell\\.io:\\S*\\s*$' },
          { kind: 'outputMatches', pattern: 'cargo\\.txt' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Run it again — the barge says no. Type:',
        cmd: 'rsync cargo.txt tako@takoshell.io:~/',
        teach: 'Contents match, so rsync sends nothing — the dedup superpower in action.',
        expect: 'a nothing-new line',
        check: all(
          { kind: 'cmdRan', pattern: '^rsync\\s+cargo\\.txt\\s+tako@takoshell\\.io:\\S*\\s*$' },
          { kind: 'outputMatches', pattern: 'nothing new' },
        ),
      }),
    ],
    solution: [
      'echo "cargo: spare sails, one lantern" > cargo.txt',
      'rsync cargo.txt tako@takoshell.io:~/',
      'rsync cargo.txt tako@takoshell.io:~/',
    ],
  },

  'ch14.m3': {
    label: 'practice: a tunnel to the gazette',
    steps: [
      g({
        id: 'p1',
        text: 'Dig a tunnel to the website machine on port 9090. Type:',
        cmd: 'ssh -L 9090:localhost:80 tako@takoshell.io',
        teach: 'Same -L shape: local 9090 → takoshell.io\'s port 80. The island keeps the tunnel up.',
        expect: 'tunnel up: localhost:9090 → takoshell:80',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+-L\\s+\\d+:[^:]+:\\d+\\s+\\S+@\\S+\\s*$' },
          { kind: 'outputMatches', pattern: 'tunnel up' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Walk through it. Type:',
        cmd: 'curl localhost:9090',
        teach: 'Your port 9090 is now a window onto the far web server — same magic, different door.',
        expect: 'the island gazette, served through the pipe',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+localhost:9090/?\\s*$' },
          { kind: 'outputMatches', pattern: 'gazette' },
        ),
      }),
    ],
    solution: ['ssh -L 9090:localhost:80 tako@takoshell.io', 'curl localhost:9090'],
  },

  'ch14.m4': {
    label: 'practice: the web dock was rebuilt too',
    story: [
      'The website machine was rebuilt the same night — new host key, and your known_hosts still remembers the old one.',
    ],
    briefing: [
      'YOUR GOAL: forget the stale key for takoshell.io, then reconnect and see the welcome banner.',
    ],
    absoluteSeed: { '/home/tako/.ssh/known_hosts': 'takoshell.io ssh-ed25519 SHA256:STALEOLDWEBKEY\n' },
    goal: {
      text: 'The stale web key is gone, takoshell.io re-met, and the banner shows.',
      check: all(
        { kind: 'fileNotContains', path: '/home/tako/.ssh/known_hosts', pattern: 'STALEOLDWEBKEY' },
        { kind: 'fileContains', path: '/home/tako/.ssh/known_hosts', pattern: 'SHA256:' },
        { kind: 'cmdRan', pattern: '^ssh\\s+tako@takoshell\\.io\\s*$' },
        { kind: 'outputMatches', pattern: 'Welcome to TakoShell OS' },
      ),
      hints: {
        idea: 'The warning names its own cure: forget the old key, reconnect.',
        tool: 'ssh-keygen -R takoshell.io, then ssh again',
        example: 'ssh → warning → ssh-keygen -R takoshell.io → ssh → banner',
        solution: 'ssh tako@takoshell.io (warning)  then:  ssh-keygen -R takoshell.io  then:  ssh tako@takoshell.io',
      },
    },
    solution: ['ssh tako@takoshell.io', 'ssh-keygen -R takoshell.io', 'ssh tako@takoshell.io'],
  },

  // ---- course 2 · ch15 Night Watch ------------------------------------------

  // (a quieter night for the practice log: 3 failures, then a legitimate login)


  'ch15.m1': {
    label: 'practice: hire the dog on a quiet night',
    absoluteSeed: { '/var/log/auth.log': QUIET_LOG },
    steps: [
      g({
        id: 'p1',
        text: 'Install the guard dog. Type:',
        cmd: 'sudo apt install fail2ban',
        teach: 'Same apt move as the lesson — a service, not a toy: it starts watching the log on install.',
        expect: 'Setting up fail2ban…',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+fail2ban\\s*$' },
          { kind: 'pkgInstalled', name: 'fail2ban' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Check the kennel ledger. Type:',
        cmd: 'sudo fail2ban-client status sshd',
        teach: 'The banned list comes straight from the failures it counted in /var/log/auth.log.',
        expect: 'the sshd jail report — the rattler 192.0.2.44 banned',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+fail2ban-client\\s+status\\s+sshd\\s*$' },
          { kind: 'outputMatches', pattern: '192\\.0\\.2\\.44' },
        ),
      }),
      g({
        id: 'p3',
        text: 'One-word health check. Type:',
        cmd: 'systemctl is-active fail2ban',
        teach: 'is-active answers with a bare word — the script-friendly version of status.',
        expect: 'active',
        check: all(
          { kind: 'cmdRan', pattern: '^systemctl\\s+is-active\\s+(fail2ban|fail2ban\\.service)\\s*$' },
          { kind: 'outputMatches', pattern: '^active$' },
        ),
      }),
    ],
    solution: ['sudo apt install fail2ban', 'sudo fail2ban-client status sshd', 'systemctl is-active fail2ban'],
  },

  'ch15.m2': {
    label: 'practice: throttle the web door too',
    steps: [
      g({
        id: 'p1',
        text: 'Allow https first, plainly. Type:',
        cmd: 'sudo ufw allow 443/tcp',
        teach: 'The plain allow you know — in a moment you will replace it with the smarter setting.',
        expect: 'Rule added',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+allow\\s+(443/tcp|443)\\s*$' },
          { kind: 'fwRule', pattern: 'allow 443/tcp' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Now upgrade it to a limit — replaces the plain allow. Type:',
        cmd: 'sudo ufw limit 443/tcp',
        teach: 'limit on the same port replaces allow: polite visitors pass, hammerers get dropped. Same works for your ssh port.',
        expect: 'Rule updated (existing rule matched) or Rule added — and the allow is gone',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+limit\\s+(443/tcp|443)\\s*$' },
          { kind: 'fwRule', pattern: 'limit 443/tcp' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Read the walls. Type:',
        cmd: 'sudo ufw status verbose',
        teach: '443/tcp LIMIT IN — the polite-and-punish-hammerers setting, in writing.',
        expect: '443/tcp LIMIT IN',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s+verbose\\s*$' },
          { kind: 'outputMatches', pattern: 'LIMIT IN' },
        ),
      }),
    ],
    solution: ['sudo ufw allow 443/tcp', 'sudo ufw limit 443/tcp', 'sudo ufw status verbose'],
  },

  'ch15.m3': {
    label: 'practice: patch first, ask later',
    steps: [
      g({
        id: 'p1',
        text: 'Straight to the fixes — no catalog refresh yet. Type:',
        cmd: 'sudo apt upgrade',
        teach: 'It works, but answers from a possibly stale catalog — which is why the lesson runs update first. Feel the difference.',
        expect: 'the upgraded package list',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+upgrade\\s*$' },
          { kind: 'outputMatches', pattern: 'upgraded' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Now refresh the catalog properly. Type:',
        cmd: 'sudo apt update',
        teach: 'update first, upgrade second — the correct order, now that you have felt the difference.',
        expect: 'Hit: lines and "All packages are up to date."',
        check: { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+update\\s*$' },
      }),
      g({
        id: 'p3',
        text: 'And confirm the hull is clean. Type:',
        cmd: 'sudo apt upgrade',
        teach: '0 upgraded = nothing left to fix. Boring is beautiful.',
        expect: '0 upgraded … all packages are up to date',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+upgrade\\s*$' },
          { kind: 'outputMatches', pattern: 'up to date' },
        ),
      }),
    ],
    solution: ['sudo apt upgrade', 'sudo apt update', 'sudo apt upgrade'],
  },

  'ch15.m4': {
    label: 'practice: vitals in a different order',
    steps: [
      g({
        id: 'p1',
        text: 'Lungs first this time. Type:',
        cmd: 'free -h',
        teach: 'available is the column that matters — what programs can still claim.',
        expect: 'Mem: 3.8Gi total … 2.3Gi available',
        check: all(
          { kind: 'cmdRan', pattern: '^free( +-[a-z]+)*\\s*$' },
          { kind: 'outputMatches', pattern: 'Mem:' },
        ),
      }),
      g({
        id: 'p2',
        text: 'The classic killer: disk. Type:',
        cmd: 'df -h',
        teach: 'Above ~85% Use% is an incident forming, not a vibe.',
        expect: '/dev/vda1 at 22%',
        check: all(
          { kind: 'cmdRan', pattern: '^df( +-[a-z]+)*\\s*$' },
          { kind: 'outputMatches', pattern: 'Use%' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Pulse last. Type:',
        cmd: 'uptime',
        teach: 'Load average near the core count or below — the island idles at 0.10.',
        expect: 'up 3 days … load average: 0.10, 0.08, 0.02',
        check: all(
          { kind: 'cmdRan', pattern: '^uptime\\s*$' },
          { kind: 'outputMatches', pattern: 'load average' },
        ),
      }),
    ],
    solution: ['free -h', 'df -h', 'uptime'],
  },

  // ---- course 2 · ch16 First Services ---------------------------------------

  'ch16.m1': {
    label: 'practice: the same server, sharper eyes',
    steps: [
      g({
        id: 'p1',
        text: 'Install the web server again. Type:',
        cmd: 'sudo apt install nginx',
        teach: 'Install = service starts + placeholder page lands in /var/www/html.',
        expect: 'Setting up nginx…',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+nginx\\s*$' },
          { kind: 'pkgInstalled', name: 'nginx' },
        ),
      }),
      g({
        id: 'p2',
        text: 'One-word alive check. Type:',
        cmd: 'systemctl is-active nginx',
        teach: 'The script-friendly health check: a bare active or inactive.',
        expect: 'active',
        check: all(
          { kind: 'cmdRan', pattern: '^systemctl\\s+is-active\\s+(nginx|nginx\\.service)\\s*$' },
          { kind: 'serviceActive', name: 'nginx', active: true },
        ),
      }),
      g({
        id: 'p3',
        text: 'And the visitor\'s view. Type:',
        cmd: 'curl localhost',
        teach: 'Serve → ask yourself → read. The deploy loop in one command.',
        expect: 'Welcome to nginx on the island!',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+localhost/?\\s*$' },
          { kind: 'outputMatches', pattern: 'Welcome to nginx' },
        ),
      }),
    ],
    solution: ['sudo apt install nginx', 'systemctl is-active nginx', 'curl localhost'],
  },

  'ch16.m2': {
    label: 'practice: a quieter page this time',
    steps: [
      g({
        id: 'p0',
        text: 'Fresh box — install the server first. Type:',
        cmd: 'sudo apt install nginx',
        teach: 'Every mission is a fresh island: nginx goes in again, placeholder page and all.',
        expect: 'Setting up nginx…',
        check: all(
          { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+nginx\\s*$' },
          { kind: 'pkgInstalled', name: 'nginx' },
        ),
      }),
      g({
        id: 'p1',
        text: 'See what is served now. Type:',
        cmd: 'cat /var/www/html/index.html',
        teach: 'A web page is a file — cat proves there is no magic.',
        expect: 'the nginx placeholder page',
        check: all(
          { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +/var/www/html/index\\.html\\s*$' },
          { kind: 'outputMatches', pattern: 'Welcome to nginx' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Write the garden-cam page (root folder → sudo tee). Type:',
        cmd: 'echo "<p>the garden cam is live</p>" | sudo tee /var/www/html/index.html',
        teach: 'tee WITHOUT -a replaces the file — a fresh page, not an appended one.',
        expect: 'your line echoed back',
        check: all(
          { kind: 'cmdRan', pattern: '^echo\\s+.+\\|\\s*sudo\\s+tee\\s+/var/www/html/index\\.html\\s*$' },
          { kind: 'fileContains', path: '/var/www/html/index.html', pattern: 'garden cam is live' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Refresh the visitor\'s view. Type:',
        cmd: 'curl localhost',
        teach: 'Edit → serve → verify. No restart needed — nginx serves the file as it is.',
        expect: 'the garden cam is live',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+localhost/?\\s*$' },
          { kind: 'outputMatches', pattern: 'garden cam is live' },
        ),
      }),
    ],
    solution: [
      'sudo apt install nginx',
      'cat /var/www/html/index.html',
      'echo "<p>the garden cam is live</p>" | sudo tee /var/www/html/index.html',
      'curl localhost',
    ],
  },

  'ch16.m3': {
    label: 'practice: a Sunday appointment',
    steps: [
      g({
        id: 'p1',
        text: 'Write the tidy script. Type:',
        cmd: 'echo "echo tidy sweep done" > tidy.sh',
        teach: 'A one-line script — the real one would sweep logs or temp files.',
        expect: '(silence)',
        check: all(
          { kind: 'cmdRan', pattern: '^echo\\s+.+\\s*>\\s*tidy\\.sh\\s*$' },
          { kind: 'fileContains', path: '/home/tako/tidy.sh', pattern: 'tidy sweep' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Executable bit on. Type:',
        cmd: 'chmod +x tidy.sh',
        teach: 'cron runs it as a program, so it needs the x bit.',
        expect: '(silence)',
        check: all(
          { kind: 'cmdRan', pattern: '^chmod\\s+\\+x\\s+tidy\\.sh\\s*$' },
          { kind: 'fileModeIs', path: '/home/tako/tidy.sh', mode: '755' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Schedule it: 4:30 on SUNDAYS. Type:',
        cmd: 'echo "30 4 * * 0 /home/tako/tidy.sh" | crontab -',
        teach: 'The fifth field is weekday: 0 = Sunday. So 30 4 * * 0 = 4:30 AM every Sunday.',
        expect: '(silence — the schedule is installed)',
        check: all(
          { kind: 'cmdRan', pattern: '^echo\\s+.+\\|\\s*crontab\\s+-\\s*$' },
          { kind: 'cronHas', pattern: '30 4 \\* \\* 0 .*/home/tako/tidy\\.sh' },
        ),
      }),
      g({
        id: 'p4',
        text: 'Read the schedule back. Type:',
        cmd: 'crontab -l',
        teach: 'Schedules get read back like firewalls — trust output, not hope.',
        expect: '30 4 * * 0 /home/tako/tidy.sh',
        check: all(
          { kind: 'cmdRan', pattern: '^crontab\\s+-l\\s*$' },
          { kind: 'outputMatches', pattern: '/home/tako/tidy\\.sh' },
        ),
      }),
    ],
    solution: [
      'echo "echo tidy sweep done" > tidy.sh',
      'chmod +x tidy.sh',
      'echo "30 4 * * 0 /home/tako/tidy.sh" | crontab -',
      'crontab -l',
    ],
  },

  'ch16.m4': {
    label: 'practice: padlocks on other doors',
    steps: [
      g({
        id: 'p1',
        text: 'The academy page, plain http. Type:',
        cmd: 'curl http://takoshell.io/academy',
        teach: 'Plain door again — the page arrives unencrypted.',
        expect: 'the academy page with the password of the day',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+http://takoshell\\.io/academy/?\\s*$' },
          { kind: 'outputMatches', pattern: 'honk-honk-42' },
        ),
      }),
      g({
        id: 'p2',
        text: 'The same page through the padlock. Type:',
        cmd: 'curl https://takoshell.io/academy',
        teach: 'https: = same content inside TLS — a stranger on the wifi sees noise, not passwords.',
        expect: 'the same page, encrypted in transit',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+https://takoshell\\.io/academy/?\\s*$' },
          { kind: 'outputMatches', pattern: 'honk-honk-42' },
        ),
      }),
      g({
        id: 'p3',
        text: 'And confirm your own box still lacks the lock. Type:',
        cmd: 'curl https://localhost',
        teach: 'Refused: no certificate installed on the island nginx yet — the gap you now know how to name.',
        expect: 'an error about no TLS configured',
        check: all(
          { kind: 'cmdRan', pattern: '^curl\\s+https://localhost/?\\s*$' },
          { kind: 'outputMatches', pattern: 'no TLS configured' },
        ),
      }),
    ],
    solution: ['curl http://takoshell.io/academy', 'curl https://takoshell.io/academy', 'curl https://localhost'],
  },

  'ch16.m5': {
    label: 'practice: ship the beacon page',
    story: [
      'Night shift: the beacon needs its own page up behind the firewall before the tide turns. Same checklist, new content.',
    ],
    briefing: [
      'YOUR GOAL: nginx installed & running · /var/www/html/index.html contains BEACON · 80/tcp allowed · ufw enabled · curl localhost shows the beacon.',
    ],
    goal: {
      text: 'nginx active · beacon page in place · 80/tcp allowed · ufw enabled · curl localhost prints the beacon.',
      check: all(
        { kind: 'serviceActive', name: 'nginx', active: true },
        { kind: 'pkgInstalled', name: 'nginx' },
        { kind: 'fileContains', path: '/var/www/html/index.html', pattern: 'BEACON' },
        { kind: 'fwRule', pattern: 'allow 80/tcp' },
        { kind: 'fwEnabled', enabled: true },
        { kind: 'cmdRan', pattern: '^curl\\s+localhost/?\\s*$' },
        { kind: 'outputMatches', pattern: 'BEACON' },
      ),
      hints: {
        idea: 'Install, personalize with sudo tee, open the web door, raise the walls, verify.',
        tool: 'sudo apt install nginx · echo … | sudo tee /var/www/html/index.html · sudo ufw allow 80/tcp · sudo ufw enable · curl localhost',
        example: 'echo "<h1>BEACON LIT</h1>" | sudo tee /var/www/html/index.html — then curl localhost',
        solution:
          'sudo apt install nginx  ·  echo "<h1>BEACON LIT</h1>" | sudo tee /var/www/html/index.html  ·  sudo ufw allow 80/tcp  ·  sudo ufw enable  ·  curl localhost',
      },
    },
    solution: [
      'sudo apt install nginx',
      'echo "<h1>BEACON LIT</h1>" | sudo tee /var/www/html/index.html',
      'sudo ufw allow 80/tcp',
      'sudo ufw enable',
      'curl localhost',
    ],
  },
  // ==========================================================================
  // Git & GitHub course (ch17–ch24) — same skills, fresh ledgers.
  // ==========================================================================

  // ---- ch17 The Ledger ----------------------------------------------------

  'ch17.m1': {
    label: 'practice: a different folder, a different first page',
    gitSeed: undefined,
    steps: [
      g({
        id: 'p1',
        text: 'Open a ledger for the galley instead:',
        cmd: 'git init galley-book',
        teach: 'git init turns any fresh folder name into a repository.',
        expect: 'Initialized empty Git repository in /home/tako/galley-book/.git/',
        check: all(
          { kind: 'cmdRan', pattern: '^git init( +[^ ]+)?$' },
          { kind: 'fileExists', path: '/home/tako/galley-book', fileKind: 'dir' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Step in:',
        cmd: 'cd galley-book',
        teach: 'git commands work inside the repository.',
        expect: 'the prompt changes to ~/galley-book',
        check: { kind: 'cwdIs', path: '/home/tako/galley-book' },
      }),
      g({
        id: 'p3',
        text: 'Write its first page:',
        cmd: 'echo "Monday: chowder for forty" > soups.md',
        teach: 'Ordinary files are what git remembers — make one.',
        expect: '(no output)',
        check: { kind: 'fileContains', path: '/home/tako/galley-book/soups.md', pattern: 'chowder for forty' },
      }),
      g({
        id: 'p4',
        text: 'Ask git what it sees, then stage the page:',
        cmd: 'git status   then   git add soups.md',
        teach: 'status shows Untracked; add moves the file into the basket.',
        expect: 'status before: Untracked files · after add: staged, quiet',
        check: { kind: 'gitStagedHas', file: 'soups.md' },
      }),
      g({
        id: 'p5',
        text: 'Seal the snapshot:',
        cmd: 'git commit -m "Monday: chowder day"',
        teach: 'The first commit is the root of your history.',
        expect: '[main (root-commit) xxxx] Monday: chowder day',
        check: all(
          { kind: 'gitCommitHas', msgPattern: 'chowder day', file: 'soups.md' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'git init galley-book',
      'cd galley-book',
      'echo "Monday: chowder for forty" > soups.md',
      'git status',
      'git add soups.md',
      'git commit -m "Monday: chowder day"',
    ],
  },

  'ch17.m2': {
    label: 'practice: a deeper ledger to read',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 4: fog rolls in', files: { 'watch.log': 'hour 1: quiet\nhour 4: fog rolls in\n' } },
        { msg: 'Hour 7: fog lifts', files: { 'watch.log': 'hour 1: quiet\nhour 4: fog rolls in\nhour 7: fog lifts\n' } },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, then read all three entries compactly:',
        cmd: 'cd ship-log   then   git log --oneline',
        teach: 'Newest first. The hour-7 entry sits on top.',
        expect: 'three lines',
        check: all(
          { kind: 'cmdRan', pattern: '^git log --oneline( +-n +\d+)?$' },
          { kind: 'outputMatches', pattern: 'fog lifts' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Append the last hour and commit it:',
        cmd: 'echo "hour 9: Relief. Finally." >> watch.log   then   git add watch.log   then   git commit -m "Hour 9: relief arrives"',
        teach: 'The stage-then-commit dance, third entry in.',
        expect: '[main xxxx] Hour 9: relief arrives',
        check: { kind: 'gitCommitCount', min: 4 },
      }),
      g({
        id: 'p3',
        text: 'Show only the newest entry’s diff:',
        cmd: 'git show HEAD',
        teach: 'git show prints one commit’s message and its +/- diff.',
        expect: '+hour 9: Relief. Finally.',
        check: all(
          { kind: 'cmdRan', pattern: '^git show.*$' },
          { kind: 'outputMatches', pattern: '\+hour 9' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'git log --oneline',
      'echo "hour 9: Relief. Finally." >> watch.log',
      'git add watch.log',
      'git commit -m "Hour 9: relief arrives"',
      'git show HEAD',
    ],
  },

  'ch17.m3': {
    label: 'practice: a different storm',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, then log a squall:',
        cmd: 'cd ship-log   then   echo "hour 3: a squall, brief but rude" >> watch.log',
        teach: 'An unstaged edit — git diff can see it, the basket cannot.',
        expect: '(no output)',
        check: { kind: 'fileContains', path: '/home/tako/ship-log/watch.log', pattern: 'squall, brief but rude' },
      }),
      g({
        id: 'p2',
        text: 'Inspect it unstaged, then staged:',
        cmd: 'git diff   then   git add watch.log   then   git diff --staged',
        teach: 'Same lines, two questions: "on disk vs basket" then "basket vs ledger".',
        expect: '+hour 3 both times (empty diff before the add)',
        check: all(
          { kind: 'gitStagedHas', file: 'watch.log' },
          { kind: 'outputMatches', pattern: '\+hour 3' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Seal the squall into history:',
        cmd: 'git commit -m "Log the squall"',
        teach: 'The basket lands. Tree clean.',
        expect: '[main xxxx] Log the squall',
        check: all(
          { kind: 'gitCommitHas', msgPattern: 'Log the squall' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'echo "hour 3: a squall, brief but rude" >> watch.log',
      'git diff',
      'git add watch.log',
      'git diff --staged',
      'git commit -m "Log the squall"',
    ],
  },

  'ch17.m4': {
    label: 'practice: ignore the build junk',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, then ignore the whole build folder:',
        cmd: 'cd ship-log   then   echo "build/" > .gitignore',
        teach: 'A trailing slash names a FOLDER pattern — everything inside vanishes from git’s view.',
        expect: '(no output)',
        check: { kind: 'fileContains', path: '/home/tako/ship-log/.gitignore', pattern: 'build/' },
      }),
      g({
        id: 'p2',
        text: 'Make the junk folder for real:',
        cmd: 'mkdir -p build && echo "artifacts" > build/out.bin',
        teach: 'Real clutter, on disk, invisible to git after the ignore rule lands.',
        expect: '(no output)',
        check: { kind: 'fileExists', path: '/home/tako/ship-log/build/out.bin', fileKind: 'file' },
      }),
      g({
        id: 'p3',
        text: 'Stage everything with a dot, then commit:',
        cmd: 'git add .   then   git commit -m "Ignore the build folder"',
        teach: 'git add . respects the ignore list — only .gitignore enters the basket.',
        expect: '[main xxxx] Ignore the build folder',
        check: all(
          { kind: 'gitCommitHas', msgPattern: 'Ignore the build', file: '.gitignore' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'echo "build/" > .gitignore',
      'mkdir -p build && echo "artifacts" > build/out.bin',
      'git add .',
      'git commit -m "Ignore the build folder"',
    ],
  },

  'ch17.m5': {
    label: 'practice: the quartermaster’s desk',
    gitSeed: {
      dir: 'quartermaster',
      commits: [
        { msg: 'Inventory, first pass', files: { 'inventory.txt': 'lanterns x6\nrope x12\n' } },
      ],
    },
    seed: {
      quartermaster: {
        'wishlist.txt': 'spyglass\nwaterproof maps\n',
        'draft.tmp': 'maybe a cannon?? no.\n',
      },
    },
    goal: {
      text: 'git status is clean; history holds a commit with inventory.txt AND wishlist.txt; draft.tmp still exists on disk.',
      check: all(
        { kind: 'gitClean' },
        { kind: 'gitCommitHas', file: 'inventory.txt' },
        { kind: 'gitCommitHas', file: 'wishlist.txt' },
        { kind: 'fileExists', path: '/home/tako/quartermaster/draft.tmp', fileKind: 'file' },
      ),
      hints: {
        idea: 'Same riddle, new desk: two files belong in the ledger, the draft never does.',
        tool: 'echo draft.tmp > .gitignore, git add inventory.txt wishlist.txt .gitignore, git commit -m.',
        example: 'git add a.txt b.txt stages two files for one commit.',
        solution: 'echo "draft.tmp" > .gitignore  →  git add inventory.txt wishlist.txt .gitignore  →  git commit -m "Inventory update and the wishlist"',
      },
    },
    solution: [
      'cd quartermaster',
      'echo "draft.tmp" > .gitignore',
      'git add inventory.txt wishlist.txt .gitignore',
      'git commit -m "Inventory update and the wishlist"',
    ],
  },

  // ---- ch18 Looking Closely --------------------------------------------------

  'ch18.m1': {
    label: 'practice: visit an older hour',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Hour 1: quiet', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 2: meteor!', files: { 'watch.log': 'hour 1: quiet\nhour 2: meteor! made a wish\n' } },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, then read the compact history:',
        cmd: 'cd ship-log   then   git log --oneline',
        teach: 'Two entries; the meteor is on top (newest first).',
        expect: 'two lines',
        check: all(
          { kind: 'cmdRan', pattern: '^git log --oneline( +-n +\d+)?$' },
          { kind: 'outputMatches', pattern: 'meteor' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Inspect the FIRST entry with HEAD~1:',
        cmd: 'git show HEAD~1',
        teach: 'HEAD~1 = one before now = the oldest commit here.',
        expect: '+hour 1: quiet',
        check: all(
          { kind: 'cmdRan', pattern: '^git show.*$' },
          { kind: 'outputMatches', pattern: '\+hour 1' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Visit the past, then hop home:',
        cmd: 'git checkout main~1   then   git switch -',
        teach: 'Detached HEAD visits; git switch - returns. The past never minded.',
        expect: 'HEAD is now at Hour 1... then Switched to branch main',
        check: all(
          { kind: 'gitBranchIs', branch: 'main' },
          { kind: 'fileContains', path: '/home/tako/ship-log/watch.log', pattern: 'meteor' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'git log --oneline',
      'git show HEAD~1',
      'git checkout main~1',
      'git switch -',
    ],
  },

  'ch18.m2': {
    label: 'practice: unstage a regret',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, stage a bad joke:',
        cmd: 'cd ship-log   then   echo "hour 2: nothing happened (a lie)" >> watch.log   then   git add watch.log',
        teach: 'The joke sits in the basket, one commit away from eternity.',
        expect: '(quiet after the three commands)',
        check: { kind: 'gitStagedHas', file: 'watch.log' },
      }),
      g({
        id: 'p2',
        text: 'Unstage it (the edit survives), then discard the edit:',
        cmd: 'git restore --staged watch.log   then   git restore watch.log',
        teach: '--staged empties the basket for the file; plain restore reverts the file to its committed self.',
        expect: '(quiet; watch.log back to hour 1 only)',
        check: all(
          { kind: 'fileNotContains', path: '/home/tako/ship-log/watch.log', pattern: 'a lie' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'echo "hour 2: nothing happened (a lie)" >> watch.log',
      'git add watch.log',
      'git restore --staged watch.log',
      'git restore watch.log',
    ],
  },

  'ch18.m3': {
    label: 'practice: tidy the map drawer',
    gitSeed: {
      dir: 'archive',
      commits: [
        {
          msg: 'Map drawer opens',
          files: { 'charts/old_route.txt': 'around the storm (long way)\n', 'notes.txt': 'buy better ink\n' },
        },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Into the archive, rename the chart:',
        cmd: 'cd archive   then   git mv charts/old_route.txt charts/safe_route.txt',
        teach: 'git mv renames AND stages the rename.',
        expect: '(quiet; the chart has a new name)',
        check: all(
          { kind: 'fileExists', path: '/home/tako/archive/charts/safe_route.txt', fileKind: 'file' },
          { kind: 'fileMissing', path: '/home/tako/archive/charts/old_route.txt' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Commit the rename, then remove the notes:',
        cmd: 'git commit -m "Rename to the safe route"   then   git rm notes.txt',
        teach: 'Deletion staged with git rm — disk and ledger agree in one move.',
        expect: '[main xxxx] Rename... then rm \'notes.txt\'',
        check: { kind: 'fileMissing', path: '/home/tako/archive/notes.txt' },
      }),
      g({
        id: 'p3',
        text: 'Retire the notes in history too:',
        cmd: 'git commit -m "Out of ink anyway"',
        teach: 'Two tidy commits: one rename, one removal.',
        expect: '[main xxxx] Out of ink anyway',
        check: all(
          { kind: 'gitCommitHas', msgPattern: 'Out of ink' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd archive',
      'git mv charts/old_route.txt charts/safe_route.txt',
      'git commit -m "Rename to the safe route"',
      'git rm notes.txt',
      'git commit -m "Out of ink anyway"',
    ],
  },

  'ch18.m4': {
    label: 'practice: revert the midnight snack',
    gitSeed: {
      dir: 'supplies',
      commits: [
        { msg: 'Stock the pantry', files: { 'pantry.txt': 'flour x5\nsalt x1\n' } },
        { msg: 'Add pickles', files: { 'pantry.txt': 'flour x5\nsalt x1\npickles x2\n' } },
        {
          msg: 'Hide candy in the pantry (my secret)',
          files: { 'pantry.txt': 'flour x5\nsalt x1\npickles x2\ncandy x99 (secret)\n' },
        },
      ],
    },
    goal: {
      text: 'pantry.txt no longer mentions candy, history holds a Revert commit, tree clean.',
      check: all(
        { kind: 'fileNotContains', path: '/home/tako/supplies/pantry.txt', pattern: 'candy' },
        { kind: 'gitCommitHas', msgPattern: 'Revert' },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'The secret candy commit is HEAD. Read it, then write its opposite.',
        tool: 'git show HEAD to read, git revert HEAD to undo politely.',
        example: 'git revert HEAD creates a new commit that removes exactly the candy line.',
        solution: 'git log --oneline  →  git show HEAD  →  git revert HEAD',
      },
    },
    solution: [
      'cd supplies',
      'git log --oneline',
      'git show HEAD',
      'git revert HEAD',
    ],
  },

  // ---- ch19 Parallel Timelines --------------------------------------------------

  'ch19.m1': {
    label: 'practice: the flagpole branch',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, grow a flag branch:',
        cmd: 'cd ship-log   then   git switch -c flagpole',
        teach: 'A side timeline for flag business.',
        expect: "Switched to a new branch 'flagpole'",
        check: { kind: 'gitBranchIs', branch: 'flagpole' },
      }),
      g({
        id: 'p2',
        text: 'Work on it:',
        cmd: 'echo "flag: a squid on orange" > flag.md   then   git add flag.md   then   git commit -m "Design the squid flag"',
        teach: 'Commits stack on flagpole; main never sees them.',
        expect: '[flagpole xxxx] Design the squid flag',
        check: { kind: 'gitCommitHas', msgPattern: 'squid flag' },
      }),
      g({
        id: 'p3',
        text: 'Flip to main and back — watch the file come and go:',
        cmd: 'git switch main   then   git switch flagpole',
        teach: 'Switching rewrites the folder to the timeline’s truth, both directions.',
        expect: 'flag.md vanishes then returns',
        check: all(
          { kind: 'gitBranchIs', branch: 'flagpole' },
          { kind: 'fileExists', path: '/home/tako/ship-log/flag.md', fileKind: 'file' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'git switch -c flagpole',
      'echo "flag: a squid on orange" > flag.md',
      'git add flag.md',
      'git commit -m "Design the squid flag"',
      'git switch main',
      'git switch flagpole',
    ],
  },

  'ch19.m2': {
    label: 'practice: merge the knot study',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
      branches: [
        { name: 'knots', commits: [{ msg: 'Study the bowline', files: { 'knots.md': 'the bowline: a rabbit comes out of the hole\n' } }] },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, stand on main, merge the study:',
        cmd: 'cd ship-log   then   git switch main   then   git merge knots',
        teach: 'Merges land where you stand. main is strictly behind → Fast-forward.',
        expect: 'Fast-forward',
        check: all(
          { kind: 'outputMatches', pattern: 'Fast-forward|Merge' },
          { kind: 'fileExists', path: '/home/tako/ship-log/knots.md', fileKind: 'file' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Merge again — git shrugs:',
        cmd: 'git merge knots',
        teach: '"Already up to date." Merges remember.',
        expect: 'Already up to date.',
        check: { kind: 'outputMatches', pattern: 'Already up to date' },
      }),
      g({
        id: 'p3',
        text: 'Prune the finished branch:',
        cmd: 'git branch -d knots',
        teach: 'Merged branches delete safely with lowercase -d.',
        expect: 'Deleted branch knots (was xxxx)',
        check: { kind: 'gitClean' },
      }),
    ],
    solution: [
      'cd ship-log',
      'git switch main',
      'git merge knots',
      'git merge knots',
      'git branch -d knots',
    ],
  },

  'ch19.m3': {
    label: 'practice: prune two more branches',
    gitSeed: {
      dir: 'garden',
      commits: [
        { msg: 'Plant the garden', files: { 'plans.md': 'roses north\n' } },
        { msg: 'Sketch the fence', files: { 'fence.md': 'white, obviously\n' } },
        { msg: 'Add the pond', files: { 'plans.md': 'roses north\npond west\n' } },
      ],
      branches: [
        { name: 'done-fence', commits: [] },
        { name: 'haunted-well', commits: [{ msg: 'A haunted well??', files: { 'well.md': 'do not dig here\n' } }] },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Into the garden, list the branches:',
        cmd: 'cd garden   then   git branch',
        teach: 'Three side branches live here; the * marks main.',
        expect: 'main*, done-fence, haunted-well',
        check: { kind: 'outputMatches', pattern: 'haunted-well' },
      }),
      g({
        id: 'p2',
        text: 'The fence is merged — prune it gently:',
        cmd: 'git branch -d done-fence',
        teach: 'Fully-merged branches pass the -d safety check.',
        expect: 'Deleted branch done-fence (was xxxx)',
        check: { kind: 'outputMatches', pattern: 'Deleted branch done-fence' },
      }),
      g({
        id: 'p3',
        text: 'Try the well gently — meet the refusal — then force it:',
        cmd: 'git branch -d haunted-well   then   git branch -D haunted-well',
        teach: '-d protects unmerged work; -D overrides when you are SURE.',
        expect: 'not fully merged... then Deleted branch haunted-well',
        check: all(
          { kind: 'outputMatches', pattern: 'Deleted branch haunted-well' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd garden',
      'git branch',
      'git branch -d done-fence',
      'git branch -d haunted-well',
      'git branch -D haunted-well',
    ],
  },

  'ch19.m4': {
    label: 'practice: hotfix the wrong flag',
    gitSeed: {
      dir: 'dock',
      commits: [
        { msg: 'Dock site v1', files: { 'flag.txt': 'the old flag: BLUE\n', 'hours.txt': 'open: always\n' } },
      ],
    },
    goal: {
      text: 'On main: flag.txt says ORANGE, a hotfix commit is in history, tree clean.',
      check: all(
        { kind: 'gitBranchIs', branch: 'main' },
        { kind: 'fileContains', path: '/home/tako/dock/flag.txt', pattern: 'ORANGE' },
        { kind: 'gitCommitHas', msgPattern: 'hotfix|flag' },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'Branch, fix the one line, commit, back to main, merge, prune.',
        tool: 'switch -c → echo + add + commit → switch main → merge → branch -d.',
        example: 'echo "the new flag: ORANGE" > flag.txt is the fix.',
        solution: 'git switch -c hotfix/flag  →  echo "the new flag: ORANGE" > flag.txt  →  git add flag.txt  →  git commit -m "hotfix: the orange flag"  →  git switch main  →  git merge hotfix/flag  →  git branch -d hotfix/flag',
      },
    },
    solution: [
      'cd dock',
      'git switch -c hotfix/flag',
      'echo "the new flag: ORANGE" > flag.txt',
      'git add flag.txt',
      'git commit -m "hotfix: the orange flag"',
      'git switch main',
      'git merge hotfix/flag',
      'git branch -d hotfix/flag',
    ],
  },

  // ---- ch20 The Conflict --------------------------------------------------

  'ch20.m1': {
    label: 'practice: collide the anthem',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Anthem: original verse', files: { 'anthem.txt': 'we love the sea, the sea loves us\n' } }],
      branches: [
        {
          name: 'shanty_crew',
          at: 0,
          commits: [{ msg: 'Shanty crew: louder sea', files: { 'anthem.txt': 'we LOVE the sea, the sea LOVES us more\n' } }],
        },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, give main its own verse (commit -am does add+commit for tracked files):',
        cmd: 'cd ship-log   then   echo "we love the sea, and biscuits" > anthem.txt   then   git commit -am "Main verse: and biscuits"',
        teach: '-am stages tracked-file edits and commits in one swing.',
        expect: '[main xxxx] Main verse: and biscuits',
        check: { kind: 'gitCommitHas', msgPattern: 'Main verse' },
      }),
      g({
        id: 'p2',
        text: 'Merge the shanty crew — collide on purpose:',
        cmd: 'git merge shanty_crew',
        teach: 'Same line, changed on both sides: git stops and asks.',
        expect: 'CONFLICT (content): Merge conflict in anthem.txt',
        check: { kind: 'outputMatches', pattern: 'CONFLICT \\(content\\)' },
      }),
      g({
        id: 'p3',
        text: 'See the markers, then the unmerged path in status:',
        cmd: 'cat anthem.txt   then   git status',
        teach: 'Markers preserve both sides; status lists Unmerged paths.',
        expect: '<<<<<<< HEAD in the file · Unmerged paths in status',
        check: { kind: 'outputMatches', pattern: 'Unmerged paths' },
      }),
    ],
    solution: [
      'cd ship-log',
      'echo "we love the sea, and biscuits" > anthem.txt',
      'git commit -am "Main verse: and biscuits"',
      'git merge shanty_crew',
      'cat anthem.txt',
      'git status',
    ],
  },

  'ch20.m2': {
    label: 'practice: settle the anthem',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Anthem: original verse', files: { 'anthem.txt': 'we love the sea, the sea loves us\n' } },
        { msg: 'Main verse: and biscuits', files: { 'anthem.txt': 'we love the sea, and biscuits\n' } },
      ],
      branches: [
        {
          name: 'shanty_crew',
          at: 0,
          commits: [{ msg: 'Shanty crew: louder sea', files: { 'anthem.txt': 'we LOVE the sea, the sea LOVES us more\n' } }],
        },
      ],
      mergeConflict: { branch: 'shanty_crew' },
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, read the battlefield:',
        cmd: 'cd ship-log   then   cat anthem.txt',
        teach: 'Both verses sit between markers. Resolution = write the final truth.',
        expect: '<<<<<<< HEAD visible',
        check: { kind: 'outputMatches', pattern: '<<<<<<< HEAD' },
      }),
      g({
        id: 'p2',
        text: 'Write the peace version (both ideas, no markers):',
        cmd: 'echo "we love the sea, and biscuits, LOUDLY" > anthem.txt',
        teach: 'No <<<<<<<, no =======, no >>>>>>> — one final truth.',
        expect: '(quiet)',
        check: all(
          { kind: 'fileContains', path: '/home/tako/ship-log/anthem.txt', pattern: 'LOUDLY' },
          { kind: 'fileNotContains', path: '/home/tako/ship-log/anthem.txt', pattern: '<<<<<<<|>>>>>>>' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Stage the peace, commit the merge:',
        cmd: 'git add anthem.txt   then   git commit -m "Merge anthems: biscuits, loudly"',
        teach: 'add declares resolution; commit folds both parents into one history.',
        expect: '[main xxxx] Merge anthems: biscuits, loudly',
        check: all(
          { kind: 'gitCommitHas', msgPattern: 'Merge anthems' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'cat anthem.txt',
      'echo "we love the sea, and biscuits, LOUDLY" > anthem.txt',
      'git add anthem.txt',
      'git commit -m "Merge anthems: biscuits, loudly"',
    ],
  },

  'ch20.m3': {
    label: 'practice: abort the sea shanty war',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Anthem: original verse', files: { 'anthem.txt': 'we love the sea, the sea loves us\n' } },
        { msg: 'Main verse: hummed', files: { 'anthem.txt': 'we love the sea (hummed)\n' } },
      ],
      branches: [
        {
          name: 'bagpipes',
          at: 0,
          commits: [{ msg: 'Bagpipe faction: PIPES', files: { 'anthem.txt': 'we love the sea AND THE PIPES\n' } }],
        },
      ],
      mergeConflict: { branch: 'bagpipes' },
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, confirm the war:',
        cmd: 'cd ship-log   then   git status',
        teach: 'Unmerged paths = mid-merge. You could fight; today you abort.',
        expect: 'Unmerged paths',
        check: { kind: 'outputMatches', pattern: 'Unmerged paths' },
      }),
      g({
        id: 'p2',
        text: 'Abort the whole merge:',
        cmd: 'git merge --abort',
        teach: '--abort restores the exact pre-merge world. Not today, bagpipes.',
        expect: '(quiet)',
        check: all(
          { kind: 'fileContains', path: '/home/tako/ship-log/anthem.txt', pattern: 'hummed' },
          { kind: 'fileNotContains', path: '/home/tako/ship-log/anthem.txt', pattern: 'PIPES|<<<<<<<' },
        ),
      }),
      g({
        id: 'p3',
        text: 'Confirm the ledger never knew:',
        cmd: 'git status',
        teach: 'Clean tree — the merge un-happened.',
        expect: 'nothing to commit, working tree clean',
        check: { kind: 'gitClean' },
      }),
    ],
    solution: [
      'cd ship-log',
      'git status',
      'git merge --abort',
      'git status',
    ],
  },

  'ch20.m4': {
    label: 'practice: the paint color feud',
    gitSeed: {
      dir: 'tavern',
      commits: [
        { msg: 'Tavern palette', files: { 'paint.txt': 'walls: harbor gray\n' } },
        { msg: 'Main tweak: warmer gray', files: { 'paint.txt': 'walls: warmer harbor gray\n' } },
      ],
      branches: [
        { name: 'painter-a', at: 0, commits: [{ msg: 'Painter A: go teal', files: { 'paint.txt': 'walls: storm teal\n' } }] },
        { name: 'painter-b', at: 0, commits: [{ msg: 'Painter B: go rust', files: { 'paint.txt': 'walls: sunset rust\n' } }] },
      ],
      mergeConflict: { branch: 'painter-b' },
    },
    goal: {
      text: 'paint.txt contains teal AND rust, no markers, merge committed, tree clean.',
      check: all(
        { kind: 'fileContains', path: '/home/tako/tavern/paint.txt', pattern: 'teal' },
        { kind: 'fileContains', path: '/home/tako/tavern/paint.txt', pattern: 'rust' },
        { kind: 'fileNotContains', path: '/home/tako/tavern/paint.txt', pattern: '<<<<<<<|>>>>>>>' },
        { kind: 'gitCommitHas', msgPattern: 'Merge' },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'Keep both colors: one line each, markers gone.',
        tool: 'echo the combined file, git add paint.txt, git commit -m.',
        example: 'echo -e "walls: storm teal\ndoors: sunset rust" > paint.txt',
        solution: 'echo -e "walls: storm teal\ndoors: sunset rust" > paint.txt  →  git add paint.txt  →  git commit -m "Merge both painters"',
      },
    },
    solution: [
      'cd tavern',
      'echo "walls: storm teal\ndoors: sunset rust" > paint.txt',
      'git add paint.txt',
      'git commit -m "Merge both painters"',
    ],
  },

  // ---- ch21 Undo & Rescue --------------------------------------------------

  'ch21.m1': {
    label: 'practice: amend the missing compass',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 2: fog (compass forgoten)', files: { 'watch.log': 'hour 1: quiet\nhour 2: fog\n' } },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, write the forgotten compass reading:',
        cmd: 'cd ship-log   then   echo "compass: pointing mostly seaward" > compass.txt',
        teach: 'The file the last commit SHOULD have carried.',
        expect: '(quiet)',
        check: { kind: 'fileContains', path: '/home/tako/ship-log/compass.txt', pattern: 'compass' },
      }),
      g({
        id: 'p2',
        text: 'Basket it and amend the newest commit (fixed message included):',
        cmd: 'git add compass.txt   then   git commit --amend -m "Hour 2: fog, compass noted"',
        teach: '--amend swaps the newest commit: new files, fixed message.',
        expect: '[main xxxx] Hour 2: fog, compass noted',
        check: all(
          { kind: 'gitCommitHas', msgPattern: 'compass noted', file: 'compass.txt' },
          { kind: 'gitCommitCount', min: 2 },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'echo "compass: pointing mostly seaward" > compass.txt',
      'git add compass.txt',
      'git commit --amend -m "Hour 2: fog, compass noted"',
    ],
  },

  'ch21.m2': {
    label: 'practice: uncommit the hasty hour',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Hour 1: quiet', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 2: calm', files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\n' } },
        { msg: 'Hour 3: hasty notes', files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\nhour 3: half-thoughts\n' } },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, soft-rewind one commit:',
        cmd: 'cd ship-log   then   git reset --soft HEAD~1',
        teach: '--soft un-makes the snapshot; its changes wait in the basket.',
        expect: '(quiet)',
        check: all(
          { kind: 'gitCommitCount', min: 2 },
          { kind: 'gitStagedHas', file: 'watch.log' },
        ),
      }),
      g({
        id: 'p2',
        text: 'Unstage it too (the edit stays on disk):',
        cmd: 'git restore --staged watch.log   then   git status',
        teach: 'restore --staged empties the basket; --mixed reset would do the same.',
        expect: 'Changes not staged for commit',
        check: { kind: 'outputMatches', pattern: 'Changes not staged for commit' },
      }),
    ],
    solution: [
      'cd ship-log',
      'git reset --soft HEAD~1',
      'git restore --staged watch.log',
      'git status',
    ],
  },

  'ch21.m3': {
    label: 'practice: hard-reset the cursed hour',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Hour 1: quiet', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 2: calm', files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\n' } },
        {
          msg: 'Hour 3: cursed experiments',
          files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\nhour 3: DO NOT KEEP\n', 'cursed.md': 'summoning the kraken (draft)\n' },
        },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, inspect the cursed commit:',
        cmd: 'cd ship-log   then   git show HEAD --stat',
        teach: 'cursed.md and a polluted log. --hard can make it never-was.',
        expect: 'cursed.md in the summary',
        check: { kind: 'outputMatches', pattern: 'cursed.md' },
      }),
      g({
        id: 'p2',
        text: 'Hard-reset back one commit:',
        cmd: 'git reset --hard HEAD~1',
        teach: '--hard moves the branch AND rewrites the folder. Destructive by design.',
        expect: 'HEAD is now at xxxx Hour 2: calm',
        check: all(
          { kind: 'fileMissing', path: '/home/tako/ship-log/cursed.md' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'git show HEAD --stat',
      'git reset --hard HEAD~1',
    ],
  },

  'ch21.m4': {
    label: 'practice: rescue the lost lantern',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Hour 1: quiet', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 2: the lantern found', files: { 'watch.log': 'hour 1: quiet\nhour 2: found the lantern\n', 'lantern.txt': 'one (1) lantern, glowing\n' } },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, toss the lantern away in pretend-panic:',
        cmd: 'cd ship-log   then   git reset --hard HEAD~1',
        teach: 'lantern.txt leaves the disk. The reflog remembers where HEAD stood.',
        expect: 'HEAD is now at xxxx Hour 1: quiet',
        check: { kind: 'fileMissing', path: '/home/tako/ship-log/lantern.txt' },
      }),
      g({
        id: 'p2',
        text: 'Read the flight recorder:',
        cmd: 'git reflog',
        teach: 'Top line: your reset. Under it: the lantern\u2019s address.',
        expect: 'reset: moving to HEAD~1 on top',
        check: { kind: 'outputMatches', pattern: 'reset: moving to' },
      }),
      g({
        id: 'p3',
        text: 'Reel it back:',
        cmd: 'git reset --hard HEAD@{1}',
        teach: 'HEAD@{1} = where HEAD stood one move ago. Resetting there un-does the reset.',
        expect: 'HEAD is now at xxxx Hour 2: the lantern found',
        check: all(
          { kind: 'fileExists', path: '/home/tako/ship-log/lantern.txt', fileKind: 'file' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'git reset --hard HEAD~1',
      'git reflog',
      'git reset --hard HEAD@{1}',
    ],
  },

  'ch21.m5': {
    label: 'practice: the intern strikes again',
    gitSeed: {
      dir: 'ship-log',
      commits: [
        { msg: 'Hour 1: quiet', files: { 'watch.log': 'hour 1: quiet\n' } },
        { msg: 'Hour 2: calm', files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\n' } },
        { msg: 'Hour 3: the stowaway', files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\nhour 3: found a stowaway (a crab)\n' } },
        {
          msg: 'Hour 4: the crab is crew now',
          files: { 'watch.log': 'hour 1: quiet\nhour 2: calm\nhour 3: found a stowaway (a crab)\nhour 4: the crab is named Anchor\n', 'anchor.txt': 'Anchor the crab: boatswain\n' },
        },
      ],
      startAt: 1,
    },
    goal: {
      text: 'watch.log holds hour 4 (Anchor), history has at least 4 commits, tree clean.',
      check: all(
        { kind: 'fileContains', path: '/home/tako/ship-log/watch.log', pattern: 'Anchor' },
        { kind: 'fileContains', path: '/home/tako/ship-log/watch.log', pattern: 'stowaway' },
        { kind: 'gitCommitCount', min: 4 },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'The branch sits on Hour 2; hours 3-4 hang in the reflog.',
        tool: 'git reflog to look, git reset --hard HEAD@{n} to return.',
        example: 'HEAD@{1} is one move back from now.',
        solution: 'git reflog  →  git reset --hard HEAD@{1}',
      },
    },
    solution: [
      'cd ship-log',
      'git reflog',
      'git reset --hard HEAD@{1}',
    ],
  },

  // ---- ch22 Remotes & GitHub --------------------------------------------------

  'ch22.m1': {
    label: 'practice: make a home for the galley book',
    steps: [
      g({
        id: 'p1',
        text: 'Sign in:',
        cmd: 'gh auth login',
        teach: 'The one-time handshake with the simulated github.',
        expect: '✓ Logged in as tako',
        check: { kind: 'ghAuth' },
      }),
      g({
        id: 'p2',
        text: 'Create the remote home:',
        cmd: 'gh repo create galley-book --public',
        teach: 'An empty destination under your account.',
        expect: '✓ Created repository tako/galley-book on github.com',
        check: { kind: 'outputMatches', pattern: 'Created repository tako/galley-book' },
      }),
      g({
        id: 'p3',
        text: 'Verify it is empty:',
        cmd: 'gh repo view tako/galley-book',
        teach: 'commits on github: 0 — an empty building, ready for a push.',
        expect: 'commits on github: 0',
        check: { kind: 'outputMatches', pattern: 'commits on github: 0' },
      }),
    ],
    solution: ['gh auth login', 'gh repo create galley-book --public', 'gh repo view tako/galley-book'],
  },

  'ch22.m2': {
    label: 'practice: first push of the galley book',
    gitSeed: {
      dir: 'galley-book',
      githubRepos: [{ url: 'https://github.com/tako/galley-book.git', commits: [] }],
      commits: [
        { msg: 'Soups of the fleet', files: { 'soups.md': 'monday: chowder\ntuesday: kelp\n' } },
        { msg: 'Add the storm stew', files: { 'soups.md': 'monday: chowder\ntuesday: kelp\nstorm stew: everything\n' } },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'In the repo: sign in, add the remote address:',
        cmd: 'cd galley-book   then   gh auth login   then   git remote add origin https://github.com/tako/galley-book.git',
        teach: 'origin is the nickname; the URL is the destination.',
        expect: '(quiet)',
        check: { kind: 'gitRemoteIs', url: 'https://github.com/tako/galley-book.git' },
      }),
      g({
        id: 'p2',
        text: 'Push with -u once:',
        cmd: 'git push -u origin main',
        teach: '-u pins main to origin/main; bare git push works forever after.',
        expect: '* [new branch]      main -> main',
        check: { kind: 'gitPushed' },
      }),
      g({
        id: 'p3',
        text: 'Status proves the handshake:',
        cmd: 'git status',
        teach: 'up to date with origin/main — local and cloud agree.',
        expect: "up to date with 'origin/main'",
        check: { kind: 'outputMatches', pattern: "up to date with 'origin/main'" },
      }),
    ],
    solution: [
      'cd galley-book',
      'gh auth login',
      'git remote add origin https://github.com/tako/galley-book.git',
      'git push -u origin main',
      'git status',
    ],
  },

  'ch22.m3': {
    label: 'practice: clone the tide charts',
    gitSeed: {
      githubRepos: [
        {
          url: 'https://github.com/harbor-masters/tide-charts.git',
          commits: [
            { msg: 'Spring tides', files: { 'tides.txt': 'high: dawn\nlow: dusk\n' } },
            { msg: 'Neap notes', files: { 'tides.txt': 'high: dawn\nlow: dusk\nneap: mild\n' } },
          ],
        },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Clone the charts:',
        cmd: 'git clone https://github.com/harbor-masters/tide-charts.git',
        teach: 'Whole history + origin wiring in one command.',
        expect: "Cloning into 'tide-charts'...",
        check: { kind: 'fileExists', path: '/home/tako/tide-charts/tides.txt', fileKind: 'file' },
      }),
      g({
        id: 'p2',
        text: 'Inside: read history and the address book:',
        cmd: 'cd tide-charts   then   git log --oneline   then   git remote -v',
        teach: 'Clone brings commits, branches, and origin pre-wired.',
        expect: 'two entries · origin points at harbor-masters',
        check: all(
          { kind: 'outputMatches', pattern: 'Neap notes' },
          { kind: 'gitRemoteIs', url: 'https://github.com/harbor-masters/tide-charts.git' },
        ),
      }),
    ],
    solution: [
      'git clone https://github.com/harbor-masters/tide-charts.git',
      'cd tide-charts',
      'git log --oneline',
      'git remote -v',
    ],
  },

  'ch22.m4': {
    label: 'practice: pull the harbor master\u2019s news',
    gitSeed: {
      dir: 'harbor-log',
      commits: [{ msg: 'Dock log opens', files: { 'docks.txt': 'pier 1: free\n' } }],
      remotes: [
        {
          name: 'origin',
          url: 'https://github.com/tako/harbor-log.git',
          ahead: [{ msg: 'harbor master: pier 2 opens', files: { 'docks.txt': 'pier 1: free\npier 2: open\n' } }],
        },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Status first (stale!), then fetch the news:',
        cmd: 'cd harbor-log   then   git status   then   git fetch',
        teach: 'Before fetch the line says "up to date" — stale. Fetch refreshes origin/main.',
        expect: 'up to date... then an origin/main update line',
        check: { kind: 'cmdRan', pattern: '^git fetch( +\\S+)?$' },
      }),
      g({
        id: 'p2',
        text: 'Now status admits it, and pull applies it:',
        cmd: 'git status   then   git pull',
        teach: 'Fetch made the "behind" line honest; pull fast-forwards onto it.',
        expect: 'behind by 1... then Fast-forward',
        check: all(
          { kind: 'fileContains', path: '/home/tako/harbor-log/docks.txt', pattern: 'pier 2' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd harbor-log',
      'git status',
      'git fetch',
      'git status',
      'git pull',
    ],
  },

  'ch22.m5': {
    label: 'practice: the rejected mooring log',
    gitSeed: {
      dir: 'harbor-log',
      commits: [{ msg: 'Dock log opens', files: { 'docks.txt': 'pier 1: free\n' } }],
      remotes: [
        {
          name: 'origin',
          url: 'https://github.com/tako/harbor-log.git',
          ahead: [{ msg: 'harbor master: pier 2 opens', files: { 'docks.txt': 'pier 1: free\npier 2: open\n' } }],
        },
      ],
    },
    goal: {
      text: 'github’s main holds the pier-2 news AND your own mooring entry; main pushed and clean.',
      check: all(
        { kind: 'gitPushed' },
        { kind: 'gitCommitHas', msgPattern: 'pier 2' },
        { kind: 'gitCommitCount', min: 3 },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'Your commit and the master’s are both "only here". Rebase yours on top, then push.',
        tool: 'git pull --rebase, git push.',
        example: 'echo "pier 3: moored the dinghy" > mooring.md → add → commit → push (rejected) → pull --rebase → push.',
        solution: 'gh auth login  →  echo "pier 3: moored the dinghy" > mooring.md  →  git add mooring.md  →  git commit -m "Log the mooring"  →  git push  →  git pull --rebase  →  git push',
      },
    },
    solution: [
      'cd harbor-log',
      'gh auth login',
      'echo "pier 3: moored the dinghy" > mooring.md',
      'git add mooring.md',
      'git commit -m "Log the mooring"',
      'git push',
      'git pull --rebase',
      'git push',
    ],
  },

  // ---- ch23 Working With Others --------------------------------------------------

  'ch23.m1': {
    label: 'practice: the flagship branch dance',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
      remotes: [{ name: 'origin', url: 'https://github.com/tako/ship-log.git' }],
    },
    steps: [
      g({
        id: 'p1',
        text: 'In the repo: sign in, branch, build, commit:',
        cmd: 'cd ship-log   then   gh auth login   then   git switch -c feature/flagship',
        teach: 'A named feature branch keeps main clean.',
        expect: "Switched to a new branch 'feature/flagship'",
        check: { kind: 'gitBranchIs', branch: 'feature/flagship' },
      }),
      g({
        id: 'p2',
        text: 'Build the feature:',
        cmd: 'echo "flagship: The Patience, 40 cannons of politeness" > flagship.md   then   git add flagship.md   then   git commit -m "Draft the flagship"',
        teach: 'Work stacks on the branch.',
        expect: '[feature/flagship xxxx] Draft the flagship',
        check: { kind: 'gitCommitHas', msgPattern: 'flagship' },
      }),
      g({
        id: 'p3',
        text: 'Publish the branch:',
        cmd: 'git push -u origin feature/flagship',
        teach: 'Push the BRANCH; main stays untouched on github.',
        expect: '* [new branch]      feature/flagship -> feature/flagship',
        check: { kind: 'gitPushed', branch: 'feature/flagship' },
      }),
    ],
    solution: [
      'cd ship-log',
      'gh auth login',
      'git switch -c feature/flagship',
      'echo "flagship: The Patience, 40 cannons of politeness" > flagship.md',
      'git add flagship.md',
      'git commit -m "Draft the flagship"',
      'git push -u origin feature/flagship',
    ],
  },

  'ch23.m2': {
    label: 'practice: open the flagship PR',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
      branches: [
        {
          name: 'feature/flagship',
          commits: [{ msg: 'Draft the flagship', files: { 'watch.log': 'hour 1: quiet\n', 'flagship.md': 'The Patience, 40 cannons of politeness\n' } }],
        },
      ],
      remotes: [
        { name: 'origin', url: 'https://github.com/tako/ship-log.git', pushedBranches: ['feature/flagship'] },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Stand on the branch (already pushed), then propose it:',
        cmd: 'cd ship-log   then   gh auth login   then   git switch feature/flagship   then   gh pr create --title "Add the flagship" --body "40 cannons, zero aggression"',
        teach: 'gh pr create proposes the CURRENT branch against main.',
        expect: 'a pull/1 link',
        check: { kind: 'ghPr', state: 'open', titlePattern: 'flagship' },
      }),
      g({
        id: 'p2',
        text: 'View it, then list the queue:',
        cmd: 'gh pr view   then   gh pr list',
        teach: 'Review your own proposal; list the team\u2019s queue.',
        expect: 'state: open · #1 in the list',
        check: { kind: 'outputMatches', pattern: '#1' },
      }),
    ],
    solution: [
      'cd ship-log',
      'gh auth login',
      'git switch feature/flagship',
      'gh pr create --title "Add the flagship" --body "40 cannons, zero aggression"',
      'gh pr view',
      'gh pr list',
    ],
  },

  'ch23.m3': {
    label: 'practice: merge the flagship PR',
    gitSeed: {
      dir: 'ship-log',
      commits: [{ msg: 'Watch begins', files: { 'watch.log': 'hour 1: quiet\n' } }],
      branches: [
        {
          name: 'feature/flagship',
          commits: [{ msg: 'Draft the flagship', files: { 'watch.log': 'hour 1: quiet\n', 'flagship.md': 'The Patience, 40 cannons of politeness\n' } }],
        },
      ],
      remotes: [
        {
          name: 'origin',
          url: 'https://github.com/tako/ship-log.git',
          pushedBranches: ['feature/flagship'],
          prs: [{ title: 'Add the flagship', body: '40 cannons, zero aggression', head: 'feature/flagship' }],
        },
      ],
    },
    steps: [
      g({
        id: 'p1',
        text: 'Aboard, sign in, merge PR #1 on github:',
        cmd: 'cd ship-log   then   gh auth login   then   gh pr merge 1',
        teach: 'The merge happens on the SERVER; local main is still behind.',
        expect: '✓ Merged pull request #1',
        check: { kind: 'ghPr', state: 'merged', number: 1 },
      }),
      g({
        id: 'p2',
        text: 'Sync main down:',
        cmd: 'git switch main   then   git pull',
        teach: 'Strictly behind → fast-forward. flagship.md arrives.',
        expect: 'Fast-forward',
        check: all(
          { kind: 'fileExists', path: '/home/tako/ship-log/flagship.md', fileKind: 'file' },
          { kind: 'gitClean' },
        ),
      }),
    ],
    solution: [
      'cd ship-log',
      'gh auth login',
      'gh pr merge 1',
      'git switch main',
      'git pull',
    ],
  },

  'ch23.m4': {
    label: 'practice: overnight at the harbor',
    gitSeed: {
      dir: 'harbor-log',
      commits: [{ msg: 'Dock log opens', files: { 'docks.txt': 'pier 1: free\n' } }],
      remotes: [
        {
          name: 'origin',
          url: 'https://github.com/tako/harbor-log.git',
          ahead: [{ msg: 'harbor master: pier 2 opens', files: { 'docks.txt': 'pier 1: free\npier 2: open\n' } }],
        },
      ],
    },
    goal: {
      text: 'github’s main holds the pier-2 news AND your own commit; main pushed, clean.',
      check: all(
        { kind: 'gitPushed' },
        { kind: 'gitCommitHas', msgPattern: 'pier 2' },
        { kind: 'gitCommitCount', min: 3 },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'Commit your own work first, reconcile with the teammate (rebase), push once.',
        tool: 'pull --rebase then push — the overnight cure.',
        example: 'echo "tide note: high at dusk" > tides.md → add → commit → pull --rebase → push.',
        solution: 'gh auth login  →  echo "tide note: high at dusk" > tides.md  →  git add tides.md  →  git commit -m "Note the tides"  →  git pull --rebase  →  git push',
      },
    },
    solution: [
      'cd harbor-log',
      'gh auth login',
      'echo "tide note: high at dusk" > tides.md',
      'git add tides.md',
      'git commit -m "Note the tides"',
      'git pull --rebase',
      'git push',
    ],
  },

  // ---- ch24 Ship the Lighthouse --------------------------------------------------

  'ch24.m1': {
    label: 'practice: the bell tower mini-release',
    gitSeed: {
      dir: 'belltower',
      commits: [
        {
          msg: 'Bell tower skeleton',
          files: { 'bell.txt': 'rope: frayed\nREADME.md: rings at noon\n', 'logs/bell.log': 'squeak\n' },
        },
      ],
      remotes: [{ name: 'origin', url: 'https://github.com/tako/belltower.git' }],
    },
    goal: {
      text: 'On main: the bell rope is NEW, .gitignore exists in history, PR merged, main pushed and clean, tagged bell-v1.',
      check: all(
        { kind: 'gitBranchIs', branch: 'main' },
        { kind: 'fileContains', path: '/home/tako/belltower/bell.txt', pattern: 'new rope' },
        { kind: 'fileNotContains', path: '/home/tako/belltower/bell.txt', pattern: 'frayed' },
        { kind: 'fileExists', path: '/home/tako/belltower/.gitignore', fileKind: 'file' },
        { kind: 'gitCommitHas', msgPattern: 'rope' },
        { kind: 'gitCommitHas', file: '.gitignore' },
        { kind: 'ghPr', state: 'merged', repo: 'tako/belltower' },
        { kind: 'gitPushed' },
        { kind: 'gitTagIs', tag: 'bell-v1' },
        { kind: 'gitClean' },
      ),
      hints: {
        idea: 'A dress rehearsal for the boss: same dance, smaller tower.',
        tool: 'branch → two commits (rope fix, ignore file) → push → PR → merge → pull → tag.',
        example: 'echo "rope: new rope, tarred" > bell.txt is the fix.',
        solution: 'gh auth login  →  git switch -c fix/rope  →  echo "rope: new rope, tarred" > bell.txt  →  git add bell.txt  →  git commit -m "Replace the bell rope"  →  echo "logs/" > .gitignore  →  git add .gitignore  →  git commit -m "Ignore the bell logs"  →  git push -u origin fix/rope  →  gh pr create --title "New rope" --body "rings true"  →  gh pr merge 1  →  git switch main  →  git pull  →  git tag bell-v1',
      },
    },
    solution: [
      'cd belltower',
      'gh auth login',
      'git switch -c fix/rope',
      'echo "rope: new rope, tarred" > bell.txt',
      'git add bell.txt',
      'git commit -m "Replace the bell rope"',
      'echo "logs/" > .gitignore',
      'git add .gitignore',
      'git commit -m "Ignore the bell logs"',
      'git push -u origin fix/rope',
      'gh pr create --title "New rope" --body "rings true"',
      'gh pr merge 1',
      'git switch main',
      'git pull',
      'git tag bell-v1',
    ],
  },
}
