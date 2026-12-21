// ---------------------------------------------------------------------------
// ch09.ts — Course 2, Chapter 9: Charted Waters (4 missions)
// networking basics: interfaces, addresses, the gateway, DNS and /etc/hosts
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_9: Chapter = {
  id: 'ch9',
  title: 'Charted Waters',
  emoji: '🗺️',
  blurb: 'Find your address, your gateway, and name your own islands (DNS & /etc/hosts).',
  missions: [
    {
      id: 'ch9.m1',
      chapterId: 'ch9',
      type: 'guided',
      title: "What's My Address",
      emoji: '📮',
      xp: 60,
      story: [
        'A penguin in a tiny gi meets you at the dock and points east, past Shell Island: a little harbor called HOME-LAB, where people keep their own servers.',
        '"First rule of sailing," he says: "know where YOU are before you point anywhere else."',
      ],
      briefing: [
        'Every machine on a network has an ADDRESS — an IP address — so packets know where to go. On a homelab, you will type these numbers into configs by hand, so let\'s find yours.',
        'This course starts from zero: every tool you need shows up exactly when you need it, explained in one line. The command today is ip (short and famous). No sudo needed yet: looking is free.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Show this machine\'s network hardware and addresses. Type:',
          cmd: 'ip a',
          teach:
            'ip a lists your interfaces — the network "plugs" — and the IP address on each. eth0 is the wired plug; lo (127.0.0.1) is "this machine, talking to itself". Every homelab diary starts with ip a.',
          expect: 'a list: lo with 127.0.0.1/8, eth0 with 10.0.0.15/24, and docker0 waiting patiently',
          note: '10.0.0.15 is THIS island\'s address. The /24 means the neighborhood is 10.0.0.x.',
          check: all(
            { kind: 'cmdRan', pattern: '^ip\\s+(a|addr|address)(\\s+show\\s+eth0)?\\s*$' },
            { kind: 'outputMatches', pattern: '10\\.0\\.0\\.15' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now find the way OUT — where packets leave for other networks. Type:',
          cmd: 'ip route',
          teach:
            'ip route shows the routes. The important line starts with "default via" — the GATEWAY, the door to every other network. On your homelab, that is usually your router.',
          expect: 'default via 10.0.0.1 dev eth0 — 10.0.0.1 is the gateway',
          note: 'Half of all "why is the internet down?" checks start with ip route.',
          check: all(
            { kind: 'cmdRan', pattern: '^ip\\s+(route|r)\\s*$' },
            { kind: 'outputMatches', pattern: 'default via 10\\.0\\.0\\.1' },
          ),
        }),
        g({
          id: 's3',
          text: 'Machines have names as well as numbers. Ask for it:',
          cmd: 'hostname',
          teach:
            'hostname prints this machine\'s name. People name their homelab boxes (homelab, dock, backup…) because "10.0.0.15 which one was that?" gets old fast.',
          expect: 'takoshell',
          check: all(
            { kind: 'cmdRan', pattern: '^hostname\\s*$' },
            { kind: 'outputMatches', pattern: '^takoshell$' },
          ),
        }),
      ],
    },
    {
      id: 'ch9.m2',
      chapterId: 'ch9',
      type: 'guided',
      title: 'The Island Phone Book',
      emoji: '📖',
      xp: 65,
      briefing: [
        'Names are for humans; addresses are for machines. Something has to translate — that is DNS, the internet\'s phone book. Every machine also keeps a private mini phone book: /etc/hosts.',
        '/etc/hosts is checked BEFORE the internet\'s DNS. On a homelab it is how you give your own boxes names like dock.local.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Ask the name server where takoshell.io lives. Type:',
          cmd: 'nslookup takoshell.io',
          teach:
            'nslookup asks a DNS server: "what address belongs to this name?" It answers with an Address: line. When a site "does not resolve", this is the command you reach for.',
          expect: 'a Server: line, then a Non-authoritative answer with Address: 10.0.0.9',
          check: all(
            { kind: 'cmdRan', pattern: '^nslookup\\s+takoshell\\.io\\s*$' },
            { kind: 'outputMatches', pattern: '10\\.0\\.0\\.9' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now read the LOCAL phone book. Type:',
          cmd: 'cat /etc/hosts',
          teach:
            'cat prints a file\'s contents straight into the terminal. The file /etc/hosts maps names to addresses on THIS machine only, and is checked before DNS — the original phone book, and still the fastest way to name your own machines.',
          expect: 'a few lines: an address, then a name — localhost, shellfu.io, weather.island, homelab',
          note: 'See the homelab line? This island already knows its neighbor.',
          check: all(
            { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +/etc/hosts\\s*$' },
            { kind: 'outputMatches', pattern: 'homelab' },
          ),
        }),
        g({
          id: 's3',
          text: 'Add a name of your own: the dock, at 10.0.0.21. Type:',
          cmd: 'echo "10.0.0.21 dock" | sudo tee -a /etc/hosts',
          teach:
            'Three new friends in one line. echo prints your text; the | (pipe) hands that text to the next command; tee writes what it receives into a file AND prints it (-a = append). sudo ("superuser do") runs tee as root — /etc/hosts belongs to root, so the write needs it. The classic trap: sudo echo … >> file does NOT work, because >> runs as YOU. Every homelabber learns this once.',
          expect: 'your line printed back, and (silence about errors)',
          note: 'One line per name: ADDRESS, then whitespace, then NAME.',
          check: all(
            { kind: 'cmdRan', pattern: '^echo\\s+.+\\|\\s*sudo\\s+tee\\s+-a\\s+/etc/hosts\\s*$' },
            { kind: 'fileContains', path: '/etc/hosts', pattern: '10\\.0\\.0\\.21\\s+dock' },
          ),
        }),
        g({
          id: 's4',
          text: 'Call the new name and see if anyone answers. Type:',
          cmd: 'ping dock',
          teach:
            'ping dock now works — the shell reads /etc/hosts, finds 10.0.0.21, and gets replies. You just taught YOUR machine a name. That is half of what a homelab admin does all day.',
          expect: 'PING dock (10.0.0.21) … 0% packet loss',
          check: all(
            { kind: 'cmdRan', pattern: '^ping( +-\\w+)*\\s+dock\\s*$' },
            { kind: 'outputMatches', pattern: '0% packet loss' },
          ),
        }),
      ],
    },
    {
      id: 'ch9.m3',
      chapterId: 'ch9',
      type: 'puzzle',
      title: 'Name That Boathouse',
      emoji: '🗝️',
      xp: 75,
      story: [
        'The harbor master squints at a slip of paper: "The boathouse sits at 10.0.0.31. Addresses are for accountants. Give it a NAME so the ferry can call it."',
        'The name shall be: boathouse',
      ],
      briefing: [
        'YOUR GOAL: make ping boathouse work — it must answer with 0% packet loss, and /etc/hosts must carry the line 10.0.0.31 boathouse.',
        'You own every tool already: you did this exact trick two missions ago. Finish by CALLING the name (the last command should be ping boathouse).',
      ],
      goal: {
        text: '/etc/hosts maps boathouse to 10.0.0.31, and ping boathouse answers with 0% packet loss.',
        check: all(
          { kind: 'fileContains', path: '/etc/hosts', pattern: '10\\.0\\.0\\.31\\s+boathouse' },
          { kind: 'cmdRan', pattern: '^ping( +-\\w+)*\\s+boathouse\\s*$' },
          { kind: 'outputMatches', pattern: '0% packet loss' },
        ),
        hints: {
          idea: 'The phone book is /etc/hosts. Add one line — address, then name — then call the name out loud (ping).',
          tool: 'echo with a pipe into sudo tee -a /etc/hosts, then ping.',
          example: 'echo "10.0.0.31 boathouse" | sudo tee -a /etc/hosts   then:   ping boathouse',
          solution: 'echo "10.0.0.31 boathouse" | sudo tee -a /etc/hosts  then:  ping boathouse',
        },
      },
    },
    {
      id: 'ch9.m4',
      chapterId: 'ch9',
      type: 'playground',
      title: 'Tide Tables',
      emoji: '🌊',
      xp: 30,
      briefing: [
        'No steps. Poke the water: names, addresses, routes. The tide table rewards the curious.',
        'Complete the mission by running at least 6 DIFFERENT commands. Start from the suggestions — they are the honest first checks on any new machine.',
      ],
      suggestions: [
        'ip a (your address, again — until it is muscle memory)',
        'ip route (where packets leave the island)',
        'nslookup weather.island (the island forecasts live there)',
        'cat /etc/hosts (the local phone book)',
        'ping weather.island (anyone home?)',
        'hostname and uname -n (two ways to ask the machine its name)',
        'man ip (yes, ip has a manual — a long one)',
        'history',
      ],
      goal: {
        text: 'Run at least 6 different commands.',
        check: { kind: 'distinctCmds', min: 6 },
        hints: {
          idea: 'Any commands count; the suggestion list is a good start.',
          tool: 'ip, nslookup, ping, hostname, uname, man… all fair.',
          example: 'ip a, ip route, nslookup weather.island, ping weather.island, hostname, uname -n',
          solution: 'There is no single solution — explore!',
        },
      },
    },
  ],
}

export { CHAPTER_9 }
