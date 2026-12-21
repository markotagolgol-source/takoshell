// ---------------------------------------------------------------------------
// ch10.ts — Course 2, Chapter 10: The Remote Rope (4 missions)
// ssh: connecting, one-shot remote commands, key pairs, ssh-copy-id, scp
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const MAP_SEED = {
  'map.txt': 'X-MARKS: the big rock at the pixel reef, three palm widths from the spring\n',
}

const CHAPTER_10: Chapter = {
  id: 'ch10',
  title: 'The Remote Rope',
  emoji: '🪢',
  blurb: 'ssh into another machine like you own it — because after this chapter, you do.',
  missions: [
    {
      id: 'ch10.m1',
      chapterId: 'ch10',
      type: 'guided',
      title: 'Knock, Knock',
      emoji: '🚪',
      xp: 65,
      briefing: [
        'The neighbor server homelab (10.0.0.7) accepts ssh connections — the rope between machines. ssh USER@HOST logs in over there; ssh USER@HOST COMMAND runs one command over there and prints the answer here.',
        'This is THE homelab skill: after today, real servers are just ssh targets in a list. The island simulates one-shot commands honestly — real ssh drops you into a full shell, and exit brings you back.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Knock on the neighbor\'s door. Type:',
          cmd: 'ssh tako@homelab',
          teach:
            'ssh USER@HOST connects to HOST as USER. The name homelab resolves through /etc/hosts — the local phone book from Charted Waters (10.0.0.7, the neighbor server). First connection: watch the welcome banner — on real servers this is where you would type your password.',
          expect: 'a welcome banner from homelab — authenticated by password (this time)',
          note: 'Real ssh gives you a shell prompt on the far machine; exit takes you home. Here, the island runs one-shot commands.',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s*$' },
            { kind: 'outputMatches', pattern: 'Welcome to TakoShell OS' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now run one command OVER THERE. Type:',
          cmd: 'ssh tako@homelab hostname',
          teach:
            'Everything after USER@HOST runs on the FAR machine, and only its output comes back. This "one-shot" shape is how scripts poke remote servers without logging in.',
          expect: 'homelab',
          note: 'Compare: plain hostname back in Charted Waters answered takoshell — that was THIS machine.',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+hostname\\s*$' },
            { kind: 'outputMatches', pattern: '^homelab$' },
          ),
        }),
        g({
          id: 's3',
          text: 'Ask the far machine what it is. Type:',
          cmd: 'ssh tako@homelab uname -a',
          teach:
            'uname -a prints kernel facts. Through ssh it prints the FAR machine\'s kernel — proof you really are on the other box. Old habit of admins everywhere: ssh in, uname -a, now you know what you are standing on.',
          expect: 'Linux homelab 6.6.6-takoshell … GNU/Linux',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+uname\\s+-a\\s*$' },
            { kind: 'outputMatches', pattern: 'Linux homelab' },
          ),
        }),
        g({
          id: 's4',
          text: 'Peek at the far machine\'s web folder. Type:',
          cmd: 'ssh tako@homelab ls /var/www',
          teach:
            'Paths belong to THEIR machine: /var/www over there is not /var/www here. On a homelab you will ssh + ls into servers a hundred times a day.',
          expect: 'index.html',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+ls\\s+(/var/www|/var/www/)\\s*$' },
            { kind: 'outputMatches', pattern: 'index\\.html' },
          ),
        }),
      ],
    },
    {
      id: 'ch10.m2',
      chapterId: 'ch10',
      type: 'guided',
      title: 'The Secret Key',
      emoji: '🔑',
      xp: 70,
      briefing: [
        'Passwords are typed by humans — and by bots guessing thousands of times a minute. The grown-up way in is a KEY PAIR: a private key (your half, never leaves this machine) and a public key (the lock, copied onto servers you trust).',
        'Today you make a pair, hand the public half to homelab, and walk back in without a password.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Forge your key pair. Type:',
          cmd: 'ssh-keygen -t ed25519',
          teach:
            'ssh-keygen creates two files in ~/.ssh: id_ed25519 (PRIVATE — never share, never send) and id_ed25519.pub (public — safe to hand out). -t ed25519 picks the modern key type. Your private file gets chmod 600 automatically; ssh refuses loose keys.',
          expect: 'a Generating… message, both file paths printed, a fingerprint',
          note: 'Real ssh-keygen asks for a passphrase — pressing Enter twice (no passphrase) is common for homelabs.',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh-keygen(\\s+-t\\s+ed25519)?\\s*$' },
            { kind: 'fileExists', path: '/home/tako/.ssh/id_ed25519.pub', fileKind: 'file' },
          ),
        }),
        g({
          id: 's2',
          text: 'Look at the shareable half. Type:',
          cmd: 'cat ~/.ssh/id_ed25519.pub',
          teach:
            'The .pub file is ONE line: key type, a long blob, a comment (the ~ means your home folder, so this is /home/tako/.ssh/id_ed25519.pub). This is what you paste onto servers. The private file next to it? Never cat into a chat, never copy off the machine.',
          expect: 'one line starting with ssh-ed25519 AAAA… and ending with tako@takoshell',
          check: all(
            { kind: 'cmdRan', pattern: '^cat( +-\\w+)*\\s+~?/?\\.ssh/id_ed25519\\.pub\\s*$' },
            { kind: 'outputMatches', pattern: 'ssh-ed25519' },
          ),
        }),
        g({
          id: 's3',
          text: 'Install the public half on homelab. Type:',
          cmd: 'ssh-copy-id tako@homelab',
          teach:
            'ssh-copy-id appends your public key to the far machine\'s ~/.ssh/authorized_keys — the guest list. You could do it by hand with echo >>; the command exists because everyone did it by hand exactly once.',
          expect: 'Number of key(s) added: 1 — and a suggestion to try ssh',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh-copy-id\\s+tako@homelab\\s*$' },
            { kind: 'outputMatches', pattern: 'Number of key\\(s\\) added' },
          ),
        }),
        g({
          id: 's4',
          text: 'Knock again, and feel the difference. Type:',
          cmd: 'ssh tako@homelab',
          teach:
            'Same command as mission one — different result: authenticated with YOUR KEY, no password typed. This is the door into every cloud server you will ever own.',
          expect: 'the banner again, but now: authenticated with YOUR key — no password needed',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s*$' },
            { kind: 'outputMatches', pattern: 'authenticated with YOUR key' },
          ),
        }),
      ],
    },
    {
      id: 'ch10.m3',
      chapterId: 'ch10',
      type: 'guided',
      title: 'Fetch & Carry',
      emoji: '📦',
      xp: 60,
      briefing: [
        'ssh runs commands over the rope; scp carries FILES over the same rope. The colon is the magic: file.txt tako@homelab:~/ means "the left side is here, the right side is over there".',
        'Configs, backups, logs — homelab life is shipping files to and from boxes.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Write a small manifest to ship. Type:',
          cmd: 'echo "dock manifest: rope, bucket, anchor" > manifest.txt',
          teach:
            'The > redirect saves echo\'s words INTO a file — the fastest way to make a one-line file from the terminal. Today it is the cargo.',
          expect: '(silence — confirm with cat manifest.txt if you like)',
          check: all(
            { kind: 'cmdRan', pattern: '^echo\\s+.+\\s*>\\s*manifest\\.txt\\s*$' },
            { kind: 'fileContains', path: '/home/tako/manifest.txt', pattern: 'manifest' },
          ),
        }),
        g({
          id: 's2',
          text: 'Ship it across the rope. Type:',
          cmd: 'scp manifest.txt tako@homelab:~/',
          teach:
            'scp SOURCE DESTINATION copies over ssh. The colon in tako@homelab:~/ is how you say "this side lives on the far machine". ~/ there means homelab\'s home — the file is over there now.',
          expect: 'manifest.txt  100% … 00:00',
          note: 'Same rope, same login as ssh — your key already works for scp too.',
          check: all(
            { kind: 'cmdRan', pattern: '^scp\\s+manifest\\.txt\\s+tako@homelab:\\S*\\s*$' },
            { kind: 'outputMatches', pattern: '100%' },
          ),
        }),
        g({
          id: 's3',
          text: 'Prove the cargo landed. Type:',
          cmd: 'ssh tako@homelab cat manifest.txt',
          teach:
            'ssh + cat reads a file that exists ONLY on the far machine. If scp had failed, this would print No such file or directory. Verify after shipping — admins trust output, not hope.',
          expect: 'dock manifest: rope, bucket, anchor',
          check: all(
            { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+cat\\s+manifest\\.txt\\s*$' },
            { kind: 'outputMatches', pattern: 'rope, bucket, anchor' },
          ),
        }),
        g({
          id: 's4',
          text: 'And carry one back, under a new name. Type:',
          cmd: 'scp tako@homelab:~/manifest.txt ./returned.txt',
          teach:
            'scp works both ways: remote SOURCE, local DESTINATION pulls a file home. Round trips like this are how backups happen — far machine to here, on schedule, in the dark.',
          expect: 'manifest.txt  100% … and a new file returned.txt (check with ls)',
          check: all(
            { kind: 'cmdRan', pattern: '^scp\\s+tako@homelab:\\S*manifest\\.txt\\s+\\./?\\S*\\s*$' },
            { kind: 'fileContains', path: '/home/tako/returned.txt', pattern: 'rope, bucket, anchor' },
          ),
        }),
      ],
    },
    {
      id: 'ch10.m4',
      chapterId: 'ch10',
      type: 'puzzle',
      title: 'Smuggle the Map',
      emoji: '🕵️',
      xp: 80,
      story: [
        'A treasure map lies on this beach — but the grumpy lighthouse keeper keeps the original. "Copies," he grumbles, "belong on OTHER machines, where fire can\'t find them."',
        'The map must end up ON homelab — and you must PROVE it, by reading it back over the rope.',
      ],
      briefing: [
        'YOUR GOAL: make the line X-MARKS appear in your terminal by READING map.txt from homelab with ssh — not the local copy.',
        'Ship it there, then ask the far machine to cat it.',
      ],
      seed: MAP_SEED,
      goal: {
        text: 'ssh tako@homelab cat map.txt prints the line with X-MARKS in your terminal.',
        check: all(
          { kind: 'cmdRan', pattern: '^ssh\\s+tako@homelab\\s+cat\\s+map\\.txt\\s*$' },
          { kind: 'outputMatches', pattern: 'X-MARKS' },
        ),
        hints: {
          idea: 'Two moves: carry the file across the rope, then read it from the far side.',
          tool: 'scp map.txt tako@homelab:~/  then  ssh tako@homelab cat map.txt',
          example: 'if ssh cat says No such file or directory, the ship has not sailed yet — scp first',
          solution: 'scp map.txt tako@homelab:~/  then:  ssh tako@homelab cat map.txt',
        },
      },
    },
  ],
}

export { CHAPTER_10 }
