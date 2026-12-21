// ---------------------------------------------------------------------------
// ch12.ts — Course 2, Chapter 12: Tako's Homelab (4 missions)
// the capstone: hostname, install+expose sshd, and the final boss checklist
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const BOSS_LOG = `Dec 20 23:58:01 takoshell sshd[4207]: Failed password for tako from 198.51.100.7 port 61020 ssh2
Dec 20 23:58:04 takoshell sshd[4207]: Failed password for invalid user admin from 198.51.100.7 port 61022 ssh2
Dec 20 23:58:07 takoshell sshd[4208]: Failed password for invalid user ubuntu from 198.51.100.7 port 61024 ssh2
Dec 20 23:58:10 takoshell sshd[4208]: Failed password for root from 198.51.100.7 port 61026 ssh2
Dec 21 00:01:19 takoshell sshd[4209]: Accepted password for tako from 10.0.0.15 port 61040 ssh2
`

const CHECKLIST = `~ The Fresh Box Checklist ~
A homelab box is not "a computer with dreams". It is five checks, done in order:

  1. Name it.            sudo hostnamectl set-hostname homelab
  2. Give it a door.     sudo apt install openssh-server
  3. Allow the door.     sudo ufw allow OpenSSH     (before enabling!)
  4. Raise the walls.    sudo ufw enable
  5. Ban last night's rattler.  sudo ufw deny from ATTACKER-IP
        (grep /var/log/auth.log — the address is in there)

Proof of life:  ssh tako@localhost hostname
When it answers with your new name — the box is yours.

                     — pinned to the crate by Elder Tux
`

const CHAPTER_12: Chapter = {
  id: 'ch12',
  title: "Tako's Homelab",
  emoji: '🏝️',
  blurb: 'The graduation run: name a fresh box, open exactly one door, get in. Then it\'s yours.',
  missions: [
    {
      id: 'ch12.m1',
      chapterId: 'ch12',
      type: 'guided',
      title: 'Name the Beast',
      emoji: '🏷️',
      xp: 60,
      briefing: [
        'A crate arrived at the dock: one fresh box, no name, no doors. Homelab rule zero: NAME it — every machine you own gets a name, or your spreadsheets become your life.',
        'Today\'s tool is hostnamectl — it shows and sets the machine\'s name.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Read the fresh box\'s papers. Type:',
          cmd: 'hostnamectl',
          teach:
            'hostnamectl prints the machine\'s identity card: hostname, OS, kernel. On any unfamiliar box this is a friendly first look — no sudo needed to look.',
          expect: 'Static hostname: takoshell, plus OS and kernel lines',
          check: all(
            { kind: 'cmdRan', pattern: '^hostnamectl(\\s+status)?\\s*$' },
            { kind: 'outputMatches', pattern: 'Static hostname: takoshell' },
          ),
        }),
        g({
          id: 's2',
          text: 'Give the crate its name. Type:',
          cmd: 'sudo hostnamectl set-hostname homelab',
          teach:
            'set-hostname renames the machine system-wide — it even rewrites /etc/hostname for you. From now on your prompt reads tako@homelab. Naming things is not cosmetic: logs, ssh, and your own sanity all use it.',
          expect: '(silence — but look at your prompt: it says tako@homelab now)',
          note: 'Real machines: already-open shells keep the old name; new shells take the new one. The island updates the prompt live.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+hostnamectl\\s+set-hostname\\s+homelab\\s*$' },
            { kind: 'hostnameIs', name: 'homelab' },
          ),
        }),
        g({
          id: 's3',
          text: 'Check it stuck to the config file. Type:',
          cmd: 'cat /etc/hostname',
          teach:
            'The name lives in /etc/hostname — hostnamectl edited the file for you. On distros without hostnamectl you would edit this file by hand (now you know where the name hides).',
          expect: 'homelab',
          check: all(
            { kind: 'cmdRan', pattern: '^cat( +-\\w+)*\\s+/etc/hostname\\s*$' },
            { kind: 'outputMatches', pattern: '^homelab$' },
          ),
        }),
      ],
    },
    {
      id: 'ch12.m2',
      chapterId: 'ch12',
      type: 'guided',
      title: 'Commission the Server',
      emoji: '⚙️',
      xp: 75,
      briefing: [
        'A homelab box becomes a SERVER when other machines can log in to it. That means installing openssh-server — chapter 10\'s rope, now pointed the other way: at THIS machine.',
        'Then the safety dance: allow the ssh door through the firewall BEFORE raising the walls (locking yourself out of your own new box is a rite of passage — let\'s skip it).',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Refresh the package catalog. Type:',
          cmd: 'sudo apt update',
          teach:
            'apt is this distro\'s package manager: software lives in curated online catalogs (repositories), and apt fetches, installs, and removes it. update re-downloads the catalog of what is available — it installs nothing — and needs sudo because the catalog is system-wide. On a real homelab this is the first command after any fresh install.',
          expect: 'Hit: lines, and "All packages are up to date."',
          check: { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+update\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Install the door program. Type:',
          cmd: 'sudo apt install openssh-server',
          teach:
            'apt install downloads and sets up a package system-wide. openssh-server is the program that ACCEPTS ssh logins — chapter 10 used the ssh client to connect OUT, this is the other half. Installing it starts sshd, and this box becomes somebody else\'s "far machine".',
          expect: 'Reading package lists… Unpacking openssh-server… Setting up openssh-server…',
          note: 'Unlike a toy package (cowsay, sl), this one is a SERVICE — after install, a program listens on the network. You will verify that in two steps.',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+openssh-server\\s*$' },
            { kind: 'pkgInstalled', name: 'openssh-server' },
          ),
        }),
        g({
          id: 's3',
          text: 'Allow the ssh door through the firewall. Type:',
          cmd: 'sudo ufw allow OpenSSH',
          teach:
            'OpenSSH is an app profile — ufw knows which ports ssh needs (22/tcp) and writes the rule for you. This goes BEFORE enable, or the firewall locks the very door you just installed.',
          expect: 'Rule added (with a note that it takes hold the moment you enable)',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+ufw\\s+allow\\s+(OpenSSH|22/tcp|22)\\s*$' },
            { kind: 'fwRule', pattern: 'allow 22/tcp' },
          ),
        }),
        g({
          id: 's4',
          text: 'See the new door standing open. Type:',
          cmd: 'ss -tln',
          teach:
            'The chapter 11 reflex pays off: port 22 now LISTENS. Verify doors with your own eyes after every change — the output table never lies, even when you do.',
          expect: 'the table now includes 0.0.0.0:22 — the ssh door, open for business',
          check: all(
            { kind: 'cmdRan', pattern: '^ss( +-[tulnp]+)*\\s*$' },
            { kind: 'outputMatches', pattern: ':22' },
          ),
        }),
      ],
    },
    {
      id: 'ch12.m3',
      chapterId: 'ch12',
      type: 'scenario',
      title: 'FINAL BOSS: The Homelab Checklist',
      emoji: '🏰',
      xp: 150,
      badge: 'homelab-ready',
      story: [
        'The crate is open. The checklist is pinned inside the lid. And the log already shows last night\'s door-rattler circling: 198.51.100.7.',
        'Elder Tux says nothing. He just points at the checklist, then at you.',
      ],
      briefing: [
        'YOUR GOAL: finish the whole checklist on this fresh box — name it homelab, install the ssh server, allow OpenSSH through the firewall, enable the firewall, ban the rattler from the log — then prove you can get in: ssh tako@localhost hostname must print homelab.',
        'Start with cat .checklist.txt. Every single move is one you have done before. This is the exam, and it is graded by the machine.',
      ],
      seed: { '.checklist.txt': CHECKLIST },
      absoluteSeed: { '/var/log/auth.log': BOSS_LOG },
      goal: {
        text: 'hostname is homelab · openssh-server installed · ufw enabled with OpenSSH allowed · the rattler 198.51.100.7 denied · ssh tako@localhost hostname prints homelab.',
        check: all(
          { kind: 'hostnameIs', name: 'homelab' },
          { kind: 'pkgInstalled', name: 'openssh-server' },
          { kind: 'fwEnabled', enabled: true },
          { kind: 'fwRule', pattern: 'allow 22/tcp' },
          { kind: 'fwRule', pattern: 'deny from 198\\.51\\.100\\.7' },
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@localhost\\s+hostname\\s*$' },
          { kind: 'outputMatches', pattern: '^homelab$' },
        ),
        hints: {
          idea: 'Five checklist items, then one proof. Read cat .checklist.txt — it literally lists the commands in order.',
          tool: 'hostnamectl · apt install · ufw allow · ufw enable · ufw deny from · ssh localhost',
          example: 'grep /var/log/auth.log for Failed password to find the rattler\'s address first',
          solution:
            'sudo hostnamectl set-hostname homelab  ·  sudo apt install openssh-server  ·  sudo ufw allow OpenSSH  ·  sudo ufw enable  ·  sudo grep "Failed password" /var/log/auth.log (find 198.51.100.7)  ·  sudo ufw deny from 198.51.100.7  ·  ssh tako@localhost hostname',
        },
      },
    },
    {
      id: 'ch12.m4',
      chapterId: 'ch12',
      type: 'playground',
      title: 'The Free Lab',
      emoji: '🛋️',
      xp: 30,
      briefing: [
        'The box is yours. Wander it like an owner: addresses, doors, rules, the far neighbor, the logs. Nothing here can break — the reef resets.',
        'Complete the mission by running at least 6 DIFFERENT commands. The suggestions are an owner\'s walk-around.',
      ],
      absoluteSeed: { '/var/log/auth.log': BOSS_LOG },
      suggestions: [
        'ip a (whose box is this again?)',
        'ss -tlnp (doors, with the programs behind them)',
        'sudo ufw status numbered (your rulebook)',
        'ssh tako@homelab df -h (the neighbor\'s disk)',
        'sudo cat /var/log/auth.log (who came knocking?)',
        'sudo grep "Failed password" /var/log/auth.log | wc -l (how hard?)',
        'hostnamectl (the identity card, post-rename)',
        'man ufw (the wall has a manual)',
      ],
      goal: {
        text: 'Run at least 6 different commands.',
        check: { kind: 'distinctCmds', min: 6 },
        hints: {
          idea: 'Any commands count; the suggestion list is the owner\'s walk-around.',
          tool: 'ip, ss, ufw, ssh, grep, hostnamectl — your whole homelab kit.',
          example: 'ip a, ss -tlnp, sudo ufw status numbered, ssh tako@homelab df -h, hostnamectl, sudo tail /var/log/auth.log',
          solution: 'There is no single solution — explore!',
        },
      },
    },
  ],
}

export { CHAPTER_12 }
