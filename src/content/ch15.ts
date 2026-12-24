// ---------------------------------------------------------------------------
// ch15.ts — Night Watch (4 missions): fail2ban, rate limiting, updates, vitals
// the "keep a server healthy and boring" layer of security basics
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const QUIET_LOG = `Mar 02 01:14:09 takoshell sshd[7011]: Failed password for tako from 192.0.2.44 port 55001 ssh2
Mar 02 01:41:52 takoshell sshd[7011]: Failed password for tako from 192.0.2.44 port 55003 ssh2
Mar 02 02:03:17 takoshell sshd[7012]: Failed password for invalid user admin from 192.0.2.44 port 55005 ssh2
Mar 02 02:44:03 takoshell sshd[7012]: Accepted password for tako from 10.0.0.15 port 55020 ssh2
`

const CHAPTER_15: Chapter = {
  id: 'ch15',
  title: 'Night Watch',
  emoji: '🌙',
  blurb: 'Bots get throttled, updates get installed, and the three vital signs of a healthy server.',
  missions: [
    {
      id: 'ch15.m1',
      chapterId: 'ch15',
      type: 'guided',
      title: 'The Guard Dog',
      emoji: '🐕',
      xp: 70,
      briefing: [
        'You banned one rattler by hand in Bounce the Freeloader. But rattlers keep coming while you sleep. fail2ban is the guard dog: it reads /var/log/auth.log, and after a few failures it bans the address FOR you.',
        'Install it, then inspect its kennel.',
      ],
      absoluteSeed: { '/var/log/auth.log': QUIET_LOG },
      steps: [
        g({
          id: 's1',
          text: 'Hire the guard dog. Type:',
          cmd: 'sudo apt install fail2ban',
          teach:
            'fail2ban is a package like any other (apt installs it system-wide). Unlike a toy, it is a SERVICE: it starts watching /var/log/auth.log the moment it lands.',
          expect: 'Setting up fail2ban… and a line about watching the log',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+fail2ban\\s*$' },
            { kind: 'pkgInstalled', name: 'fail2ban' },
          ),
        }),
        g({
          id: 's2',
          text: 'Peek into the kennel. Type:',
          cmd: 'sudo fail2ban-client status sshd',
          teach:
            'fail2ban-client talks to the running guard dog. status sshd shows its ledger: how many failures it counted and WHICH addresses it already banned — no hand-written sudo ufw deny needed, it did the work while you read this sentence.',
          expect: 'the sshd jail report — a Banned IP list with the rattler from the log',
          note: 'That IP got banned for a few failed passwords, not one. fail2ban counts before it bites.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+fail2ban-client\\s+status\\s+sshd\\s*$' },
            { kind: 'outputMatches', pattern: 'Banned IP list' },
          ),
        }),
        g({
          id: 's3',
          text: 'And confirm the service is on duty. Type:',
          cmd: 'systemctl status fail2ban',
          teach:
            'Services run under systemd, the machine\'s butler: systemctl status UNIT shows whether it is active (running) right now. From this point on, most homelab troubleshooting is "is the service active?" — this is how you ask.',
          expect: '● fail2ban.service … Active: active (running)',
          note: 'A green "active (running)" is the phrase to look for. "inactive (dead)" means the dog is asleep.',
          check: all(
            { kind: 'cmdRan', pattern: '^systemctl\\s+status\\s+(fail2ban|fail2ban\\.service)\\s*$' },
            { kind: 'outputMatches', pattern: 'active \\(running\\)' },
          ),
        }),
      ],
    },
    {
      id: 'ch15.m2',
      chapterId: 'ch15',
      type: 'guided',
      title: 'Rate Limit',
      emoji: '🚦',
      xp: 65,
      briefing: [
        'A full DENY on port 22 bans everyone. There is a middle setting: ufw limit — ALLOW, but if one address knocks more than a handful of times in a minute, drop it. Password guessers hit a wall; you keep logging in.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Put the ssh door on a governor. Type:',
          cmd: 'sudo ufw limit 22/tcp',
          teach:
            'ufw limit 22/tcp allows normal logins but throttles addresses that connect over and over — the shape of a brute-force attack. It replaces a plain allow on the same port.',
          expect: 'Rule added',
          note: 'limit is the homelab sweet spot for ssh: open enough for you, hostile to bots.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+limit\\s+(22/tcp|22)\\s*$' },
            { kind: 'fwRule', pattern: 'limit 22/tcp' },
          ),
        }),
        g({
          id: 's2',
          text: 'Read the rulebook back. Type:',
          cmd: 'sudo ufw status verbose',
          teach:
            'The status shows 22/tcp LIMIT IN — a rule that allows the polite and punishes the hammering. A firewall is not set-and-forget: read it back after every change.',
          expect: 'Status: active … 22/tcp LIMIT IN Anywhere',
          note: 'The firewall must be ENABLED for rules to bite — sudo ufw enable if status says inactive.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s+verbose\\s*$' },
            { kind: 'outputMatches', pattern: 'LIMIT IN' },
          ),
        }),
        g({
          id: 's3',
          text: 'Turn the walls on if they are not already. Type:',
          cmd: 'sudo ufw enable',
          teach:
            'enable activates the rulebook. Rules added while inactive are staged — this is the moment they become real. Guard dog + rate limit + firewall: the night watch is on duty.',
          expect: 'the y/n note, then: Firewall is active and enabled on system startup',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+enable\\s*$' },
            { kind: 'fwEnabled', enabled: true },
          ),
        }),
      ],
    },
    {
      id: 'ch15.m3',
      chapterId: 'ch15',
      type: 'guided',
      title: 'Patching the Hull',
      emoji: '🩹',
      xp: 65,
      briefing: [
        'Most break-ins do not use clever hacks — they use OLD software with a known hole that a patch already fixed. Updating is the single highest-value security chore on any server.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Refresh the catalog. Type:',
          cmd: 'sudo apt update',
          teach:
            'update re-downloads the catalog of what is available (installs nothing). Always update the catalog first — you are about to ask apt "what needs fixing?" and it answers from that catalog.',
          expect: 'Hit: lines, and "All packages are up to date."',
          check: { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+update\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Install the fixes. Type:',
          cmd: 'sudo apt upgrade',
          teach:
            'apt upgrade installs the newer versions of everything you already have — the patches. Fewer known holes, same machine. Run it weekly (or let unattended-upgrades do it while you sleep).',
          expect: 'a list of upgraded packages — curl, openssl, libssl3 on the island',
          note: 'update = refresh the menu. upgrade = eat what the menu recommends. Two different verbs, two different jobs.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+upgrade\\s*$' },
            { kind: 'outputMatches', pattern: 'upgraded' },
          ),
        }),
        g({
          id: 's3',
          text: 'Ask again — the hull is clean now. Type:',
          cmd: 'sudo apt upgrade',
          teach:
            'The second run answers "0 upgraded — all packages are up to date". A quiet upgrade is the sound of a patched server. Boring is the goal.',
          expect: '0 upgraded, 0 newly installed — all packages are up to date',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+upgrade\\s*$' },
            { kind: 'outputMatches', pattern: 'up to date' },
          ),
        }),
      ],
    },
    {
      id: 'ch15.m4',
      chapterId: 'ch15',
      type: 'guided',
      title: 'Watching the Vitals',
      emoji: '💓',
      xp: 70,
      // the step's "You should see" quotes 22% — make df -h show exactly that
      disk: { totalMb: 20480, baselineMb: 4506 },
      briefing: [
        'A sick server almost always complains in one of three places: LOAD (too much work), MEMORY (not enough room), or DISK (full). Three commands read all three vital signs — the first things any operator runs on a wheezing box.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Pulse check: how busy is the machine? Type:',
          cmd: 'uptime',
          teach:
            'uptime shows how long the box has been up and the LOAD AVERAGE (three numbers = 1, 5, 15 minutes of queued work). Rule of thumb: stay near or below the CPU core count. 0.10 is a napping server.',
          expect: 'up 3 days … load average: 0.10, 0.08, 0.02',
          check: all(
            { kind: 'cmdRan', pattern: '^uptime\\s*$' },
            { kind: 'outputMatches', pattern: 'load average' },
          ),
        }),
        g({
          id: 's2',
          text: 'Lungs: how much memory is free? Type:',
          cmd: 'free -h',
          teach:
            'free -h shows memory (-h = human sizes). The column that matters is available — what programs can still grab. When available shrinks to near zero, servers start swapping and everything crawls.',
          expect: 'Mem: 3.8Gi total … 2.3Gi available — plenty of room',
          check: all(
            { kind: 'cmdRan', pattern: '^free( +-[a-z]+)*\\s*$' },
            { kind: 'outputMatches', pattern: 'Mem:' },
          ),
        }),
        g({
          id: 's3',
          text: 'And the classic killer: disk space. Type:',
          cmd: 'df -h',
          teach:
            'df -h shows the filesystems and their Use%. A FULL disk is the most common homelab outage of all — logs and backups grow until the machine cannot even write. Above ~85% is a reason to act, not a vibe.',
          expect: '/dev/vda1 at 22% Use% — plenty of sea room',
          note: 'You met df in chapter 2 for finding files; here it finds incidents.',
          check: all(
            { kind: 'cmdRan', pattern: '^df( +-[a-z]+)*\\s*$' },
            { kind: 'outputMatches', pattern: 'Use%' },
          ),
        }),
      ],
    },
  ],
}

export { CHAPTER_15 }
