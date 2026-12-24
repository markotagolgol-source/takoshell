// ---------------------------------------------------------------------------
// commands-extra.ts — chapter 2–7 command set: find, sed, du, df, ps, kill
// (extended), apt (simulated repo), ping/curl/wget (simulated network), and
// the installable fun trio: cowsay, sl, fortune.
// Registered into COMMANDS by commands.ts.
// ---------------------------------------------------------------------------

import { basename, FsNode, fileSize, joinPath, segments } from './fs'
import { CmdError, ShellSession, SysProc } from './shell'
import { CmdCtx } from './commands'
import { out, err, S, absResolve, readTextFile, parseFlags } from './commands'

// ---- find -------------------------------------------------------------------

const findCmd = {
  brief: 'search for files and directories',
  run: (ctx: CmdCtx): number => {
    const args = ctx.argv.slice(1)
    let startPath = '.'
    const opts: { name?: string; type?: string } = {}
    let i = 0
    while (i < args.length) {
      const a = args[i]
      if (a === '-name') {
        opts.name = args[++i]
        i++
      } else if (a === '-type') {
        opts.type = args[++i]
        i++
      } else if (!a.startsWith('-') && i === 0) {
        startPath = a
      } else {
        err(ctx, `find: unknown option or bad usage: ${a}\n`)
        return 1
      }
      i++
    }
    let re: RegExp | null = null
    if (opts.name) {
      // convert glob pattern to regex
      const rx = opts.name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')
      re = new RegExp(`^${rx}$`)
    }
    const startAbs = absResolve(S(ctx), startPath)
    let count = 0
    const walk = (abs: string, rel: string): void => {
      const node = S(ctx).fs.tryGet(abs, ctx.io.user)
      if (!node) return
      const kind = node.kind === 'dir' ? 'd' : 'f'
      const typeOk = !opts.type || opts.type === kind
      const nameOk = !re || re.test(basename(abs))
      if (typeOk && nameOk) {
        out(ctx, (rel === '.' ? '.' : rel) + '\n')
        count++
        if (count > 500) throw new CmdError('too many results — narrowing search for your safety', 1)
      }
      if (node.kind === 'dir') {
        for (const c of node.children) {
          walk(joinPath(abs, c.name), rel === '.' ? `./${c.name}` : `${rel}/${c.name}`)
        }
      }
    }
    try {
      walk(startAbs, startPath)
    } catch (e) {
      if (e instanceof CmdError) {
        err(ctx, `find: ${e.message}\n`)
        return 1
      }
      throw e
    }
    return 0
  },
}

// ---- sed (teach subset: s/// with optional g, -i) -----------------------------

const sedCmd = {
  brief: 'stream-edit text (substitute s/old/new/)',
  run: (ctx: CmdCtx): number => {
    const args = ctx.argv.slice(1)
    let inPlace = false
    let script = ''
    let fileArgs: string[] = []
    for (const a of args) {
      if (a === '-i') inPlace = true
      else if (!script) script = a
      else fileArgs.push(a)
    }
    const emit = (text: string): void => out(ctx, text.endsWith('\n') || text === '' ? text : text + '\n')
    const runOn = (apply: (text: string) => string): number => {
      try {
        if (fileArgs.length === 0) {
          if (inPlace) {
            err(ctx, 'sed: -i needs a file\n')
            return 1
          }
          emit(apply(ctx.io.stdin))
          return 0
        }
        for (const f of fileArgs) {
          const abs = absResolve(S(ctx), f)
          const content = readTextFile(S(ctx), abs, ctx.io.user)
          const result = apply(content)
          if (inPlace) S(ctx).fs.createFile(abs, result, { user: ctx.io.user })
          else emit(result)
        }
        return 0
      } catch (e) {
        err(ctx, `sed: ${(e as Error).message}\n`)
        return 1
      }
    }

    const sub = /^s(.)(.*?)\1(.*?)\1([gi]*)$/.exec(script)
    if (sub) {
      const [, , pat, rep, flags] = sub
      const re = new RegExp(pat, flags.includes('g') ? 'g' : '')
      return runOn((text) => text.split('\n').map((l) => l.replace(re, rep)).join('\n'))
    }
    const del = /^(?:\/([^/]+)\/|([0-9]+))d$/.exec(script)
    if (del) {
      const lineRe = del[1] ? new RegExp(del[1]) : null
      const lineNo = del[2] ? parseInt(del[2], 10) : null
      return runOn((text) =>
        text
          .split('\n')
          .filter((l, i) => {
            if (lineRe) return !lineRe.test(l)
            if (lineNo !== null) return i + 1 !== lineNo
            return true
          })
          .join('\n'),
      )
    }
    err(ctx, 'sed: supported forms: s/old/new/[g]  |  /pattern/d  |  Nd\n')
    return 1
  },
}

// ---- du / df ------------------------------------------------------------------

const duCmd = {
  brief: 'estimate directory size',
  run: (ctx: CmdCtx): number => {
    const { flags, rest } = parseFlags(ctx.argv.slice(1))
    const targets = rest.length ? rest : ['.']
    const human = flags.has('h')
    const fmt = (n: number): string => (human ? (n < 1024 ? `${n}K` : `${(n / 1024).toFixed(1)}M`) : `${Math.ceil(n / 1024)}`)
    let rc = 0
    for (const t of targets) {
      const abs = absResolve(S(ctx), t)
      const node = S(ctx).fs.tryGet(abs, ctx.io.user)
      if (!node) {
        err(ctx, `du: cannot access '${t}': No such file or directory\n`)
        rc = 1
        continue
      }
      const size = duSize(S(ctx), abs, ctx.io.user)
      out(ctx, `${fmt(size)}\t${t}\n`)
    }
    return rc
  },
}

function duSize(sess: ShellSession, abs: string, user: string): number {
  const node = sess.fs.tryGet(abs, user)
  if (!node) return 0
  if (node.kind === 'file') return Math.max(4, Math.ceil(fileSize(node) / 1024))
  return node.children.reduce((acc, c) => acc + duSize(sess, joinPath(abs, c.name), user), 4)
}

const dfCmd = {
  brief: 'show disk space',
  run: (ctx: CmdCtx): number => {
    // one believable filesystem, sized by the mission if needed
    const disk = S(ctx).disk
    const rows: [string, number, number][] = [
      ['/dev/vda1', disk?.totalMb ?? 8388608, disk ? dfMissionUsed(S(ctx)) : dfUsed(S(ctx))],
      ['tmpfs', 512, 12],
    ]
    const h = (n: number) => (n >= 1024 ? `${(n / 1024).toFixed(1)}G` : `${n}M`) // n in MB
    const cells = rows.map(([fs, total, used]) => ({
      fs,
      size: h(total),
      used: h(used),
      avail: h(Math.max(0, total - used)),
      pct: `${Math.min(100, Math.round((used / total) * 100))}%`,
      mount: fs === 'tmpfs' ? '/tmp' : '/',
    }))
    // real df right-aligns every column to its widest value — pad to match
    const w = (pick: (c: (typeof cells)[number]) => string) => Math.max(...cells.map((c) => pick(c).length))
    const wSize = w((c) => c.size)
    const wUsed = w((c) => c.used)
    const wAvail = w((c) => c.avail)
    const wPct = Math.max(4, w((c) => c.pct)) // 'Use%' header sets the floor
    out(ctx, `${'Filesystem'.padEnd(16)}${'Size'.padStart(wSize)}  ${'Used'.padStart(wUsed)}  ${'Avail'.padStart(wAvail)}  ${'Use%'.padStart(wPct)}  Mounted on\n`)
    for (const c of cells) {
      out(ctx, `${c.fs.padEnd(16)}${c.size.padStart(wSize)}  ${c.used.padStart(wUsed)}  ${c.avail.padStart(wAvail)}  ${c.pct.padStart(wPct)}  ${c.mount}\n`)
    }
    return 0
  },
}

function dfUsed(sess: ShellSession): number {
  // baseline system usage + actual island data (so scenarios can "fill" it)
  return 6131 + Math.round(sess.fs.serialize().length / 1024)
}

/** Declared-size view for mission disks: baseline + the story's file sizes.
 *  Live, so deleting the hog lets the disk breathe on the very next df. */
function dfMissionUsed(sess: ShellSession): number {
  let declaredBytes = 0
  const walk = (dir: FsNode) => {
    for (const c of dir.children) {
      if (c.size) declaredBytes += c.size
      else if (c.kind === 'dir') walk(c)
    }
  }
  walk(sess.fs.root)
  return sess.disk!.baselineMb + Math.ceil(declaredBytes / (1024 * 1024))
}

// ---- ps / kill ------------------------------------------------------------------

function allProcs(sess: ShellSession): SysProc[] {
  const jobsAsProcs = sess.jobs
    .filter((j) => j.state === 'running')
    .map((j) => ({ pid: j.pid, user: sess.user, cmd: j.cmdline, cpu: 0.2, mem: 4, state: 'running' as const }))
  return [...sess.systemProcs, ...jobsAsProcs]
}

const psCmd = {
  brief: 'list running processes',
  run: (ctx: CmdCtx): number => {
    const aux = ctx.argv.slice(1).some((a) => a.includes('a'))
    const procs = allProcs(S(ctx))
    if (aux) {
      out(ctx, 'USER       PID %CPU %MEM    COMMAND\n')
      for (const p of procs) {
        if (p.state === 'killed') continue
        out(ctx, `${p.user.padEnd(10)}${String(p.pid).padStart(4)} ${String(p.cpu).padStart(4)} ${String(p.mem).padStart(4)}    ${p.cmd}\n`)
      }
    } else {
      out(ctx, '    PID TTY          TIME CMD\n')
      for (const p of procs.filter((p) => p.user === ctx.io.user)) {
        out(ctx, `${String(p.pid).padStart(6)} pts/0        0:00 ${p.cmd}\n`)
      }
    }
    return 0
  },
}

const killCmdEx = {
  brief: 'stop a process by id',
  run: (ctx: CmdCtx): number => {
    let rc = 0
    const args = ctx.argv.slice(1).filter((a) => !a.startsWith('-') || /^-\d+$/.test(a))
    for (const spec of args) {
      // %N targets a background job of this session; plain numbers target PIDs
      const job = spec.startsWith('%') ? S(ctx).findJob(spec) : null
      if (job) {
        S(ctx).killJob(spec, ctx.io)
        continue
      }
      const pid = parseInt(spec, 10)
      if (isNaN(pid)) {
        err(ctx, `kill: (${spec}): No such process\n`)
        rc = 1
        continue
      }
      const proc = S(ctx).systemProcs.find((p) => p.pid === pid)
      if (proc) {
        if (ctx.io.user !== 'root' && proc.user === 'root') {
          err(ctx, `kill: (${pid}): Operation not permitted — it belongs to root (try sudo)\n`)
          rc = 1
          continue
        }
        proc.state = 'killed'
        continue
      }
      err(ctx, `kill: (${pid}): No such process\n`)
      rc = 1
    }
    return rc
  },
}

// ---- apt (simulated) -------------------------------------------------------------

export interface Pkg {
  name: string
  desc: string
  size: string
}

export const REPO: Pkg[] = [
  { name: 'cowsay', desc: 'a configurable talking cow', size: '22 kB' },
  { name: 'sl', desc: 'steam locomotive — punishment for typo-ing ls', size: '18 kB' },
  { name: 'fortune', desc: 'random wisdom, mostly dubious', size: '14 kB' },
  { name: 'htop', desc: 'a nicer top', size: '96 kB' },
  { name: 'jq', desc: 'JSON wrangler', size: '210 kB' },
  { name: 'cmatrix', desc: 'the matrix, in your terminal', size: '34 kB' },
  { name: 'openssh-server', desc: 'the ssh server — let other machines log in here', size: '1214 kB' },
  { name: 'nginx', desc: 'the web server — serve your own pages to the world', size: '1 462 kB' },
  { name: 'fail2ban', desc: 'bans brute-forcers automatically (reads the logs so you sleep)', size: '388 kB' },
]

const aptCmd = {
  brief: 'install and manage packages (simulated repo)',
  run: (ctx: CmdCtx): number => {
    const sub = ctx.argv[1]
    const rest = ctx.argv.slice(2).filter((a) => !a.startsWith('-'))
    const sess = S(ctx)
    const isRoot = ctx.io.user === 'root'
    switch (sub) {
      case 'update': {
        // fetching the catalog is readable by anyone, but refreshing it writes
        // /var/lib/apt/lists — system-wide, so it needs root (real apt prints
        // the Hit: line, then trips over the lock file)
        if (!isRoot) {
          out(ctx, 'Hit:1 http://repo.takoshell.local takoshell InRelease\n')
          err(
            ctx,
            'apt: permission denied. The catalog is system-wide — refreshing it needs super powers.\nTry: sudo apt update\n',
          )
          return 100
        }
        out(ctx, 'Hit:1 http://repo.takoshell.local takoshell InRelease\n')
        out(ctx, 'Reading package lists... Done\n')
        out(ctx, 'All packages are up to date. The cow is standing by.\n')
        return 0
      }
      case 'search': {
        if (!rest[0]) {
          err(ctx, 'apt: search what?\n')
          return 1
        }
        const q = rest[0].toLowerCase()
        const hits = REPO.filter((p) => p.name.includes(q) || p.desc.toLowerCase().includes(q))
        if (hits.length === 0) {
          out(ctx, `Nothing found for '${rest[0]}'. Even the repo shrugs.\n`)
          return 0
        }
        for (const p of hits) out(ctx, `${p.name}/stable 1.0 all\n  ${p.desc}\n`)
        return 0
      }
      case 'install': {
        if (!rest[0]) {
          err(ctx, 'apt: install what?\n')
          return 1
        }
        if (!isRoot) {
          err(ctx, `apt: permission denied. Packages install system-wide — you need super powers.\nTry: sudo apt install ${rest[0]}\n`)
          return 100
        }
        const pkg = REPO.find((p) => p.name === rest[0])
        if (!pkg) {
          err(ctx, `apt: unable to locate package '${rest[0]}'\n`)
          return 100
        }
        if (sess.installedPkgs.includes(pkg.name)) {
          out(ctx, `${pkg.name} is already the newest version (${pkg.size}).\n`)
          return 0
        }
        out(ctx, `Reading package lists... Done\nBuilding dependency tree... Done\n`)
        out(ctx, `The following NEW packages will be installed:\n  ${pkg.name}\n`)
        out(ctx, `Need to get ${pkg.size} of archives.\n`)
        out(ctx, `Get:1 http://repo.takoshell.local takoshell/main ${pkg.name} ${pkg.size}\n`)
        out(ctx, `Unpacking ${pkg.name} ...\nSetting up ${pkg.name} ...\n`)
        sess.installedPkgs.push(pkg.name)
        // services start on install (real Ubuntu behavior): sshd, nginx, fail2ban
        if (pkg.name === 'openssh-server') {
          sess.services['sshd'] = { active: true, enabled: true }
          out(ctx, `Created symlink /etc/systemd/system/multi-user.target.wants/sshd.service\nsshd is now listening on port 22 (verify with ss -tln)\n`)
        } else if (pkg.name === 'nginx') {
          sess.services['nginx'] = { active: true, enabled: true }
          try {
            sess.fs.mkdir('/var/www/html', { recursive: true, user: 'root' })
          } catch {
            /* exists */
          }
          sess.fs.createFileDeep('/var/www/html/index.html', '<h1>Welcome to nginx on the island!</h1>\n<p>If you see this page, your web server is working. Now make it yours.</p>\n', 'root')
          out(ctx, `Created symlink /etc/systemd/system/multi-user.target.wants/nginx.service\n`)
        } else if (pkg.name === 'fail2ban') {
          sess.services['fail2ban'] = { active: true, enabled: true }
          out(ctx, `fail2ban is watching /var/log/auth.log — try: sudo fail2ban-client status sshd\n`)
        }
        out(ctx, `\nDone. Try typing: ${pkg.name === 'cowsay' ? 'cowsay hello' : pkg.name}\n`)
        return 0
      }
      case 'upgrade': {
        if (!isRoot) {
          err(ctx, 'apt: permission denied. Upgrades are system-wide (try sudo)\n')
          return 100
        }
        if (sess.aptUpgraded) {
          out(ctx, 'Reading package lists... Done\nCalculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove — all packages are up to date.\n')
          return 0
        }
        sess.aptUpgraded = true
        out(ctx, 'Reading package lists... Done\nCalculating upgrade... Done\n')
        out(ctx, 'The following packages will be upgraded:\n  curl openssl libssl3\n')
        out(ctx, '3 upgraded, 0 newly installed, 0 to remove.\n')
        out(ctx, 'Setting up curl (1:7.88.1-10+tako2) ...\nSetting up openssl (3.0.11-1+tako3) ...\nSetting up libssl3 (3.0.11-1+tako2) ...\n')
        out(ctx, '\nUpdated. On a real server, updates close security holes — this is the chore that keeps your box safe (unattended-upgrades can automate it).\n')
        return 0
      }
      case 'remove': {
        if (!isRoot) {
          err(ctx, 'apt: permission denied. Try: sudo apt remove <pkg>\n')
          return 100
        }
        const name = rest[0]
        const idx = sess.installedPkgs.indexOf(name)
        if (idx === -1) {
          err(ctx, `apt: package '${name}' is not installed\n`)
          return 100
        }
        sess.installedPkgs.splice(idx, 1)
        out(ctx, `Removing ${name} ...\n`)
        return 0
      }
      case 'list': {
        const installed = rest.includes('--installed')
        for (const p of REPO) {
          const inst = sess.installedPkgs.includes(p.name)
          if (installed && !inst) continue
          out(ctx, `${p.name}/stable 1.0 ${inst ? '[installed]' : ''}\n`)
        }
        return 0
      }
      default:
        err(ctx, 'apt: usage: apt update | search | install | remove | upgrade | list\n')
        return 1
    }
  },
}

// ---- network (simulated) -----------------------------------------------------------

const HOSTS: Record<string, Record<string, string>> = {
  'takoshell.io': {
    '/': [
      '# Welcome to takoshell.io',
      '',
      'The island gazette — all the news that fits, we print.',
      '* Tip of the day: Tab completes. Use it. Be happy.',
      '* Secret: the academy hides a password at /academy',
    ].join('\n'),
    '/academy': [
      '# TakoShell Academy',
      '',
      'Lesson 1: the password of the day is: honk-honk-42',
      'Lesson 2: there is no lesson 2. There never was.',
    ].join('\n'),
  },
  'weather.island': {
    '/': 'Sun, with a chance of flying fish. 24°C. Perfect terminal weather.',
  },
}

const netFail = (ctx: CmdCtx, host: string): number => {
  err(ctx, `${host}: Name or service not known — this island only knows: ${Object.keys(HOSTS).join(', ')} (or add the name to /etc/hosts)\n`)
  return 1
}

const pingCmd = {
  brief: 'check that a host is reachable (simulated)',
  run: async (ctx: CmdCtx): Promise<number> => {
    let host: string | undefined
    let count = 4
    const argv = ctx.argv.slice(1)
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i]
      if (a === '-c') count = parseInt(argv[++i] ?? '4', 10) || 4
      else if (/^-c(\d+)$/.test(a)) count = parseInt(a.slice(2), 10)
      else if (!a.startsWith('-')) host = a
    }
    if (!host) {
      err(ctx, 'ping: usage: ping [-c COUNT] HOST\n')
      return 1
    }
    const { resolveHost } = await import('./commands-netsec')
    const ip = resolveHost(S(ctx), host)
    if (ip === null) return netFail(ctx, host)
    const showIp = ip === 'local' ? '127.0.0.1' : ip
    out(ctx, `PING ${host} (${showIp}) 56(84) bytes of data.\n`)
    let total = 0
    const rounds = Math.max(1, Math.min(count, 20))
    for (let i = 1; i <= rounds; i++) {
      const ms = (8 + Math.floor(Math.random() * 20)) + 0.4
      total += ms
      out(ctx, `64 bytes from ${host} (${showIp}): icmp_seq=${i} ttl=64 time=${ms.toFixed(1)} ms\n`)
      await new Promise((r) => setTimeout(r, 180))
      if (S(ctx).activeCancel) {
        S(ctx).activeCancel = null
        break
      }
    }
    out(ctx, `\n--- ${host} ping statistics ---\n${rounds} packets transmitted, ${rounds} received, 0% packet loss\n`)
    return 0
  },
}

const curlCmd = {
  brief: 'fetch a page from the (simulated) web',
  run: async (ctx: CmdCtx): Promise<number> => {
    const url = ctx.argv[1]
    if (!url) {
      err(ctx, 'curl: try: curl http://takoshell.io\n')
      return 1
    }
    const m = /^(?:(https?):\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/.exec(url)
    if (!m) {
      err(ctx, `curl: (3) bad URL: ${url}\n`)
      return 3
    }
    const [, scheme = 'http', host, port = '80', path = '/'] = m
    const { isLocalHost, localPage } = await import('./commands-netsec')
    if (isLocalHost(host)) {
      // your own machine — this port is served only if a service (or tunnel) listens
      if (scheme === 'https') {
        err(ctx, `curl: (35) OpenSSL SSL_connect: no TLS configured on this island's local server\n(http works: curl http://localhost — the padlock needs a certificate, see the course's The Padlock mission)\n`)
        return 35
      }
      const page = localPage(S(ctx), port)
      if (page.kind === 'refused') {
        err(ctx, `curl: (7) Failed to connect to localhost port ${port}: Connection refused\n(nothing listens there yet — is the service started? ss -tln shows the doors)\n`)
        return 7
      }
      out(ctx, page.content)
      return 0
    }
    const site = HOSTS[host]
    if (!site) return netFail(ctx, host)
    const page = site[path]
    if (page === undefined) {
      err(ctx, `curl: (404) Not Found — ${host} has no page at ${path}\n`)
      return 22
    }
    out(ctx, page + '\n')
    return 0
  },
}

const wgetCmd = {
  brief: 'download a page to a file (simulated)',
  run: async (ctx: CmdCtx): Promise<number> => {
    const url = ctx.argv[1]
    if (!url) {
      err(ctx, 'wget: usage: wget URL\n')
      return 1
    }
    const m = /^(?:(https?):\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/.exec(url)
    if (!m) {
      err(ctx, `wget: bad URL: ${url}\n`)
      return 1
    }
    const [, , host, port = '80', path = '/'] = m
    const { isLocalHost, localPage } = await import('./commands-netsec')
    let page: string | undefined
    if (isLocalHost(host)) {
      const res = localPage(S(ctx), port)
      if (res.kind === 'refused') {
        err(ctx, `wget: failed to connect to localhost port ${port}: Connection refused\n`)
        return 4
      }
      page = res.content
    } else {
      const site = HOSTS[host]
      if (!site) return netFail(ctx, host)
      page = site[path]
      if (page === undefined) {
        err(ctx, `wget: server returned 404 for ${path}\n`)
        return 8
      }
    }
    const fname = path === '/' ? 'index.html' : basename(path)
    S(ctx).fs.createFile(absResolve(S(ctx), fname), page + '\n', { user: ctx.io.user })
    out(ctx, `--2026-12-17--  ${host}${path}\n`)
    out(ctx, `Resolving ${host}... connected\n`)
    out(ctx, `Saving to: '${fname}'\n\n'${fname}' saved [${page!.length}]\n`)
    return 0
  },
}

// ---- installable fun ---------------------------------------------------------------

const cowsayArt = (text: string): string => {
  const lines = text.split('\n')
  const width = Math.max(...lines.map((l) => l.length))
  const border = ' ' + '_'.repeat(width + 2)
  const body = lines.map((l, i) => {
    const isSingle = lines.length === 1
    const open = isSingle ? '( ' : i === 0 ? '/ ' : i === lines.length - 1 ? '\\ ' : '| '
    const close = isSingle ? ' )' : i === 0 ? ' \\' : i === lines.length - 1 ? ' /' : ' |'
    return `${open}${l.padEnd(width)}${close}`
  })
  const bottom = ' ' + '-'.repeat(width + 2)
  const cow = [
    '        \\   ^__^',
    '         \\  (oo)\\_______',
    '            (__)\\       )\\/\\',
    '                ||----w |',
    '                ||     ||',
  ]
  return [border, ...body, bottom, ...cow].join('\n') + '\n'
}

const cowsayCmd = {
  brief: 'a configurable talking cow (apt install cowsay)',
  run: (ctx: CmdCtx): number => {
    if (!S(ctx).installedPkgs.includes('cowsay')) {
      err(ctx, "bash: cowsay: command not found\n(the cow is not installed. Try: sudo apt install cowsay)\n")
      return 127
    }
    const text = ctx.argv.slice(1).join(' ') || 'moo?'
    out(ctx, cowsayArt(text))
    return 0
  },
}

const FORTUNES = [
  'A keyboard is mightier than the sword — but only if you know where Tab is.',
  'There are two hard things in Linux: permissions, and remembering to check them.',
  'The best time to read the man page was yesterday. The second best time is now.',
  'sudo makes you root. Wisdom keeps you root for a short time.',
  'Every expert was once a person who typed rm -rf and learned.',
  'A clean pipe is a happy pipe. sort | uniq -c and breathe.',
]

const fortuneCmd = {
  brief: 'random wisdom (apt install fortune)',
  run: (ctx: CmdCtx): number => {
    if (!S(ctx).installedPkgs.includes('fortune')) {
      err(ctx, 'bash: fortune: command not found\n(install it: sudo apt install fortune)\n')
      return 127
    }
    out(ctx, FORTUNES[Math.floor(Math.random() * FORTUNES.length)] + '\n')
    return 0
  },
}

const SL_FRAMES = [
  ['      ====        ________', '  _D _|  |_______|        |_|', '   |(_)---  |   H\\_______/', '   |/     |   |   H  H  |', '   |      |   |   H  H  |'],
  ['      ====        ________', '  _D _|  |_______|        |_|', '   |(_)---  |   H\\_______/', '   |/     |   |   H  H  |', '    \\      |   |   H  H  |'],
]

const slCmd = {
  brief: 'steam locomotive (apt install sl) — for when you typo ls',
  run: (ctx: CmdCtx): number => {
    if (!S(ctx).installedPkgs.includes('sl')) {
      err(ctx, 'bash: sl: command not found\n(did you mean \'ls\'? or install the train: sudo apt install sl)\n')
      return 127
    }
    out(ctx, SL_FRAMES[0].join('\n') + '\n')
    out(ctx, '                     you typed sl, not ls. The train forgives you.\n')
    return 0
  },
}

// ---- export for registry -----------------------------------------------------------

import { CmdDef } from './commands'

export const EXTRA_COMMANDS: Record<string, CmdDef> = {
  find: findCmd,
  sed: sedCmd,
  du: duCmd,
  df: dfCmd,
  ps: psCmd,
  apt: aptCmd,
  ping: pingCmd,
  curl: curlCmd,
  wget: wgetCmd,
  cowsay: cowsayCmd,
  fortune: fortuneCmd,
  sl: slCmd,
}

// kill is merged separately by commands.ts (replacing the jobs-only version)
export { killCmdEx }

