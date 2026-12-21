// ---------------------------------------------------------------------------
// ch03.ts — Chapter 3: Pipes & Greps (5 missions) — the pipes chapter
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const APP_LOG = [
  'INFO boot sequence complete',
  'ERROR disk almost full',
  'INFO user tako logged in',
  'ERROR disk REALLY full now',
  'WARN fish tank unplugged',
  'INFO coffee machine armed',
  'ERROR disk: I quit',
  'INFO pretending everything is fine',
].join('\n')

const CHAPTER_3: Chapter = {
  id: 'ch3',
  title: 'Pipes & Greps',
  emoji: '🐉',
  blurb: 'Pipes, greps, and sorts. Make text do push-ups.',
  missions: [
    {
      id: 'ch3.m1',
      chapterId: 'ch3',
      type: 'guided',
      title: 'Pipe Dreams',
      emoji: '🔧',
      xp: 65,
      briefing: [
        'Real Linux power comes from CHAINING small tools with the pipe: |. The pipe takes one command\'s output and feeds it as the next command\'s input.',
        'Small tools, combined, beat big tools. This is the Unix way.',
      ],
      seed: { 'app.log': APP_LOG },
      steps: [
        g({
          id: 's1',
          text: 'First, look at the whole log with plain cat. Type:',
          cmd: 'cat app.log',
          teach:
            'cat dumps the whole file. Fine for small files — but imagine 40,000 lines. You would never find anything. That is why the next steps exist.',
          expect: 'all 8 lines of app.log, including several ERROR lines',
          check: { kind: 'cmdRan', pattern: '^cat\\s+app\\.log\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Show only the lines containing ERROR. Type:',
          cmd: 'grep ERROR app.log',
          teach:
            'grep PATTERN FILE prints only the lines that match. grep is the most-used text tool in all of Linux — search logs, search code, search everything.',
          expect: 'the 3 lines starting with ERROR',
          check: all(
            { kind: 'cmdRan', pattern: '^grep\\s+ERROR\\s+app\\.log\\s*$' },
            { kind: 'outputMatches', pattern: 'disk: I quit' },
          ),
        }),
        g({
          id: 's3',
          text: 'Now COUNT the errors, by chaining grep into wc. Type:',
          cmd: 'grep ERROR app.log | wc -l',
          teach:
            'The pipe | sends grep\'s output into wc -l (word count, lines only). Each tool does one job; together they answer a question neither could alone. You just built your first pipeline.',
          expect: '3',
          note: 'Read | as "then feed into". grep → wc. Data flows left to right.',
          check: all(
            { kind: 'cmdRan', pattern: '^grep\\s+ERROR\\s+app\\.log\\s*\\|\\s*wc\\s+-l\\s*$' },
            { kind: 'outputMatches', pattern: '^\\s*3\\s*$' },
          ),
        }),
        g({
          id: 's4',
          text: 'Show only the FIRST 3 lines of the log. Type:',
          cmd: 'head -n 3 app.log',
          teach:
            'head prints the beginning of a file (default 10 lines; -n N picks how many). Perfect for peeking without drowning.',
          expect: 'the first 3 lines, ending with "INFO user tako logged in"',
          check: { kind: 'cmdRan', pattern: '^head( +-\\w+)?( +-?\\d+)?\\s+app\\.log\\s*$' },
        }),
        g({
          id: 's5',
          text: 'And the LAST 3 lines — the freshest events. Type:',
          cmd: 'tail -n 3 app.log',
          teach:
            'tail prints the end of a file. On real servers, tail -f follows a log file live as events arrive — sysadmins keep it open all day.',
          expect: 'the last 3 lines, ending with "INFO pretending everything is fine"',
          check: { kind: 'cmdRan', pattern: '^tail( +-\\w+)?( +-?\\d+)?\\s+app\\.log\\s*$' },
        }),
      ],
    },
    {
      id: 'ch3.m2',
      chapterId: 'ch3',
      type: 'puzzle',
      title: 'Log Interrogator',
      emoji: '🕵️',
      xp: 85,
      story: [
        'Someone has been hammering the island\'s login page at 3 a.m. The access log caught them — but it only logs lines like:',
        '  03:12 LOGIN user=tako STATUS=OK',
        'The elder wants the intruder\'s USERNAME on screen. Just the name.',
      ],
      briefing: [
        'YOUR GOAL: make the intruder\'s username appear in the terminal. The log is ~/access.log; failing lines say STATUS=FAIL.',
        'Chain the tools: grep finds the line, then cut slices out the username.',
      ],
      seed: {
        'access.log': ['01:02 LOGIN user=tako STATUS=OK', '03:12 LOGIN user=grumpy_cat STATUS=FAIL', '03:12 LOGIN user=tako STATUS=OK', '03:14 LOGIN user=grumpy_cat STATUS=FAIL', '09:00 LOGIN user=www-data STATUS=OK'].join('\n'),
      },
      goal: {
        text: 'The intruder\'s username (grumpy_cat) must appear in your terminal output.',
        check: { kind: 'outputMatches', pattern: 'grumpy_cat' },
        hints: {
          idea: 'First grep FAIL to get the guilty lines. Then look at one: the username is glued to "user=" — something can CUT it off.',
          tool: 'grep FAIL access.log, piped into cut -d= -f2',
          example: 'grep FAIL access.log | cut -d= -f2   (splits each line on = and keeps field 2)',
          solution: 'grep FAIL access.log | cut -d= -f2',
        },
      },
    },
    {
      id: 'ch3.m3',
      chapterId: 'ch3',
      type: 'guided',
      title: 'The Vote Tally',
      emoji: '🗳️',
      xp: 65,
      briefing: [
        'One pipeline is so famous it is basically Linux folk music:  sort | uniq -c | sort -nr. It counts things. Election nights, log analysis, favorite-fruit referendums — same pipeline.',
      ],
      seed: {
        'votes.txt': ['mango', 'pear', 'mango', 'mango', 'pear', 'mango', 'durian'].join('\n'),
      },
      steps: [
        g({
          id: 's1',
          text: 'Sort the votes alphabetically. Type:',
          cmd: 'sort votes.txt',
          teach:
            'sort does exactly what it says: sorts lines. uniq (next step) only collapses ADJACENT duplicates, which is why sorting first matters — this little dance trips up even pros.',
          expect: 'durian, mango ×4 (sorted), pear ×2',
          check: { kind: 'cmdRan', pattern: '^sort\\s+votes\\.txt\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Collapse duplicates with counts. Type:',
          cmd: 'sort votes.txt | uniq -c',
          teach:
            'uniq -c collapses adjacent identical lines and prefixes the count. See why the sort had to come first? If mangoes were scattered, uniq would miss them.',
          expect: 'counts next to each fruit, e.g. "   4 mango"',
          check: all(
            { kind: 'cmdRan', pattern: '^sort\\s+votes\\.txt\\s*\\|\\s*uniq\\s+-c\\s*$' },
            { kind: 'outputMatches', pattern: '4 mango' },
          ),
        }),
        g({
          id: 's3',
          text: 'Now crown the winner — biggest count first. Type:',
          cmd: 'sort votes.txt | uniq -c | sort -nr',
          teach:
            'sort -nr sorts numerically (-n) reversed (-r): biggest first. You have built the tally pipeline. Add more stages with | whenever you need to refine further.',
          expect: '4 mango at the top, then 2 pear, then 1 durian',
          note: 'This exact pipeline reads real server logs, web access counts, and election results.',
          check: all(
            { kind: 'cmdRan', pattern: '^sort\\s+votes\\.txt\\s*\\|\\s*uniq\\s+-c\\s*\\|\\s*sort\\s+-nr\\s*$' },
            { kind: 'outputMatches', pattern: '4 mango' },
          ),
        }),
      ],
    },
    {
      id: 'ch3.m4',
      chapterId: 'ch3',
      type: 'guided',
      title: 'Find & Replace',
      emoji: '🔁',
      xp: 65,
      briefing: [
        'sed is find-and-replace for the terminal. One command rewrites text across a whole file — no editor needed. Today you migrate a server config to a new port.',
      ],
      seed: {
        'config.txt': 'host=localhost\nport=8080\ndebug=no\n',
        'config.staging.txt': 'host=localhost\nport=8080\ndebug=no\n',
      },
      steps: [
        g({
          id: 's1',
          text: 'Preview the change WITHOUT touching the file. Type:',
          cmd: "sed 's/8080/9090/' config.txt",
          teach:
            'sed \'s/old/new/\' substitutes the FIRST occurrence per line and prints the result. Without -i nothing is written — safe preview. Always preview first; this habit will save your job someday.',
          expect: 'same config but showing port=9090 (the file on disk is untouched)',
          note: 'The s means substitute; the slashes are separators.',
          check: all(
            { kind: 'cmdRan', pattern: "^sed\\s+'s/8080/9090/'\\s+config\\.txt\\s*$" },
            { kind: 'outputMatches', pattern: 'port=9090' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now actually rewrite the file. Type:',
          cmd: "sed -i 's/8080/9090/g' config.txt",
          teach:
            '-i edits the file IN PLACE (i = in-place). The g flag replaces every occurrence per line, not just the first. Real sysadmins change configs exactly like this, at scale, on hundreds of machines.',
          expect: '(silence — the file itself changed now)',
          note: 'cat config.txt afterwards to prove the file really changed.',
          check: all(
            { kind: 'cmdRan', pattern: "^sed\\s+-i\\s+'s/8080/9090/g'\\s+config\\.txt\\s*$" },
            { kind: 'fileContains', path: '/home/tako/config.txt', pattern: 'port=9090' },
          ),
        }),
        g({
          id: 's3',
          text: 'Your turn — the staging copy needs the same fix. Type:',
          cmd: "sed -i 's/8080/9090/g' config.staging.txt",
          teach:
            'No new syntax: the same command, aimed at a different file. That is the real payoff of find-and-replace — an edit that takes one line here takes one line on a hundred machines too.',
          expect: '(silence — cat config.staging.txt now shows port=9090)',
          note: "Preview first if you like: sed 's/8080/9090/' config.staging.txt — same rhythm as step 1.",
          check: all(
            { kind: 'cmdRan', pattern: "^sed\\s+-i\\s+'s/8080/9090/g'\\s+config\\.staging\\.txt\\s*$" },
            { kind: 'fileContains', path: '/home/tako/config.staging.txt', pattern: 'port=9090' },
          ),
        }),
      ],
    },
    {
      id: 'ch3.m5',
      chapterId: 'ch3',
      type: 'scenario',
      title: 'The Double-Logged Night',
      emoji: '📋',
      xp: 90,
      story: [
        'A broken update made the island\'s logger write every event TWICE. The elder needs the truth: how many UNIQUE events happened?',
        'The log is ~/log.txt. Count the unique lines and save that number into ~/count.txt.',
      ],
      briefing: [
        'YOUR GOAL: a file ~/count.txt containing the NUMBER of unique log lines (the log has 3 unique events).',
        'Recipe: sort the log | uniq | count with wc -l | write the result with >.',
      ],
      seed: {
        'log.txt': ['tide high', 'gull theft', 'tide high', 'kelp feast', 'gull theft', 'kelp feast', 'tide high'].join('\n'),
      },
      goal: {
        text: 'count.txt exists and contains 3.',
        check: all(
          { kind: 'fileExists', path: '/home/tako/count.txt' },
          { kind: 'fileContains', path: '/home/tako/count.txt', pattern: '\\b3\\b' },
        ),
        hints: {
          idea: 'Build it in pieces at the terminal first: sort log.txt | uniq — do you see 3 lines? Then count them.',
          tool: 'sort log.txt | uniq | wc -l > count.txt',
          example: 'The > redirects the final number INTO the file instead of the screen.',
          solution: 'sort log.txt | uniq | wc -l > count.txt',
        },
      },
    },
  ],
}

export { CHAPTER_3 }
