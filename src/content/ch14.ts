// ---------------------------------------------------------------------------
// ch14.ts — The Long Rope (4 missions): ssh config aliases, rsync, tunnels,
// and the host-key-changed moment every homelabber meets
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_14: Chapter = {
  id: 'ch14',
  title: 'The Long Rope',
  emoji: '⚓',
  blurb: 'ssh mastery: aliases you can type, backups that only send changes, tunnels, and surviving a rebuilt server.',
  missions: [
    {
      id: 'ch14.m1',
      chapterId: 'ch14',
      type: 'guided',
      title: 'The Address Book',
      emoji: '📖',
      xp: 65,
      briefing: [
        'Typing ssh tako@10.0.0.7 every time is for accountants. ssh reads a personal address book: ~/.ssh/config — you write an alias once, then just `ssh lab`.',
        'The file is yours (no sudo): plain echo lines or nano both work.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Make ssh\'s home folder first (ssh only creates it after its first key). Type:',
          cmd: 'mkdir -p ~/.ssh',
          teach:
            '~/.ssh is where ssh keeps everything personal: keys, known hosts, and the address book you are about to write. -p means "create it, and stay quiet if it already exists".',
          expect: '(silence — the folder exists now)',
          check: all(
            { kind: 'cmdRan', pattern: '^mkdir\\s+(-p\\s+)?~?/?\\.ssh\\s*$' },
            { kind: 'fileExists', path: '/home/tako/.ssh', fileKind: 'dir' },
          ),
        }),
        g({
          id: 's2',
          text: 'Open your ssh address book. Type:',
          cmd: 'nano ~/.ssh/config',
          teach:
            '~/.ssh/config is ssh\'s own settings file — per-user, no sudo. `Host NAME` starts an entry; the lines below it (HostName, User) fill it in.',
          expect: 'nano opens an empty ~/.ssh/config',
          check: { kind: 'cmdRan', pattern: '^nano\\s+~?/?\\.ssh/config\\s*$' },
        }),
        g({
          id: 's3',
          text: 'Write the lab entry — EXACTLY these three lines, then Ctrl+O, Enter, Ctrl+X:',
          cmd: 'Host lab   /   HostName 10.0.0.7   /   User tako',
          teach:
            'Line 1 names the alias (lab). Line 2: the real address to dial. Line 3: the user to log in as. Indentation is a convention, not a rule — ssh reads either way.',
          expect: 'back at the prompt',
          note: 'Type it as three lines:  Host lab  /  HostName 10.0.0.7  /  User tako',
          check: all(
            { kind: 'fileExists', path: '/home/tako/.ssh/config' },
            { kind: 'fileContains', path: '/home/tako/.ssh/config', pattern: 'HostName\\s+10\\.0\\.0\\.7' },
          ),
        }),
        g({
          id: 's4',
          text: 'Now the payoff — dial by nickname. Type:',
          cmd: 'ssh lab hostname',
          teach:
            'ssh found `lab` in your config, expanded it to tako@10.0.0.7, connected, and ran hostname over there. From now on it is ssh lab EVERYTHING — scp lab:…, rsync lab:… too. This is why configs exist.',
          expect: 'homelab — the far machine answers to its new nickname',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+lab\\s+hostname\\s*$' },
            { kind: 'outputMatches', pattern: '^homelab$' },
          ),
        }),
        g({
          id: 's5',
          text: 'And a plain visit answers to the alias too. Type:',
          cmd: 'ssh lab',
          teach:
            'One word, whole journey: alias → address → user → key. Address books are the difference between "I ssh sometimes" and "I run a fleet".',
          expect: 'the welcome banner — authenticated with YOUR key',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+lab\\s*$' },
            { kind: 'outputMatches', pattern: 'Welcome to TakoShell OS' },
          ),
        }),
      ],
    },
    {
      id: 'ch14.m2',
      chapterId: 'ch14',
      type: 'guided',
      title: 'The Shipyards Backup',
      emoji: '🔄',
      xp: 70,
      briefing: [
        'scp ships whole files every time. rsync is the harbor barge: it compares, and sends ONLY what changed. Second backup of the same data = almost nothing travels. This is the tool behind most homelab backup scripts.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Some loot worth backing up. Type:',
          cmd: 'echo "dock loot: rope, bucket, two bells" > loot.txt',
          teach:
            'The > redirect writes echo\'s words into a file (your one-line file maker). Today it is the treasure; in real life it is Documents, photos, configs.',
          expect: '(silence — loot.txt exists now)',
          check: all(
            { kind: 'cmdRan', pattern: '^echo\\s+.+\\s*>\\s*loot\\.txt\\s*$' },
            { kind: 'fileContains', path: '/home/tako/loot.txt', pattern: 'loot' },
          ),
        }),
        g({
          id: 's2',
          text: 'Barge it across. Type:',
          cmd: 'rsync loot.txt tako@homelab:~/',
          teach:
            'rsync SOURCE DESTINATION — same shape as scp, same rope. First run sends everything; the extra brains show on the NEXT run.',
          expect: 'sending incremental file list / loot.txt / sent … bytes',
          note: 'rsync works with ssh aliases too: rsync loot.txt lab:~/ once your address book exists.',
          check: all(
            { kind: 'cmdRan', pattern: '^rsync\\s+loot\\.txt\\s+tako@homelab:\\S*\\s*$' },
            { kind: 'outputMatches', pattern: 'loot\\.txt' },
          ),
        }),
        g({
          id: 's3',
          text: 'Barge it again — watch it say no. Type:',
          cmd: 'rsync loot.txt tako@homelab:~/',
          teach:
            'Same command, second run: "nothing new — contents match, rsync sent nothing". THIS is why rsync owns the backup world: backups every night cost almost nothing after the first.',
          expect: 'a nothing-new line instead of the transfer — dedup is the superpower',
          check: all(
            { kind: 'cmdRan', pattern: '^rsync\\s+loot\\.txt\\s+tako@homelab:\\S*\\s*$' },
            { kind: 'outputMatches', pattern: 'nothing new' },
          ),
        }),
        g({
          id: 's4',
          text: 'Verify the treasure landed. Type:',
          cmd: 'ssh tako@homelab cat loot.txt',
          teach:
            'Trust output, not hope — read it back from the far side. Verify-after-backup is the habit that separates professionals from optimists.',
          expect: 'dock loot: rope, bucket, two bells',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+cat\\s+loot\\.txt\\s*$' },
            { kind: 'outputMatches', pattern: 'rope, bucket, two bells' },
          ),
        }),
      ],
    },
    {
      id: 'ch14.m3',
      chapterId: 'ch14',
      type: 'guided',
      title: 'The Secret Tunnel',
      emoji: '🚇',
      xp: 80,
      briefing: [
        'The neighbor serves a web page — but only on ITS network. ssh can dig a TUNNEL: a private pipe that makes a far port appear on YOUR machine. ssh -L 8080:localhost:80 means "let me reach homelab\'s port 80 as if it were my port 8080".',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Dig the tunnel. Type:',
          cmd: 'ssh -L 8080:localhost:80 tako@homelab',
          teach:
            '-L 8080:localhost:80 reads "Local port 8080 → homelab\'s port 80" (the middle localhost is from HOMELAB\'s point of view). No command after the address: this ssh exists just to hold the tunnel open. Real tunnels die with the ssh; the island keeps yours up.',
          expect: 'tunnel up: localhost:8080 → homelab:80',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+-L\\s+\\d+:[^:]+:\\d+\\s+\\S+@\\S+\\s*$' },
            { kind: 'outputMatches', pattern: 'tunnel up' },
          ),
        }),
        g({
          id: 's2',
          text: 'Walk through it — your machine now touches the far web page. Type:',
          cmd: 'curl localhost:8080',
          teach:
            'curl asks YOUR machine at port 8080; ssh carries the request through the tunnel; homelab\'s web server answers. The far page appears in your terminal — that is the whole magic of tunnels, and of every "reach my home lab from anywhere" setup.',
          expect: 'The Homelab Dock — served from a machine you never left',
          note: 'This is how people reach home routers, NAS pages and dashboards from outside — safely, through ssh, with no ports opened to the internet.',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+localhost:8080/?\\s*$' },
            { kind: 'outputMatches', pattern: 'The Homelab Dock' },
          ),
        }),
      ],
    },
    {
      id: 'ch14.m4',
      chapterId: 'ch14',
      type: 'scenario',
      title: 'The Rebuilt Server',
      emoji: '🔑',
      xp: 110,
      story: [
        'ALERT: homelab was rebuilt overnight (new system, new ssh host key). Your machine still remembers the OLD key in ~/.ssh/known_hosts — so ssh will refuse to connect.',
        'That refusal is ssh PROTECTING you: a changed host key can mean a rebuilt server… or an impostor. Real operators verify the change out-of-band first. The harbor master confirms: rebuild scheduled, new key expected.',
      ],
      briefing: [
        'YOUR GOAL: reconnect to homelab despite the changed key — verify, forget the stale key with ssh-keygen -R homelab, then ssh tako@homelab again and see the welcome banner.',
        'Try ssh first and READ the warning — the fix is spelled out inside it. This warning will find you one day on a real server; today you learn it where it is safe.',
      ],
      absoluteSeed: { '/home/tako/.ssh/known_hosts': 'homelab ssh-ed25519 SHA256:OLDDOCKKEYfrom2024rebuild\n' },
      goal: {
        text: 'The stale key is gone, homelab re-met like the first time, and the welcome banner shows.',
        check: all(
          { kind: 'fileNotContains', path: '/home/tako/.ssh/known_hosts', pattern: 'OLDDOCKKEY' },
          { kind: 'fileContains', path: '/home/tako/.ssh/known_hosts', pattern: 'SHA256:' },
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s*$' },
          { kind: 'outputMatches', pattern: 'Welcome to TakoShell OS' },
        ),
        hints: {
          idea: 'ssh will refuse and explain itself. The remedy line is printed inside the warning.',
          tool: 'ssh-keygen -R homelab  (forget the old key), then connect again',
          example: 'ssh tako@homelab → read warning → ssh-keygen -R homelab → ssh tako@homelab → banner',
          solution: 'ssh tako@homelab (see the warning)  then:  ssh-keygen -R homelab  then:  ssh tako@homelab',
        },
      },
    },
  ],
}

export { CHAPTER_14 }
