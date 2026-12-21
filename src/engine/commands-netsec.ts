// ---------------------------------------------------------------------------
// commands-netsec.ts — Networking & Security Basics course command set:
// ip, nslookup, ss, ufw (simulated firewall), ssh/scp/ssh-keygen/ssh-copy-id
// (simulated remote machines), hostnamectl, and tee (the sudo-write idiom).
// The island's network: a /etc/hosts file checked before a tiny fake DNS zone,
// and one neighbor server ("homelab", 10.0.0.7) that accepts ssh/scp.
// Registered into COMMANDS by commands.ts, same seam as commands-extra.ts.
// ---------------------------------------------------------------------------

import { basename, joinPath, userHome } from './fs'
import { ShellSession } from './shell'
import { CmdCtx, out, err, S, absResolve, parseFlags } from './commands'
import { CmdDef } from './commands'

// ---- host resolution ----------------------------------------------------------

/** the island's fake DNS zone (mirrors what /etc/ships would say) */
export const NET_DNS: Record<string, string> = {
  'takoshell.io': '10.0.0.9',
  'weather.island': '10.0.0.4',
}

/** DNS record book for dig: name -> [type, value][] */
export const NET_RECORDS: Record<string, [string, string][]> = {
  'takoshell.io': [
    ['A', '10.0.0.9'],
    ['MX', '10 mail.takoshell.io'],
  ],
  'www.takoshell.io': [['CNAME', 'takoshell.io']],
  'mail.takoshell.io': [['A', '10.0.0.11']],
  'weather.island': [['A', '10.0.0.4']],
}

/** the neighbor server's own web page (what its nginx would serve) */
export const REMOTE_INDEX = '<h1>The Homelab Dock</h1>\n<p>a very serious server, serving very serious pages</p>\n'

const isIpLiteral = (h: string): boolean => /^\d{1,3}(\.\d{1,3}){3}$/.test(h)

// ---- ssh host keys (known_hosts) --------------------------------------------------

/** stable per-host fake fingerprint, so "the key changed" is detectable */
export function hostFingerprint(host: string): string {
  let h = 7
  let h2 = 99
  for (const c of host) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0
    h2 = (h2 * 2654435761 + c.charCodeAt(0) * 7) >>> 0
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let body = ''
  let x = h ^ (h2 >>> 3)
  for (let i = 0; i < 20; i++) {
    body += alphabet[x % 64]
    x = (x * 1103515245 + 12345 + h2) >>> 0
  }
  return `SHA256:${body}`
}

function knownHostsPath(): string {
  return joinPath(joinPath(userHome('tako'), '.ssh'), 'known_hosts')
}

/**
 * Check the host key like real ssh: add unknown hosts (with the authenticity
 * notice), refuse when a known host presents a DIFFERENT key (the MITM/rebuild
 * warning). Returns 'ok' | 'added' | 'changed'.
 */
export function checkHostKey(sess: ShellSession, host: string): 'ok' | 'added' | 'changed' {
  const path = knownHostsPath()
  const fp = hostFingerprint(host)
  let content = ''
  try {
    const node = sess.fs.tryGet(path, 'tako')
    content = node && node.kind === 'file' ? node.content : ''
  } catch {
    content = ''
  }
  const lines = content.split('\n').filter((l) => l.trim() !== '')
  const existing = lines.find((l) => l.split(/\s+/)[0] === host)
  if (!existing) {
    try {
      sess.fs.mkdir(joinPath(userHome('tako'), '.ssh'), { user: 'tako', mode: 0o700 })
    } catch {
      /* exists */
    }
    try {
      sess.fs.createFile(path, [...lines, `${host} ssh-ed25519 ${fp}`].join('\n') + '\n', { user: 'tako' })
    } catch {
      /* best effort */
    }
    return 'added'
  }
  return existing.split(/\s+/)[2] === fp ? 'ok' : 'changed'
}

/** remove a host from known_hosts (the fix for the "key changed" warning) */
export function removeHostKey(sess: ShellSession, host: string): boolean {
  const path = knownHostsPath()
  const node = sess.fs.tryGet(path, 'tako')
  if (!node || node.kind !== 'file') return false
  const lines = node.content.split('\n').filter((l) => l.trim() !== '')
  const kept = lines.filter((l) => l.split(/\s+/)[0] !== host)
  if (kept.length === lines.length) return false
  sess.fs.createFile(path, kept.join('\n') + (kept.length ? '\n' : ''), { user: 'tako' })
  return true
}

/** read the ~/.ssh/config aliases (Host / HostName / User) */
function sshConfigAliases(sess: ShellSession): Record<string, { host: string; user?: string }> {
  const map: Record<string, { host: string; user?: string }> = {}
  try {
    const node = sess.fs.tryGet(joinPath(joinPath(userHome('tako'), '.ssh'), 'config'), 'tako')
    if (!node || node.kind !== 'file') return map
    let current: string | null = null
    for (const raw of node.content.split('\n')) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      const hostM = /^Host\s+(.+)$/i.exec(line)
      const nameM = /^HostName\s+(\S+)$/i.exec(line)
      const userM = /^User\s+(\S+)$/i.exec(line)
      if (hostM) {
        current = hostM[1]
        map[current] = map[current] ?? { host: current }
      } else if (nameM && current) {
        map[current].host = nameM[1]
      } else if (userM && current) {
        map[current].user = userM[1]
      }
    }
  } catch {
    /* no config, no aliases */
  }
  return map
}

/**
 * What would a local server (nginx) or an ssh -L tunnel serve on this
 * localhost port? Used by curl/wget against localhost.
 */
/** the website box's own page (what its server would serve) */
const WEB_INDEX = '# Welcome to takoshell.io\n\nThe island gazette — all the news that fits, we print.\n* Tip of the day: Tab completes. Use it. Be happy.\n* Secret: the academy hides a password at /academy\n'

export function localPage(sess: ShellSession, port: string): { kind: 'page' | 'refused'; content: string } {
  const tunnel = sess.tunnels[port]
  if (tunnel) {
    // which far machine the tunnel leads to decides the page
    const target = resolveHost(sess, tunnel.host)
    return { kind: 'page', content: target === '10.0.0.9' ? WEB_INDEX : REMOTE_INDEX }
  }
  const nginx = sess.services['nginx']
  if (port === '80' && nginx?.active) {
    try {
      const node = sess.fs.tryGet('/var/www/html/index.html', 'root')
      if (node && node.kind === 'file') return { kind: 'page', content: node.content }
    } catch {
      /* fall through */
    }
    return { kind: 'page', content: '<h1>Welcome to nginx on the island!</h1>\n' }
  }
  return { kind: 'refused', content: '' }
}

const isLocalHost = (h: string): boolean => h === 'localhost' || h === '127.0.0.1' || h === '::1'

function hostsFileMap(sess: ShellSession): Record<string, string> {
  const map: Record<string, string> = {}
  try {
    const node = sess.fs.tryGet('/etc/hosts', 'root')
    if (!node || node.kind !== 'file') return map
    for (const line of node.content.split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const [ip, ...names] = t.split(/\s+/)
      for (const n of names) map[n] = ip
    }
  } catch {
    /* the hosts file is optional in this universe */
  }
  return map
}

/**
 * Resolve a hostname the way the island does: literal IP → /etc/hosts → DNS.
 * Returns the IP, 'local' for this very machine, or null when unknown.
 */
export function resolveHost(sess: ShellSession, host: string): string | 'local' | null {
  if (isLocalHost(host)) return 'local'
  if (isIpLiteral(host)) return host === '127.0.0.1' ? 'local' : host
  const inHosts = hostsFileMap(sess)[host]
  if (inHosts) return inHosts === '127.0.0.1' ? 'local' : inHosts
  if (NET_DNS[host]) return NET_DNS[host]
  return null
}

/** "homelab" from "homelab.tako.local" — remote prompts show the short name */
const shortHost = (host: string): string => host.split('.')[0]

// ---- ip ------------------------------------------------------------------------

const IP_ADDR = [
  '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000',
  '    inet 127.0.0.1/8 scope host lo',
  '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000',
  '    link/ether 52:54:00:a3:9c:1f',
  '    inet 10.0.0.15/24 brd 10.0.0.255 scope global dynamic eth0',
  '3: docker0: <NO-CARRIER,BROADCAST,MULTICAST,UP> mtu 1500 qdisc noqueue state DOWN group default',
  '    (you have not installed docker… yet)',
]

const ipCmd: CmdDef = {
  brief: 'show network interfaces and routes',
  run: (ctx) => {
    const sub = (ctx.argv[1] ?? 'a').toLowerCase()
    const rest = ctx.argv.slice(2)
    if (sub === '-br' || sub === '-brief') {
      // brief form: one line per interface
      out(
        ctx,
        [
          'lo        UNKNOWN        127.0.0.1/8',
          'eth0      UP             10.0.0.15/24',
          'docker0   DOWN',
        ].join('\n') + '\n',
      )
      return 0
    }
    switch (sub) {
      case 'a':
      case 'addr':
      case 'address': {
        // "ip a show eth0" — drop the show keyword, the device follows it
        const args = rest.filter((r) => r !== 'show')
        const dev = args.find((r) => !r.startsWith('-'))
        const lines = IP_ADDR.filter((l) => !dev || l.includes(dev))
        if (dev && lines.length === 0) {
          err(ctx, `Device "${dev}" does not exist. Try: ip a\n`)
          return 1
        }
        out(ctx, lines.join('\n') + '\n')
        return 0
      }
      case 'r':
      case 'route':
        out(
          ctx,
          [
            'default via 10.0.0.1 dev eth0 proto dhcp metric 100',
            '10.0.0.0/24 dev eth0 proto kernel scope link src 10.0.0.15 metric 100',
          ].join('\n') + '\n',
        )
        return 0
      default:
        err(ctx, 'ip: usage: ip a | ip addr | ip route   (the island teaches the friendly subset)\n')
        return 1
    }
  },
}

// ---- nslookup --------------------------------------------------------------------

const nslookupCmd: CmdDef = {
  brief: 'ask the name server what IP a name has (simulated)',
  run: (ctx) => {
    const name = ctx.argv[1]
    if (!name) {
      err(ctx, 'nslookup: usage: nslookup NAME\n')
      return 1
    }
    const inHosts = hostsFileMap(S(ctx))[name]
    out(ctx, 'Server:\t\t127.0.0.53\nAddress:\t127.0.0.53#53\n\n')
    if (inHosts) {
      // real nslookup never reads /etc/hosts — the island is kinder than real
      out(ctx, `Name:\t${name}\nAddress: ${inHosts}  (from /etc/hosts — your local phone book)\n`)
      return 0
    }
    if (NET_DNS[name]) {
      out(ctx, `Non-authoritative answer:\nName:\t${name}\nAddress: ${NET_DNS[name]}\n`)
      return 0
    }
    err(ctx, `** server can't find ${name}: NXDOMAIN\n(this island only knows: ${[...Object.keys(NET_DNS), ...Object.keys(hostsFileMap(S(ctx)))].join(', ')} — or add it to /etc/hosts)\n`)
    return 1
  },
}

// ---- tee --------------------------------------------------------------------------

const teeCmd: CmdDef = {
  brief: 'write stdin into a file AND print it (the sudo-write idiom)',
  run: (ctx) => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const append = flags.has('a')
    if (rest.length === 0) {
      err(ctx, 'tee: missing file operand\n')
      return 1
    }
    const text = ctx.io.stdin
    let rc = 0
    for (const f of rest) {
      const abs = absResolve(S(ctx), f)
      try {
        let content = text
        if (append) {
          const existing = S(ctx).fs.tryGet(abs, ctx.io.user)
          if (existing && existing.kind === 'file') content = existing.content + text
        }
        S(ctx).fs.createFile(abs, content, { user: ctx.io.user })
      } catch (e) {
        err(ctx, `tee: ${f}: ${(e as Error).message}\n`)
        rc = 1
      }
    }
    out(ctx, text)
    return rc
  },
}

// ---- hostnamectl --------------------------------------------------------------------

const hostnamectlCmd: CmdDef = {
  brief: 'show or set this machine’s hostname',
  run: (ctx) => {
    const sess = S(ctx)
    const sub = ctx.argv[1]
    if (!sub) {
      out(
        ctx,
        [
          ` Static hostname: ${sess.env.HOSTNAME}`,
          '       Icon name: computer-octopus',
          'Operating System: TakoShell OS 1.0 (Curious Cuttlefish)',
          '         Kernel: Linux 6.6.6-takoshell',
        ].join('\n') + '\n',
      )
      return 0
    }
    if (sub === 'set-hostname') {
      const name = ctx.argv[2]
      if (!name) {
        err(ctx, 'hostnamectl: too few arguments\nTry: sudo hostnamectl set-hostname homelab\n')
        return 1
      }
      if (ctx.io.user !== 'root') {
        err(ctx, 'hostnamectl: permission denied — the hostname is system-wide (try sudo)\n')
        return 1
      }
      if (!/^[a-z][a-z0-9-]*$/.test(name)) {
        err(ctx, 'hostnamectl: use lowercase letters, digits and dashes — hostnames are humble\n')
        return 1
      }
      sess.env.HOSTNAME = name
      try {
        sess.fs.createFile('/etc/hostname', name + '\n', { user: 'root' })
      } catch {
        /* keep the env truth even if the file refuses */
      }
      return 0
    }
    if (sub === 'status') return hostnamectlCmd.run({ ...ctx, argv: [ctx.argv[0]] })
    err(ctx, 'hostnamectl: usage: hostnamectl | sudo hostnamectl set-hostname NAME\n')
    return 1
  },
}

// ---- ufw (simulated firewall) ---------------------------------------------------------

const fwUsage = 'ufw: usage: ufw status | enable | disable | reset | allow SPEC | deny SPEC | limit PORT | delete RULE\n  SPEC examples: 22/tcp · 80 · OpenSSH · from 203.0.113.66\n'

function fwCheckRoot(ctx: CmdCtx): number | null {
  if (ctx.io.user !== 'root') {
    err(ctx, 'ERROR: You need to be root to run this script.\nTry: sudo ufw ...\n')
    return 1
  }
  return null
}

/** canonical rule strings the checker can pattern-match: "allow 22/tcp", "deny from IP" */
function fwCanonSpec(spec: string): string | null {
  if (spec === 'OpenSSH') return '22/tcp'
  const m = /^(\d+)(?:\/(tcp|udp))?$/.exec(spec)
  if (m) return `${m[1]}/${m[2] ?? 'tcp'}`
  const from = /^from (\d{1,3}(\.\d{1,3}){3})$/.exec(spec)
  if (from) return `from ${from[1]}`
  return null
}

function fwRender(sess: ShellSession, verbose: boolean, numbered: boolean): string {
  const lines: string[] = [`Status: ${sess.fwEnabled ? 'active' : 'inactive'}`]
  if (sess.fwEnabled && verbose) lines.push('Default: deny (incoming), allow (outgoing), disabled (routed)')
  if (sess.fwRules.length > 0) {
    if (!sess.fwEnabled) lines.push('(rules staged — they take hold the moment you enable)')
    lines.push('')
    lines.push('To                         Action      From')
    lines.push('--                         ------      ----')
    sess.fwRules.forEach((rule, i) => {
      const num = numbered ? `[ ${i + 1}] ` : ''
      const from = /^(?:allow|deny|limit) from (.+)$/.exec(rule)?.[1]
      const parsed = /^(allow|deny|limit) (.+)$/.exec(rule)
      const action = from ? (rule.startsWith('deny') ? 'DENY' : rule.startsWith('limit') ? 'LIMIT' : 'ALLOW') : parsed ? parsed[1].toUpperCase() : 'ALLOW'
      const target = from ? 'Anywhere' : parsed ? parsed[2] : rule
      const source = from ?? 'Anywhere'
      lines.push(`${num}${target.padEnd(26)} ${action.padEnd(5)} IN    ${source}`)
    })
  }
  return lines.join('\n') + '\n'
}

const ufwCmd: CmdDef = {
  brief: 'the uncomplicated firewall — doors open and closed (simulated)',
  run: (ctx) => {
    const sess = S(ctx)
    const sub = ctx.argv[1]
    if (!sub || sub === 'help') {
      err(ctx, fwUsage)
      return 1
    }
    const rootFail = fwCheckRoot(ctx)
    if (rootFail !== null) return rootFail
    switch (sub) {
      case 'status': {
        const verbose = ctx.argv.slice(2).includes('verbose')
        const numbered = ctx.argv.slice(2).includes('numbered')
        out(ctx, fwRender(sess, verbose, numbered))
        return 0
      }
      case 'enable': {
        if (sess.fwEnabled) {
          out(ctx, 'The firewall is already active.\n')
          return 0
        }
        out(ctx, 'Command may disrupt existing ssh connections. Proceed with operation "(y|n)"?\n')
        out(ctx, '(real ufw waits for your y — the island answers y for you)\n')
        sess.fwEnabled = true
        out(ctx, 'Firewall is active and enabled on system startup\n')
        if (!sess.fwRules.some((r) => r.includes('22/'))) {
          out(ctx, '\nHeads-up: with default-deny and no ssh rule, ssh just got locked out too.\nOpen the door you still need: sudo ufw allow OpenSSH\n')
        }
        return 0
      }
      case 'disable':
        sess.fwEnabled = false
        out(ctx, 'Firewall stopped and disabled on system startup\n')
        return 0
      case 'reset':
        sess.fwRules = []
        sess.fwEnabled = false
        out(ctx, 'Resetting all rules to default defaults. Firewall disabled.\n')
        return 0
      case 'allow':
      case 'deny':
      case 'limit': {
        // "ufw deny from 1.2.3.4" — the from-form spans two argv slots
        const rawSpec =
          ctx.argv[2] === 'from' && ctx.argv[3] ? `from ${ctx.argv[3]}` : (ctx.argv[2] ?? '')
        const spec = fwCanonSpec(rawSpec)
        if (!spec) {
          err(ctx, `ufw: bad SPEC: ${rawSpec || '(none)'}\n` + fwUsage)
          return 1
        }
        if (sub === 'limit' && !spec.includes('/')) {
          err(ctx, 'ufw: limit needs a port, e.g. sudo ufw limit 22/tcp\n')
          return 1
        }
        const rule = `${sub} ${spec}`
        // limit replaces a plain allow on the same port (real ufw does this too)
        const plain = sess.fwRules.indexOf(`allow ${spec}`)
        if (sub === 'limit' && plain !== -1) sess.fwRules.splice(plain, 1)
        if (sess.fwRules.includes(rule)) {
          out(ctx, 'Rule updated (existing rule matched)\n')
          return 0
        }
        if (!sess.fwEnabled) out(ctx, '(rules added while inactive take hold the moment you enable)\n')
        sess.fwRules.push(rule)
        out(ctx, 'Rule added\n')
        return 0
      }
      case 'delete': {
        // "ufw delete deny 21/tcp" — and "ufw delete deny from 1.2.3.4"
        const rawSpec =
          ctx.argv[3] === 'from' && ctx.argv[4] ? `from ${ctx.argv[4]}` : (ctx.argv[3] ?? '')
        const spec = fwCanonSpec(rawSpec)
        const rule = ctx.argv[2] && spec ? `${ctx.argv[2]} ${spec}` : null
        const idx = rule ? sess.fwRules.indexOf(rule) : -1
        if (idx === -1) {
          err(ctx, `ufw: could not find rule: ${ctx.argv.slice(2).join(' ') || '(none)'}\n`)
          return 1
        }
        sess.fwRules.splice(idx, 1)
        out(ctx, 'Rule deleted\n')
        return 0
      }
      default:
        err(ctx, fwUsage)
        return 1
    }
  },
}

// ---- ss ------------------------------------------------------------------------------

interface SockRow {
  proto: 'tcp' | 'udp'
  port: number
  proc?: string
}

function sockRows(sess: ShellSession): SockRow[] {
  const rows: SockRow[] = [{ proto: 'udp', port: 4242, proc: 'fishd' }]
  rows.push({ proto: 'tcp', port: 80, proc: 'nginx' })
  if (sess.installedPkgs.includes('openssh-server')) rows.push({ proto: 'tcp', port: 22, proc: 'sshd' })
  return rows
}

const ssCmd: CmdDef = {
  brief: 'list listening ports — which doors are open (simulated)',
  run: (ctx) => {
    const { flags } = parseFlags(ctx.argv.slice(1))
    const wantProc = flags.has('p')
    let rows = sockRows(S(ctx))
    if (flags.has('t')) rows = rows.filter((r) => r.proto === 'tcp')
    if (flags.has('u')) rows = rows.filter((r) => r.proto === 'udp')
    out(ctx, 'Netid  State  Local Address:Port  Peer Address:Port' + (wantProc ? '  Process' : '') + '\n')
    for (const r of rows) {
      const proc = wantProc && r.proc ? `  users:(("${r.proc}",pid=1,fd=3))` : ''
      out(ctx, `${r.proto.padEnd(6)}LISTEN  0.0.0.0:${String(r.port).padEnd(12)}  0.0.0.0:*${proc}\n`)
    }
    return 0
  },
}

// ---- the remote machine model (ssh / scp) ----------------------------------------------

function sshTarget(ctx: CmdCtx): { user: string; host: string; remoteCmd: string[]; display: string; forward?: { local: string; remoteHost: string; remotePort: string } } | null {
  let target: string | null = null
  const rest: string[] = []
  let forward: { local: string; remoteHost: string; remotePort: string } | undefined
  const argv = ctx.argv.slice(1)
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '-i' || a === '-p' || a === '-o' || a === '-l') {
      i++ // skip option value
      continue
    }
    if (a === '-L') {
      const spec = argv[++i]
      const m = /^(\d+):([^:]+):(\d+)$/.exec(spec ?? '')
      if (m) forward = { local: m[1], remoteHost: m[2], remotePort: m[3] }
      continue
    }
    if (a.startsWith('-')) continue
    if (target === null) target = a
    else rest.push(a)
  }
  if (target === null) return null
  let user = ctx.io.user
  let host = target
  const at = target.indexOf('@')
  if (at !== -1) {
    user = target.slice(0, at)
    host = target.slice(at + 1)
  } else {
    // a bare name may be an ~/.ssh/config alias (Host lab → HostName/User)
    const alias = sshConfigAliases(S(ctx))[target]
    if (alias) {
      host = alias.host
      if (alias.user) user = alias.user
    }
  }
  // the typed name for the host-key ledger: the alias for bare aliases, the
  // hostname part otherwise ("ssh tako@homelab" stores under "homelab")
  const display = at === -1 ? target : host
  return { user, host, remoteCmd: rest, forward, display }
}

const authLine = (ctx: CmdCtx, host: string): string =>
  S(ctx).sshKeyAuth[host]
    ? 'authenticated with YOUR key — no password needed (ssh-copy-id pays off)'
    : 'password accepted (on a real server this is where you type it)'

/** run one command "on" a machine — the far server is simulated, localhost is real */
async function runRemote(ctx: CmdCtx, host: string, user: string, cmd: string[]): Promise<number> {
  const sess = S(ctx)
  const local = resolveHost(sess, host) === 'local'
  // which far machine is this? the island has two: the website box and the neighbor server
  const name = local
    ? sess.env.HOSTNAME
    : resolveHost(sess, host) === '10.0.0.9' || shortHost(host) === 'takoshell'
      ? 'takoshell'
      : 'homelab'
  const c = cmd[0]
  const catFile = cmd[0] === 'cat' ? cmd[1] : null
  const notFound = (): number => {
    err(ctx, `bash: ${c}: command not found\n`)
    return 127
  }
  switch (c) {
    case 'hostname':
      out(ctx, name + '\n')
      return 0
    case 'whoami':
      out(ctx, user + '\n')
      return 0
    case 'uname':
      out(ctx, `Linux ${name} 6.6.6-takoshell #1 SMP TAKOSHELL_OCTO x86_64 GNU/Linux\n`)
      return 0
    case 'uptime':
      out(ctx, ' 03:25:07 up 3 days,  4:12,  1 user,  load average: 0.10, 0.08, 0.02\n')
      return 0
    case 'ls': {
      if (local) {
        const abs = absResolve(sess, cmd[1] ?? '.')
        const node = sess.fs.tryGet(abs, user)
        if (!node) {
          err(ctx, `ls: cannot access '${cmd[1] ?? '.'}': No such file or directory\n`)
          return 2
        }
        out(ctx, (node.kind === 'dir' ? node.children.map((x) => x.name).join('  ') : basename(abs)) + '\n')
        return 0
      }
      if ((cmd[1] ?? '').startsWith('/var')) {
        out(ctx, 'html  index.html\n')
        return 0
      }
      const home = Object.keys(sess.remoteFiles[host] ?? {})
      out(ctx, [...home, 'notes.txt'].join('  ') + '\n')
      return 0
    }
    case 'df':
      out(ctx, 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        20G  4.1G   15G  22% /\n')
      return 0
    case 'ip':
      out(ctx, `2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    inet ${local ? '10.0.0.15' : String(resolveHost(sess, host))}/24 brd 10.255.255.255 scope global eth0\n`)
      return 0
    case 'cat': {
      const f = basename(catFile ?? '')
      if (local) {
        const abs = absResolve(sess, catFile ?? '')
        const node = sess.fs.tryGet(abs, user)
        if (!node || node.kind !== 'file') {
          err(ctx, `cat: ${catFile}: No such file or directory\n`)
          return 1
        }
        out(ctx, (node as { content: string }).content)
        return 0
      }
      const remote = sess.remoteFiles[host]?.[f]
      if (remote !== undefined) {
        out(ctx, remote)
        return 0
      }
      if (f === 'notes.txt') {
        out(ctx, 'to-do: keep the reef tidy\nsigned: the neighbor server\n')
        return 0
      }
      if (f === 'index.html') {
        out(ctx, REMOTE_INDEX)
        return 0
      }
      err(ctx, `cat: ${catFile}: No such file or directory\n`)
      return 1
    }
    default:
      return notFound()
  }
}

const sshCmd: CmdDef = {
  brief: 'run a command on another machine over ssh (simulated)',
  run: async (ctx) => {
    const t = sshTarget(ctx)
    if (!t) {
      err(ctx, 'ssh: usage: ssh [-L PORT:host:port] USER@HOST [COMMAND]\n  e.g. ssh tako@homelab hostname\n')
      return 1
    }
    const sess = S(ctx)
    const resolved = resolveHost(sess, t.host)
    if (resolved === null) {
      err(ctx, `ssh: Could not resolve hostname ${t.host}: Name or service not known\n(the island knows its neighbors — check /etc/hosts and ~/.ssh/config)\n`)
      return 255
    }
    if (resolved === 'local' && !(sess.services['sshd']?.active ?? false)) {
      err(ctx, `ssh: connect to host ${t.host} port 22: Connection refused\n(nothing is listening — install an ssh server: sudo apt install openssh-server, then check ss -tln)\n`)
      return 255
    }
    // host key verification: the real security handshake, simulated honestly
    const keyName = t.display === t.host ? t.host : `${t.display} (${t.host})`
    const keyCheck = resolved === 'local' ? 'ok' : checkHostKey(sess, t.display)
    if (keyCheck === 'changed') {
      err(ctx, `@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nSomeone could be eavesdropping… or the server was REBUILT and got a new key.\nIf you verified the change (on a real box: out-of-band), forget the old key:\n  ssh-keygen -R ${t.display}\n(This refusal is ssh protecting you — never skip it without checking.)\n`)
      return 255
    }
    if (keyCheck === 'added') {
      out(ctx, `The authenticity of host '${keyName}' can't be established.\nIts key fingerprint is ${hostFingerprint(t.host)}\nWarning: Permanently added '${t.display}' to known_hosts.\n(real ssh asks yes/no here — the island trusts you checked)\n`)
    }
    if (t.forward) {
      sess.tunnels[t.forward.local] = { host: t.forward.remoteHost === 'localhost' ? t.host : t.forward.remoteHost, port: t.forward.remotePort }
      out(ctx, `tunnel up: localhost:${t.forward.local} → ${shortHost(t.host)}:${t.forward.remotePort}\n(try: curl localhost:${t.forward.local} — real tunnels end when the ssh does; the island keeps this one up)\n`)
      return 0
    }
    if (t.remoteCmd.length === 0) {
      out(ctx, `Welcome to TakoShell OS 1.0 (Curious Cuttlefish)\n`)
      out(ctx, `  you are on ${shortHost(t.host)} as ${t.user} — ${authLine(ctx, t.host)}\n`)
      out(ctx, '  (the island simulates one-shot ssh: ssh USER@HOST COMMAND runs COMMAND over there.\n   real ssh drops you into a full shell on the far machine — exit brings you home.)\n')
      return 0
    }
    return runRemote(ctx, t.host, t.user, t.remoteCmd)
  },
}

const scpCmd: CmdDef = {
  brief: 'copy a file to/from another machine (simulated)',
  run: (ctx) => {
    const args = ctx.argv.slice(1).filter((a) => !a.startsWith('-'))
    if (args.length !== 2) {
      err(ctx, 'scp: usage: scp FILE USER@HOST:DEST   |   scp USER@HOST:FILE DEST\n')
      return 1
    }
    const [src, dst] = args
    const sess = S(ctx)
    const parseSide = (side: string): { local: boolean; host: string; path: string } => {
      const c = side.indexOf(':')
      if (c === -1) return { local: true, host: '', path: side }
      const before = side.slice(0, c)
      const host = before.includes('@') ? before.slice(before.indexOf('@') + 1) : before
      return { local: false, host, path: side.slice(c + 1) }
    }
    const s = parseSide(src)
    const d = parseSide(dst)
    if (s.local === d.local) {
      err(ctx, 'scp: one side must be a remote machine (USER@HOST:PATH) — that is the whole point\n')
      return 1
    }
    if (s.local) {
      // push: local file -> remote
      const abs = absResolve(sess, s.path)
      let content: string
      try {
        const node = sess.fs.tryGet(abs, ctx.io.user)
        if (!node || node.kind !== 'file') throw new Error('No such file or directory')
        content = (node as { content: string }).content
      } catch (e) {
        err(ctx, `scp: ${s.path}: ${(e as Error).message}\n`)
        return 1
      }
      const destPath = d.path.endsWith('/') ? d.path + basename(s.path) : d.path
      const name = basename(destPath)
      sess.remoteFiles[d.host] = { ...(sess.remoteFiles[d.host] ?? {}), [name]: content }
      out(ctx, `${basename(s.path)}                        100%  ${String(content.length).padStart(4)}     2.4KB/s   00:00\n`)
      return 0
    }
    // pull: remote file -> local
    const name = basename(s.path)
    const content = sess.remoteFiles[s.host]?.[name]
    if (content === undefined) {
      err(ctx, `scp: ${s.path}: No such file or directory (nothing called that over there)\n`)
      return 1
    }
    const dest = d.path.endsWith('/') ? d.path + name : d.path
    try {
      sess.fs.createFile(absResolve(sess, dest), content, { user: ctx.io.user })
    } catch (e) {
      err(ctx, `scp: ${dest}: ${(e as Error).message}\n`)
      return 1
    }
    out(ctx, `${name}                        100%  ${String(content.length).padStart(4)}     2.4KB/s   00:00\n`)
    return 0
  },
}

// ---- ssh keys --------------------------------------------------------------------------

function pubKeyPaths(sess: ShellSession): string | null {
  for (const f of ['id_ed25519.pub', 'id_rsa.pub', 'id_ecdsa.pub']) {
    const abs = joinPath(joinPath(userHome('tako'), '.ssh'), f)
    const node = sess.fs.tryGet(abs, 'tako')
    if (node && node.kind === 'file') return abs
  }
  return null
}

const sshKeygenCmd: CmdDef = {
  brief: 'create an ssh key pair — your lock and your key',
  run: (ctx) => {
    const argv = ctx.argv.slice(1)
    // ssh-keygen -R HOST: forget a server's old key (the fix for the
    // "REMOTE HOST IDENTIFICATION HAS CHANGED" warning)
    if (argv[0] === '-R') {
      const host = argv[1]
      if (!host) {
        err(ctx, 'ssh-keygen: usage: ssh-keygen -R HOST\n')
        return 1
      }
      const removed = removeHostKey(S(ctx), host)
      out(ctx, removed ? `Host ${host} found: forgotten — the next ssh will meet it like the first time.\n` : `No old key for ${host} in known_hosts — nothing to forget.\n`)
      return removed ? 0 : 1
    }
    let type = 'ed25519'
    for (let i = 0; i < argv.length; i++) {
      if (argv[i] === '-t') type = argv[++i] ?? type
    }
    if (type !== 'ed25519' && type !== 'rsa' && type !== 'ecdsa') type = 'ed25519'
    const sess = S(ctx)
    const sshDir = joinPath(userHome('tako'), '.ssh')
    const priv = joinPath(sshDir, `id_${type}`)
    const pub = priv + '.pub'
    if (sess.fs.tryGet(priv, 'tako')) {
      out(ctx, `Keys already exist at ${priv}\nThe island keeps them (real ssh-keygen asks before overwriting).\n`)
      return 0
    }
    const body = 'AAAAC3NzaC1lZDI1NTE5AAAAI' + Array.from({ length: 30 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 55)]).join('')
    const comment = 'tako@' + sess.env.HOSTNAME
    try {
      sess.fs.mkdir(sshDir, { user: 'tako', mode: 0o700 })
    } catch {
      /* exists */
    }
    sess.fs.createFile(priv, '-----BEGIN OPENSSH PRIVATE KEY-----\n(the island hides the real one — your PRIVATE key never leaves this machine)\n-----END OPENSSH PRIVATE KEY-----\n', { user: 'tako', mode: 0o600 })
    sess.fs.createFile(pub, `ssh-${type} ${body} ${comment}\n`, { user: 'tako' })
    out(ctx, `Generating public/private ${type} key pair.\nCreated directory '${sshDir}'.\n`)
    out(ctx, `Your identification has been saved in ${priv}\n`)
    out(ctx, `Your public key has been saved in ${pub}\n`)
    out(ctx, `The key fingerprint is:\nSHA256:${body.slice(-24)} ${comment}\n`)
    return 0
  },
}

const sshCopyIdCmd: CmdDef = {
  brief: 'install your public key on a remote machine (simulated)',
  run: (ctx) => {
    const t = sshTarget(ctx)
    if (!t) {
      err(ctx, 'ssh-copy-id: usage: ssh-copy-id USER@HOST\n')
      return 1
    }
    const sess = S(ctx)
    if (resolveHost(sess, t.host) === null) {
      err(ctx, `ssh-copy-id: Could not resolve hostname ${t.host}\n`)
      return 1
    }
    const pub = pubKeyPaths(sess)
    if (!pub) {
      err(ctx, 'ssh-copy-id: ERROR: no identities found\n(make a key first: ssh-keygen -t ed25519)\n')
      return 1
    }
    sess.sshKeyAuth[t.host] = true
    out(ctx, `Number of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${t.user}@${t.host}'"\nand check to make sure that only the key(s) you wanted were added.\n`)
    return 0
  },
}

// ---- export for registry ----------------------------------------------------------------

// ---- dig (DNS-only, unlike the island's kinder nslookup) --------------------------------

const digCmd: CmdDef = {
  brief: 'query DNS records directly (A, CNAME, MX…) — DNS only, never /etc/hosts',
  run: (ctx) => {
    const name = ctx.argv[1]
    const wantType = (ctx.argv[2] ?? 'A').toUpperCase()
    if (!name) {
      err(ctx, 'dig: usage: dig NAME [TYPE]\n  e.g. dig takoshell.io MX\n')
      return 1
    }
    out(ctx, `; <<>> TakoShell dig 9.18 <<>> ${name} ${wantType === 'A' ? '' : wantType}\n`)
    out(ctx, ';; QUESTION SECTION:\n')
    const q = wantType === 'A' || wantType === 'ANY' ? name : name
    out(ctx, `;${q}\t\tIN\t${wantType}\n\n;; ANSWER SECTION:\n`)
    const records = NET_RECORDS[name] ?? []
    const hits = records.filter(([t]) => wantType === 'ANY' || t === wantType)
    if (wantType === 'A') {
      // A answers also resolve CNAME chains pointing at the name
      for (const [t, v] of records) if (t === 'CNAME') hits.push([t, v])
    }
    if (hits.length === 0) {
      out(ctx, ';; (empty — no such record)\n\n')
      err(ctx, `dig: no ${wantType} record for ${name}\n(tip: dig talks to DNS ONLY — names you added to /etc/hosts are invisible to it; nslookup is the island's kinder lookup)\n`)
      return 1
    }
    let last = ''
    for (const [t, v] of hits) {
      out(ctx, `${name}.\t\t300\tIN\t${t}\t${v}\n`)
      last = v
    }
    // follow CNAME for the A answer, like real dig does
    if (wantType === 'A' && NET_RECORDS[last]) {
      for (const [t, v] of NET_RECORDS[last]) if (t === 'A') out(ctx, `${last}.\t\t300\tIN\tA\t${v}\n`)
    }
    out(ctx, `\n;; Query time: 3 msec\n;; SERVER: 127.0.0.53#53(127.0.0.53)\n`)
    return 0
  },
}

// ---- traceroute -------------------------------------------------------------------------

const tracerouteCmd: CmdDef = {
  brief: 'show the hops packets take to reach a host (simulated)',
  run: (ctx) => {
    const host = ctx.argv[1]
    if (!host) {
      err(ctx, 'traceroute: usage: traceroute HOST\n')
      return 1
    }
    const resolved = resolveHost(S(ctx), host)
    if (resolved === null) {
      err(ctx, `traceroute: cannot resolve ${host}\n`)
      return 1
    }
    const target = resolved === 'local' ? '127.0.0.1' : resolved
    const hops: [string, string][] =
      resolved === 'local'
        ? [['gateway', '10.0.0.1'], ['reef-switch.island', '10.0.0.2'], [S(ctx).env.HOSTNAME, '127.0.0.1']]
        : [['gateway (your router)', '10.0.0.1'], ['tide-cable.island', '192.0.2.1'], [host, target]]
    out(ctx, `traceroute to ${host} (${target}), 3 hops max\n`)
    let i = 1
    for (const [name, ip] of hops) {
      const ms = (i * 1.7 + 0.4).toFixed(1)
      out(ctx, ` ${i}   ${name} (${ip})   ${ms} ms\n`)
      i++
    }
    return 0
  },
}

// ---- uptime / free (server vitals) --------------------------------------------------------

const uptimeCmd: CmdDef = {
  brief: 'how long the machine has been up + load averages',
  run: (ctx) => {
    out(ctx, ' 03:25:07 up 3 days,  4:12,  1 user,  load average: 0.10, 0.08, 0.02\n')
    return 0
  },
}

const freeCmd: CmdDef = {
  brief: 'show memory use (-h for human sizes)',
  run: (ctx) => {
    out(ctx, '       total   used   free   available\n')
    out(ctx, 'Mem:   3.8Gi  1.2Gi  1.6Gi   2.3Gi\n')
    out(ctx, 'Swap:  2.0Gi     0B  2.0Gi\n')
    return 0
  },
}

// ---- rsync (smarter remote copy: dedup, preserves everything) ------------------------------

const rsyncCmd: CmdDef = {
  brief: 'copy files to/from another machine, sending only what changed (simulated)',
  run: (ctx) => {
    const args = ctx.argv.slice(1).filter((a) => !a.startsWith('-'))
    if (args.length !== 2) {
      err(ctx, 'rsync: usage: rsync FILE USER@HOST:DEST   |   rsync USER@HOST:FILE DEST\n')
      return 1
    }
    const [src, dst] = args
    const sess = S(ctx)
    const parseSide = (side: string): { local: boolean; host: string; path: string } => {
      const c = side.indexOf(':')
      if (c === -1) return { local: true, host: '', path: side }
      const before = side.slice(0, c)
      const host = before.includes('@') ? before.slice(before.indexOf('@') + 1) : before
      return { local: false, host, path: side.slice(c + 1) }
    }
    const s = parseSide(src)
    const d = parseSide(dst)
    if (s.local === d.local) {
      err(ctx, 'rsync: one side must be remote (USER@HOST:PATH)\n')
      return 1
    }
    if (s.local) {
      let content: string
      try {
        const node = sess.fs.tryGet(absResolve(sess, s.path), ctx.io.user)
        if (!node || node.kind !== 'file') throw new Error('No such file or directory')
        content = (node as { content: string }).content
      } catch (e) {
        err(ctx, `rsync: ${s.path}: ${(e as Error).message}\n`)
        return 1
      }
      const name = basename(d.path.endsWith('/') ? d.path + basename(s.path) : d.path)
      const existing = sess.remoteFiles[d.host]?.[name]
      sess.remoteFiles[d.host] = { ...(sess.remoteFiles[d.host] ?? {}), [name]: content }
      if (existing === content) {
        out(ctx, `sending incremental file list\n(nothing new — ${name} already matches, rsync sent nothing)\n`)
      } else {
        out(ctx, `sending incremental file list\n${name}\nsent ${content.length} bytes  received 35 bytes\nspeedup is 1.03 (dedup magic: only the changed parts travel)\n`)
      }
      return 0
    }
    const name = basename(s.path)
    const content = sess.remoteFiles[s.host]?.[name]
    if (content === undefined) {
      err(ctx, `rsync: ${s.path}: No such file or directory (nothing called that over there)\n`)
      return 1
    }
    const dest = d.path.endsWith('/') ? d.path + name : d.path
    try {
      sess.fs.createFile(absResolve(sess, dest), content, { user: ctx.io.user })
    } catch (e) {
      err(ctx, `rsync: ${dest}: ${(e as Error).message}\n`)
      return 1
    }
    out(ctx, `sending incremental file list\n${name}\nsent ${content.length} bytes  received 35 bytes\nspeedup is 1.03\n`)
    return 0
  },
}

// ---- systemctl (simulated units) -------------------------------------------------------------

function serviceDefault(sess: ShellSession, unit: string): { active: boolean; enabled: boolean } {
  // units exist only once their package is installed; installing starts them
  const known: Record<string, string> = { sshd: 'openssh-server', nginx: 'nginx', fail2ban: 'fail2ban' }
  const pkg = known[unit]
  if (!pkg) return { active: false, enabled: false }
  const installed = sess.installedPkgs.includes(pkg)
  const state = sess.services[unit]
  if (state) return state
  return { active: installed, enabled: installed }
}

function serviceState(sess: ShellSession, unit: string): { active: boolean; enabled: boolean } {
  const st = sess.services[unit]
  const base = serviceDefault(sess, unit)
  return st ? { active: st.active, enabled: st.enabled } : base
}

function setService(sess: ShellSession, unit: string, patch: { active?: boolean; enabled?: boolean }): void {
  const cur = serviceState(sess, unit)
  sess.services[unit] = { active: patch.active ?? cur.active, enabled: patch.enabled ?? cur.enabled }
}

const SYSTEM_UNITS = ['sshd', 'nginx', 'fail2ban']

const systemctlCmd: CmdDef = {
  brief: 'control system services: status, start, stop, restart, enable (simulated)',
  run: (ctx) => {
    const sess = S(ctx)
    const args = ctx.argv.slice(1).filter((a) => !a.startsWith('-'))
    const sub = args[0]
    if (!sub) {
      err(ctx, 'systemctl: usage: systemctl status UNIT | start | stop | restart | enable | disable | is-active UNIT\n')
      return 1
    }
    let unit = args[1] ?? ''
    unit = unit.replace(/\.service$/, '')
    const needsRoot = sub !== 'status' && sub !== 'is-active'
    if (needsRoot && ctx.io.user !== 'root') {
      err(ctx, `systemctl: permission denied — services belong to the whole machine (try sudo)\n`)
      return 1
    }
    const st = serviceState(sess, unit)
    switch (sub) {
      case 'status': {
        if (!SYSTEM_UNITS.includes(unit)) {
          err(ctx, `Unit ${unit}.service could not be found.\n(this island runs: ${SYSTEM_UNITS.join(', ')})\n`)
          return 4
        }
        const dot = st.active ? '●' : '○'
        out(ctx, `${dot} ${unit}.service - ${unit === 'sshd' ? 'OpenBSD Secure Shell server' : unit === 'nginx' ? 'A high performance web server' : 'ban brute-forcers automatically'}\n`)
        out(ctx, `     Loaded: loaded (${st.enabled ? 'enabled; preset: enabled' : 'disabled'})\n`)
        out(ctx, `     Active: ${st.active ? 'active (running)' : 'inactive (dead)'}\n`)
        if (st.active) out(ctx, `   Main PID: 412 (${unit})\n`)
        return st.active ? 0 : 3
      }
      case 'is-active':
        out(ctx, (st.active ? 'active' : 'inactive') + '\n')
        return st.active ? 0 : 3
      case 'start':
      case 'restart':
        if (!SYSTEM_UNITS.includes(unit)) {
          err(ctx, `Unit ${unit}.service could not be found.\n`)
          return 4
        }
        setService(sess, unit, { active: true })
        return 0
      case 'stop':
        setService(sess, unit, { active: false })
        out(ctx, `(stopped — real servers do this to services they are about to reconfigure)\n`)
        return 0
      case 'enable':
        if (!SYSTEM_UNITS.includes(unit)) {
          err(ctx, `Unit ${unit}.service could not be found.\n`)
          return 4
        }
        setService(sess, unit, { enabled: true })
        out(ctx, `Created symlink /etc/systemd/system/multi-user.target.wants/${unit}.service\n`)
        return 0
      case 'disable':
        setService(sess, unit, { enabled: false })
        out(ctx, `Removed /etc/systemd/system/multi-user.target.wants/${unit}.service\n`)
        return 0
      default:
        err(ctx, 'systemctl: unknown subcommand\n')
        return 1
    }
  },
}

// ---- crontab (scheduled jobs) -----------------------------------------------------------------

const crontabCmd: CmdDef = {
  brief: 'read or set your scheduled jobs (cron)',
  run: (ctx) => {
    const sess = S(ctx)
    const opt = ctx.argv[1]
    if (!opt || opt === '-l') {
      out(ctx, sess.crontab === '' ? `no crontab for ${ctx.io.user}\n` : sess.crontab)
      return 0
    }
    if (opt === '-r') {
      sess.crontab = ''
      out(ctx, '(crontab emptied)\n')
      return 0
    }
    if (opt === '-') {
      sess.crontab = ctx.io.stdin.endsWith('\n') ? ctx.io.stdin : ctx.io.stdin + '\n'
      return 0
    }
    if (opt === '-e') {
      err(ctx, 'crontab: -e opens an editor on a real machine.\nOn the island: write your lines into a file, then: crontab FILE   (or echo ... | crontab -)\n')
      return 1
    }
    // crontab FILE
    const node = sess.fs.tryGet(absResolve(sess, opt), ctx.io.user)
    if (!node || node.kind !== 'file') {
      err(ctx, `crontab: ${opt}: No such file or directory\n`)
      return 1
    }
    sess.crontab = (node as { content: string }).content.endsWith('\n') ? (node as { content: string }).content : (node as { content: string }).content + '\n'
    return 0
  },
}

// ---- fail2ban-client (the guard dog's kennel view) ----------------------------------------------

const fail2banClientCmd: CmdDef = {
  brief: 'show what fail2ban banned (apt install fail2ban first)',
  run: (ctx) => {
    const sess = S(ctx)
    if (!sess.installedPkgs.includes('fail2ban')) {
      err(ctx, 'bash: fail2ban-client: command not found\n(the guard dog is not installed: sudo apt install fail2ban)\n')
      return 127
    }
    const sub = ctx.argv[1] ?? 'status'
    if (sub !== 'status') {
      err(ctx, 'fail2ban-client: usage: fail2ban-client status [sshd]\n')
      return 1
    }
    const jail = ctx.argv[2] ?? ''
    if (jail && jail !== 'sshd') {
      err(ctx, `fail2ban-client: the island runs one jail: sshd\n`)
      return 1
    }
    if (!jail) {
      out(ctx, 'Status\n|- Number of jail:\t1\n`- Jail list:\tsshd\n')
      return 0
    }
    // the banned list is derived from the log: every IP with a Failed password
    let failed = 0
    const ips = new Set<string>()
    try {
      const node = sess.fs.tryGet('/var/log/auth.log', 'root')
      if (node && node.kind === 'file') {
        for (const line of node.content.split('\n')) {
          const m = /Failed password.*from (\d{1,3}(\.\d{1,3}){3})/.exec(line)
          if (m) {
            failed++
            ips.add(m[1])
          }
        }
      }
    } catch {
      /* no log, no bans */
    }
    out(ctx, 'Status for the jail: sshd\n')
    out(ctx, '|- Filter\n')
    out(ctx, `|  |- Currently failed:\t${failed}\n`)
    out(ctx, `|  \`- Total failed:\t${failed}\n`)
    out(ctx, '`- Actions\n')
    out(ctx, `   |- Currently banned:\t${ips.size}\n`)
    out(ctx, `   \`- Banned IP list:\t${[...ips].join(' ') || '(none)'}\n`)
    return 0
  },
}

// ---- netplan (the static-IP config, applied) ------------------------------------------------------

const netplanCmd: CmdDef = {
  brief: 'apply the network config written in /etc/netplan/',
  run: (ctx) => {
    const sub = ctx.argv[1]
    if (sub !== 'apply') {
      err(ctx, 'netplan: usage: sudo netplan apply\n(writes your /etc/netplan/*.yaml into the live network config)\n')
      return 1
    }
    if (ctx.io.user !== 'root') {
      err(ctx, 'netplan: permission denied — the network belongs to root (try sudo)\n')
      return 1
    }
    out(ctx, 'Configuration applied.\n')
    return 0
  },
}

export const NETSEC_COMMANDS: Record<string, CmdDef> = {
  ip: ipCmd,
  nslookup: nslookupCmd,
  tee: teeCmd,
  hostnamectl: hostnamectlCmd,
  ufw: ufwCmd,
  ss: ssCmd,
  ssh: sshCmd,
  scp: scpCmd,
  'ssh-keygen': sshKeygenCmd,
  'ssh-copy-id': sshCopyIdCmd,
  dig: digCmd,
  traceroute: tracerouteCmd,
  uptime: uptimeCmd,
  free: freeCmd,
  rsync: rsyncCmd,
  systemctl: systemctlCmd,
  crontab: crontabCmd,
  'fail2ban-client': fail2banClientCmd,
  netplan: netplanCmd,
}

export { isLocalHost, shortHost }
