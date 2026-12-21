// ---------------------------------------------------------------------------
// ch11.ts — Course 2, Chapter 11: Guarding the Reef (4 missions)
// ss (ports), ufw (firewall), and reading auth logs for intruders
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

/** the brute-force log the inspector missions chew on */
const AUTH_LOG = `Dec 21 02:10:11 takoshell sshd[3111]: Failed password for tako from 203.0.113.66 port 55012 ssh2
Dec 21 02:10:14 takoshell sshd[3111]: Failed password for tako from 203.0.113.66 port 55014 ssh2
Dec 21 02:10:18 takoshell sshd[3112]: Failed password for invalid user admin from 203.0.113.66 port 55016 ssh2
Dec 21 02:10:21 takoshell sshd[3112]: Failed password for invalid user root from 203.0.113.66 port 55018 ssh2
Dec 21 02:10:24 takoshell sshd[3113]: Failed password for invalid user pi from 203.0.113.66 port 55020 ssh2
Dec 21 02:10:27 takoshell sshd[3113]: Failed password for tako from 203.0.113.66 port 55022 ssh2
Dec 21 02:14:51 takoshell sshd[3113]: Accepted password for tako from 10.0.0.15 port 55030 ssh2
Dec 21 02:15:02 takoshell sudo: tako : TTY=pts/0 ; PWD=/home/tako ; USER=root ; COMMAND=/usr/bin/whoami
`

const CHAPTER_11: Chapter = {
  id: 'ch11',
  title: 'Guarding the Reef',
  emoji: '🛡️',
  blurb: 'Ports are doors. Close the ones you don\'t use — and read your logs to catch door-rattlers.',
  missions: [
    {
      id: 'ch11.m1',
      chapterId: 'ch11',
      type: 'guided',
      title: 'Doors & Windows',
      emoji: '🪟',
      xp: 60,
      briefing: [
        'Every listening service opens a PORT — a numbered door into your machine. Homelab rule one: know which doors are open. Rule two: the firewall decides who may knock.',
        'Today: count your open doors with ss, then switch on the firewall ufw — Ubuntu\'s "uncomplicated firewall".',
      ],
      steps: [
        g({
          id: 's1',
          text: 'List the open doors. Type:',
          cmd: 'ss -tln',
          teach:
            'ss -tln shows the ports programs are LISTENING on. Right now: 80 (nginx, the web door). The -t -l -n flags mean tcp, listening, numbers — typed together so often they are one reflex.',
          expect: 'a small table — 0.0.0.0:80 is the web door',
          note: 'Every open port is a way in. Fewer doors, fewer worries.',
          check: all(
            { kind: 'cmdRan', pattern: '^ss( +-[tulnp]+)*\\s*$' },
            { kind: 'outputMatches', pattern: ':80' },
          ),
        }),
        g({
          id: 's2',
          text: 'Ask the firewall how it is doing. Type:',
          cmd: 'sudo ufw status',
          teach:
            'ufw is the firewall front-end. status answers first with one word: inactive. A fresh box ships with the firewall OFF — every door wide open. Believing it is on without checking is how boxes get owned.',
          expect: 'Status: inactive',
          note: 'ufw manages the WHOLE machine — everything is sudo.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s*$' },
            { kind: 'outputMatches', pattern: 'Status: inactive' },
          ),
        }),
        g({
          id: 's3',
          text: 'Close the beach — turn it on. Type:',
          cmd: 'sudo ufw enable',
          teach:
            'enable switches ufw to default-deny-incoming: nothing gets in anymore unless a rule says so. Real ufw warns this can cut your own ssh session and asks y/n — the island answers y for you.',
          expect: 'the y/n warning, then: Firewall is active and enabled on system startup',
          note: 'Heads-up in the output: with no ssh rule yet, ssh is locked out too. Next mission opens it again.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+enable\\s*$' },
            { kind: 'outputMatches', pattern: 'Firewall is active' },
          ),
        }),
        g({
          id: 's4',
          text: 'Read the state of the reef. Type:',
          cmd: 'sudo ufw status verbose',
          teach:
            'verbose shows the default policy: deny (incoming), allow (outgoing). Deny in, allow out — the classic homelab posture. From here on, every open door exists because YOU allowed it.',
          expect: 'Status: active and a Default: deny (incoming), allow (outgoing) line',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s+verbose\\s*$' },
            { kind: 'outputMatches', pattern: 'Default: deny \\(incoming\\)' },
          ),
        }),
      ],
    },
    {
      id: 'ch11.m2',
      chapterId: 'ch11',
      type: 'guided',
      title: 'Open for Business',
      emoji: '🏪',
      xp: 65,
      briefing: [
        'A firewall set to deny-everything is a shop with bricked-up doors. The craft is opening EXACTLY what you need: 22 for ssh, 80 for the web — and closing old, dangerous doors like telnet on 23.',
        'Every rule is one sudo command. Let\'s open for business.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Keep the ssh door open. Type:',
          cmd: 'sudo ufw allow 22/tcp',
          teach:
            'Port 22 tcp is ssh — the rope from chapter 10. Allow it and remote logins survive the firewall. (Shortcut: sudo ufw allow OpenSSH says the same thing by app profile.)',
          expect: 'Rule added',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+allow\\s+(22/tcp|22|OpenSSH)\\s*$' },
            { kind: 'fwRule', pattern: 'allow 22/tcp' },
          ),
        }),
        g({
          id: 's2',
          text: 'Open the web door too. Type:',
          cmd: 'sudo ufw allow 80/tcp',
          teach:
            'Port 80 is plain web (nginx is listening there — you saw it with ss). Homelab dashboards, Plex, game servers: same shape, different number. Port + /tcp or /udp.',
          expect: 'Rule added',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+allow\\s+(80/tcp|80)\\s*$' },
            { kind: 'fwRule', pattern: 'allow 80/tcp' },
          ),
        }),
        g({
          id: 's3',
          text: 'Review the rulebook. Type:',
          cmd: 'sudo ufw status numbered',
          teach:
            'numbered shows the rules with [1] [2] indexes — and "v6" copies for IPv6 (the internet\'s newer address book). Reading the list back after every change is the habit that keeps surprises away.',
          expect: 'a numbered table: 22/tcp ALLOW IN Anywhere, then 80/tcp',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+status\\s+numbered\\s*$' },
            { kind: 'outputMatches', pattern: '22/tcp' },
          ),
        }),
        g({
          id: 's4',
          text: 'Now close an old, rotten door. Type:',
          cmd: 'sudo ufw deny 23/tcp',
          teach:
            'Port 23 is telnet — remote login from 1969, sending passwords unencrypted. Nobody should run it, yet the door keeps rattling on old boxes. deny makes the refusal explicit and logged.',
          expect: 'Rule added',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+deny\\s+(23/tcp|23)\\s*$' },
            { kind: 'fwRule', pattern: 'deny 23/tcp' },
          ),
        }),
      ],
    },
    {
      id: 'ch11.m3',
      chapterId: 'ch11',
      type: 'guided',
      title: 'The Log Inspector',
      emoji: '🔍',
      xp: 70,
      briefing: [
        'Firewalls handle the knocking they can see. The rest leaves fingerprints in /var/log/auth.log — every login attempt, every sudo, every failure. Reading that file calmly is the difference between a homelab and a haunted one.',
        'Last night, something rattled this island\'s doors. Let\'s catch it in the act.',
      ],
      absoluteSeed: { '/var/log/auth.log': AUTH_LOG },
      steps: [
        g({
          id: 's1',
          text: 'Pull the failures out of the noise. Type:',
          cmd: 'sudo grep "Failed password" /var/log/auth.log',
          teach:
            'auth.log is one line per event, and grep prints every line that contains the quoted phrase — the one tool every log investigation starts with. The file is root-readable only, hence sudo (you met it in Charted Waters: run as the superuser, who may read anything).',
          expect: 'six Failed password lines — notice they repeat, fast, same address',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+grep\\s+"Failed password"\\s+/var/log/auth\\.log\\s*$' },
            { kind: 'outputMatches', pattern: 'Failed password' },
          ),
        }),
        g({
          id: 's2',
          text: 'Count the hammering. Type:',
          cmd: 'sudo grep "Failed password" /var/log/auth.log | wc -l',
          teach:
            'The | (pipe) hands grep\'s matches to the next command, and wc -l counts lines — turning a wall of text into ONE number. Six failures in sixteen seconds is not a typo — it is a bot guessing passwords.',
          expect: '6',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+grep\\s+"Failed password"\\s+/var/log/auth\\.log\\s*\\|\\s*wc\\s+-l\\s*$' },
            { kind: 'outputMatches', pattern: '^\\s*6$' },
          ),
        }),
        g({
          id: 's3',
          text: 'Find who did it. Type:',
          cmd: 'sudo grep "Failed password" /var/log/auth.log | grep 203.0.113.66 | head -n 3',
          teach:
            'Every failure names the source address. One address again and again = one attacker, and 203.0.113.66 is it. This is exactly how fail2ban decides to ban: same trick, automated.',
          expect: 'the first three failure lines, all signed 203.0.113.66',
          note: 'Note the pattern: grep the event, then grep the address. You will reuse it forever.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+grep\\s+"Failed password"\\s+/var/log/auth\\.log\\s*\\|\\s*grep\\s+203\\.0\\.113\\.66\\s*\\|\\s*head\\s+-n\\s+3\\s*$' },
            { kind: 'outputMatches', pattern: '203\\.0\\.113\\.66' },
          ),
        }),
      ],
    },
    {
      id: 'ch11.m4',
      chapterId: 'ch11',
      type: 'scenario',
      title: 'Bounce the Freeloader',
      emoji: '🚨',
      xp: 110,
      story: [
        'You caught 203.0.113.66 red-handed in the log — six password guesses in sixteen seconds, then it went quiet. It will be back tonight.',
        'The harbor master is clear: "That address does not get to knock. AT ALL."',
      ],
      briefing: [
        'YOUR GOAL: the firewall must be ACTIVE, and it must DENY everything from 203.0.113.66 — not just a port: the whole address.',
        'ufw can ban an address outright: deny from ADDRESS. Two sudo commands stand between the bot and the reef.',
      ],
      absoluteSeed: { '/var/log/auth.log': AUTH_LOG },
      goal: {
        text: 'ufw is enabled AND carries a rule denying all traffic from 203.0.113.66.',
        check: all(
          { kind: 'fwEnabled', enabled: true },
          { kind: 'fwRule', pattern: 'deny from 203\\.0\\.113\\.66' },
        ),
        hints: {
          idea: 'Two facts must hold at once: the firewall is on, and the address is banned. Check with sudo ufw status.',
          tool: 'sudo ufw enable  ·  sudo ufw deny from 203.0.113.66',
          example: 'sudo ufw deny from 203.0.113.66  — then  sudo ufw status  shows "Anywhere  DENY IN  203.0.113.66"',
          solution: 'sudo ufw enable  then:  sudo ufw deny from 203.0.113.66   (order does not matter)',
        },
      },
    },
  ],
}

export { CHAPTER_11 }
