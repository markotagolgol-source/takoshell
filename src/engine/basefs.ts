// ---------------------------------------------------------------------------
// basefs.ts — the seed filesystem every mission starts from (mission seeds
// layer on top). Small enough to serialize instantly, believable enough that
// `ls /` and `cat /etc/os-release` feel like the real thing.
// ---------------------------------------------------------------------------

import { Fs, FsNode, FsSpec } from './fs'

const USR_BIN = [
  'awk', 'basename', 'bash', 'cat', 'chmod', 'chown', 'clear', 'cp', 'crontab', 'cut', 'date',
  'df', 'diff', 'dig', 'du', 'echo', 'env', 'find', 'free', 'gh', 'git', 'grep', 'head', 'hostname',
  'hostnamectl', 'id', 'ip', 'kill', 'less', 'ln', 'ls', 'man', 'mkdir', 'mv', 'nano',
  'netplan', 'nslookup', 'ping', 'pwd', 'rm', 'rmdir', 'rsync', 'scp', 'sed', 'sleep', 'sort',
  'ssh', 'ssh-copy-id', 'ssh-keygen', 'ss', 'systemctl', 'tail', 'tar', 'tee', 'touch', 'tr',
  'traceroute', 'true', 'false', 'ufw', 'uname', 'uniq', 'uptime', 'vim', 'wc', 'wget',
  'which', 'whoami', 'curl',
]

const SYSLOG = `Dec 17 06:25:01 takoshell systemd[1]: Started Daily apt download activities.
Dec 17 06:25:01 takoshell systemd[1]: Reached target Timers.
Dec 17 07:17:01 takoshell CRON[4123]: (root) CMD (cd / && run-parts --report /etc/cron.hourly)
Dec 17 08:02:33 takoshell kernel: [  249.881] tako-tty0: shell session opened for user tako
Dec 17 08:02:33 takoshell systemd-logind[912]: New session 7 of user tako.
Dec 17 08:02:34 takoshell motd[990]: welcome to takoshell os — practice kindly.
`

const BOOT_LOG = `[    0.000000] Linux version 6.6.6-takoshell (builder@takoshell)
[    0.128394] octo-power: arm thermal OK
[    0.412001] fishd: schools detected on eth0
[    0.883210] systemd[1]: Reached target Basic System.
[    1.104532] systemd[1]: Started sensei.service — whisper hints to the stuck.
[    1.310944] systemd[1]: Reached target Good Vibes.
`

const OS_RELEASE = `PRETTY_NAME="TakoShell OS 1.0 (Curious Cuttlefish)"
NAME="TakoShell OS"
VERSION_ID="1.0"
ID=takoshell
HOME_URL="https://takoshell.local"
`

function buildSpec(): FsSpec {
  const bin: FsSpec = {}
  for (const b of USR_BIN) bin[b] = { kind: 'file', content: '', mode: 0o755, uid: 'root', gid: 'root' }

  return {
    bin: {},
    boot: { grub: {} },
    dev: {
      null: { kind: 'file', content: '', mode: 0o666, uid: 'root', gid: 'root' },
      random: { kind: 'file', content: '', mode: 0o666, uid: 'root', gid: 'root' },
    },
    etc: {
      hostname: 'takoshell\n',
      hosts:
        '127.0.0.1\tlocalhost\n127.0.1.1\tshellfu\n10.0.0.9\tshellfu.io\n10.0.0.4\tweather.island\n10.0.0.7\thomelab\n',
      'os-release': OS_RELEASE,
      passwd:
        'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\n' +
        'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\ntako:x:1000:1000:Tako Octopus:/home/tako:/bin/bash\n',
      group:
        'root:x:0:\ndaemon:x:1:\nwww-data:x:33:\nsudo:x:27:tako\ntako:x:1000:\n',
      shells: '/bin/sh\n/bin/bash\n/bin/takoshell\n',
      'resolv.conf': { kind: 'file', content: 'nameserver 10.0.0.2\noptions edns0 trust-ad\nsearch island\n', mode: 0o644, uid: 'root', gid: 'root' },
      apt: { 'sources.list': 'deb http://repo.takoshell.local takoshell main\n' },
      netplan: { kind: 'dir', mode: 0o755, uid: 'root', gid: 'root' },
    },
    home: {
      tako: {
        Documents: {},
        Downloads: {},
        Music: {},
        Pictures: {},
        '.bashrc':
          '# ~/.bashrc — your shell reads this every time it starts\nexport PS1="\\u@\\h:\\w\\$ "\nalias ll="ls -alF"\n',
        '.profile': '# sourced at login\n[ -n "$BASH_VERSION" ] && . ~/.bashrc\n',
      },
    },
    proc: {
      version: 'Linux version 6.6.6-takoshell (builder@takoshell) #1 SMP\n',
      cpuinfo: 'model name\t: PenguinFlipper 3000 (virtual, kind)\ncpu cores\t: 1\n',
      uptime: '1337.42 4200.00\n',
    },
    root: { kind: 'dir', mode: 0o700, uid: 'root', gid: 'root' },
    tmp: { kind: 'dir', mode: 0o777, uid: 'root', gid: 'root' },
    usr: { bin, share: { doc: {} }, local: { bin: {} } },
    var: {
      log: {
        'syslog': SYSLOG,
        'boot.log': BOOT_LOG,
      },
      www: {
        kind: 'dir',
        uid: 'www-data',
        gid: 'www-data',
        site: {
          'index.html': '<h1>TakoShell Island</h1>\n<p>Serving pages since the tide brought us here.</p>\n',
          'todo.txt': '- fix the lighthouse\n- feed the fish\n- stop nginx eating all the RAM\n',
        },
      },
    },
  }
}

export function baseFs(): Fs {
  const fs = Fs.fromSpec(buildSpec(), 'root')
  // the home directory belongs to its human (well, penguin)
  const fixHome = (node: FsNode): void => {
    node.uid = 'tako'
    node.gid = 'tako'
    for (const c of node.children) fixHome(c)
  }
  const home = fs.tryGet('/home/tako')
  if (home) fixHome(home)
  return fs
}
