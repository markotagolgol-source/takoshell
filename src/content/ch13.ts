// ---------------------------------------------------------------------------
// ch13.ts — Deeper Waters (4 missions): addressing depth, traceroute, dig,
// static IPs — the "how addressing really works" layer of networking basics
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_13: Chapter = {
  id: 'ch13',
  title: 'Deeper Waters',
  emoji: '🧮',
  blurb: 'Subnets, private ranges, the road a packet takes, and giving a box a permanent address.',
  missions: [
    {
      id: 'ch13.m1',
      chapterId: 'ch13',
      type: 'guided',
      title: 'The Neighborhood',
      emoji: '🏘️',
      xp: 65,
      briefing: [
        'Charted Waters gave you an address. Now read it like a local: 10.0.0.15/24 means "this machine is .15 in the 10.0.0.x neighborhood" — the /24 is the street sign.',
        'Addresses starting 10.x, 192.168.x or 172.16–31.x are PRIVATE: they exist only inside home/office networks. Every homelab lives on private addresses.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'The quick one-line-per-plug view. Type:',
          cmd: 'ip -br a',
          teach:
            'ip -br a is the brief form of ip a: interface, state, address, one line each. When you just want "what am I and what am I called", this is the fast look.',
          expect: 'lo with 127.0.0.1/8, eth0 UP with 10.0.0.15/24, docker0 DOWN',
          note: '-br means "brief". The long form (ip a) shows the same facts with more noise.',
          check: all(
            { kind: 'cmdRan', pattern: '^ip\\s+-b(r|rief)?\\s+a(\\s+show\\s+eth0)?\\s*$' },
            { kind: 'outputMatches', pattern: '10\\.0\\.0\\.15' },
          ),
        }),
        g({
          id: 's2',
          text: 'Name your street signs out loud: the gateway is 10.0.0.1. Knock on it:',
          cmd: 'ping 10.0.0.1',
          teach:
            'The gateway is the router — the front door of your neighborhood. Pinging it answers "is my own street working?" and is the first check when "the internet is down" (gateway answers = your LAN is fine).',
          expect: 'PING 10.0.0.1 (10.0.0.1) … 0% packet loss — the doorbell works',
          check: all(
            { kind: 'cmdRan', pattern: '^ping( +-\\w+)*( +-c+ +\\d+)?\\s+10\\.0\\.0\\.1\\s*$' },
            { kind: 'outputMatches', pattern: '0% packet loss' },
          ),
        }),
        g({
          id: 's3',
          text: 'One ring only — ping with a count. Type:',
          cmd: 'ping -c 1 weather.island',
          teach:
            'Real ping rings forever until Ctrl+C. The -c N flag says "ring N times, then stop" — the form scripts use, because a script that never exits is a sad script.',
          expect: 'one reply line, then the statistics — done, no Ctrl+C needed',
          check: all(
            { kind: 'cmdRan', pattern: '^ping\\s+-c+\\s*\\d+\\s+(.*/)?weather\\.island\\s*$' },
            { kind: 'outputMatches', pattern: '1 packet[s]? transmitted' },
          ),
        }),
      ],
    },
    {
      id: 'ch13.m2',
      chapterId: 'ch13',
      type: 'guided',
      title: 'The Trail of a Packet',
      emoji: '🧭',
      xp: 70,
      briefing: [
        'Between you and any far machine sit HOPS: your router, your provider, sometimes half the world. traceroute walks the trail and names every hop — the map of WHY "the internet is slow" is slow.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Follow the road to the neighbor server. Type:',
          cmd: 'traceroute homelab',
          teach:
            'traceroute lists every machine a packet passes through on its way, with the time each hop took. Hop 1 is usually your router (the gateway from the last mission). It is THE tool for "where does it break?"',
          expect: '3 hops: the gateway 10.0.0.1, a relay, then homelab',
          note: 'On the internet you often see 10–20 hops and some *** lines — routers that decline to answer. *** here means quiet, not broken.',
          check: all(
            { kind: 'cmdRan', pattern: '^traceroute\\s+(.*/)?homelab\\s*$' },
            { kind: 'outputMatches', pattern: '10\\.0\\.0\\.1' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now trace the road to the island website. Type:',
          cmd: 'traceroute takoshell.io',
          teach:
            'Same command, longer journey: hop 1 is always YOUR router — your machine never talks to the internet directly, it always hands packets to the gateway first. That is the most important fact in home networking.',
          expect: '3 hops again, ending at takoshell.io (10.0.0.9)',
          check: all(
            { kind: 'cmdRan', pattern: '^traceroute\\s+(.*/)?takoshell\\.io\\s*$' },
            { kind: 'outputMatches', pattern: 'takoshell\\.io' },
          ),
        }),
        g({
          id: 's3',
          text: 'Time each leg of the journey with a short ping. Type:',
          cmd: 'ping -c 2 takoshell.io',
          teach:
            'traceroute shows the road; ping times it. Two rings, two round-trip times — if the number jumps around, the road (not the destination) is the suspect.',
          expect: 'two reply lines with times in ms, then 2 transmitted, 2 received',
          check: all(
            { kind: 'cmdRan', pattern: '^ping\\s+-c+\\s*\\d+\\s+(.*/)?takoshell\\.io\\s*$' },
            { kind: 'outputMatches', pattern: '2 packet[s]? transmitted' },
          ),
        }),
      ],
    },
    {
      id: 'ch13.m3',
      chapterId: 'ch13',
      type: 'guided',
      title: 'The Records Room',
      emoji: '📇',
      xp: 70,
      briefing: [
        'DNS is not one answer — it is a card catalog. Each NAME has RECORDS: A = the address, CNAME = "see this other name", MX = "where the mail goes". dig reads the catalog directly.',
        'And one more file completes the picture: /etc/resolv.conf — the note that says WHICH DNS server your machine asks.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Ask who answers your DNS questions. Type:',
          cmd: 'cat /etc/resolv.conf',
          teach:
            '/etc/resolv.conf is tiny but mighty: nameserver lines say which DNS server your machine trusts. The 127.0.0.53 style entry you often see is a local cache relay. If this file is wrong, every lookup is wrong.',
          expect: 'a nameserver line — 10.0.0.2 is the island\'s DNS',
          check: all(
            { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +/etc/resolv\\.conf\\s*$' },
            { kind: 'outputMatches', pattern: 'nameserver' },
          ),
        }),
        g({
          id: 's2',
          text: 'Read the A record — the address itself. Type:',
          cmd: 'dig takoshell.io',
          teach:
            'dig asks DNS directly and prints the raw answer: the QUESTION, the ANSWER SECTION (takoshell.io. IN A 10.0.0.9), and which server replied. A records are the bread and butter of the internet.',
          expect: 'an ANSWER SECTION with takoshell.io. 300 IN A 10.0.0.9',
          note: 'dig queries DNS ONLY — names you put in /etc/hosts are invisible to it. nslookup (the island\'s kinder lookup) checks both.',
          check: all(
            { kind: 'cmdRan', pattern: '^dig\\s+(.*/)?takoshell\\.io\\s*$' },
            { kind: 'outputMatches', pattern: 'IN\\s+A\\t10\\.0\\.0\\.9' },
          ),
        }),
        g({
          id: 's3',
          text: 'Aliases have their own record. Type:',
          cmd: 'dig www.takoshell.io',
          teach:
            'www is usually not its own machine — it is a CNAME ("canonical name"): a pointer to the real name. You get both lines: the alias, then the A record it lands on. Clean renames are why CNAMEs exist.',
          expect: 'www.takoshell.io. IN CNAME takoshell.io. — then the A record',
          check: all(
            { kind: 'cmdRan', pattern: '^dig\\s+(.*/)?www\\.takoshell\\.io\\s*$' },
            { kind: 'outputMatches', pattern: 'CNAME\\ttakoshell\\.io' },
          ),
        }),
        g({
          id: 's4',
          text: 'Ask where the mail goes. Type:',
          cmd: 'dig takoshell.io MX',
          teach:
            'MX ("mail exchanger") is the record email systems read: "to deliver mail for this name, hand it to THIS server". Second argument to dig = record type: A, MX, CNAME… the whole catalog.',
          expect: 'takoshell.io. IN MX 10 mail.takoshell.io — the mail machine',
          check: all(
            { kind: 'cmdRan', pattern: '^dig\\s+(.*/)?takoshell\\.io\\s+[Mm][Xx]\\s*$' },
            { kind: 'outputMatches', pattern: 'MX\\t10 mail\\.takoshell\\.io' },
          ),
        }),
      ],
    },
    {
      id: 'ch13.m4',
      chapterId: 'ch13',
      type: 'puzzle',
      title: 'The Static Dock',
      emoji: '📌',
      xp: 85,
      story: [
        'The dock server\'s address keeps drifting — every reboot it accepts whatever address the network hands out (that is DHCP, the default). But your ssh scripts, port forwards and peace of mind all expect it at ONE address.',
        'The fix every homelabber makes: a STATIC address, written in /etc/netplan/. The harbor master hands you the numbers: address 10.0.0.50/24, gateway 10.0.0.1.',
      ],
      briefing: [
        'YOUR GOAL: write a netplan config at /etc/netplan/99-dock.yaml that sets the static address 10.0.0.50/24 with gateway 10.0.0.1 — then apply it with sudo netplan apply.',
        'The file must contain the address (10.0.0.50/24) and the gateway (10.0.0.1). The file belongs to root: the sudo tee idiom writes it.',
      ],
      goal: {
        text: '/etc/netplan/99-dock.yaml sets 10.0.0.50/24 with gateway 10.0.0.1, and the config has been applied.',
        check: all(
          { kind: 'fileContains', path: '/etc/netplan/99-dock.yaml', pattern: '10\\.0\\.0\\.50/24' },
          { kind: 'fileContains', path: '/etc/netplan/99-dock.yaml', pattern: '10\\.0\\.0\\.1' },
          { kind: 'cmdRan', pattern: '^sudo\\s+netplan\\s+apply\\s*$' },
        ),
        hints: {
          idea: 'A yaml file with the interface (eth0), its addresses, and the gateway — then apply it. The file is root-owned: sudo tee writes it.',
          tool: 'echo with a multi-line yaml, piped through sudo tee into /etc/netplan/99-dock.yaml, then sudo netplan apply',
          example: 'echo -e "network:\\n  ethernets:\\n    eth0:\\n      addresses: [10.0.0.50/24]\\n      routes:\\n        - to: default\\n          via: 10.0.0.1" | sudo tee /etc/netplan/99-dock.yaml   then:   sudo netplan apply',
          solution:
            'echo -e "network:\\n  ethernets:\\n    eth0:\\n      addresses: [10.0.0.50/24]\\n      routes:\\n        - to: default\\n          via: 10.0.0.1" | sudo tee /etc/netplan/99-dock.yaml  then:  sudo netplan apply',
        },
      },
    },
  ],
}

export { CHAPTER_13 }
