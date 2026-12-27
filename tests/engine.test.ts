// ---------------------------------------------------------------------------
// engine.test.ts — behavior tests for the virtual Linux engine: parse,
// filesystem semantics, pipes/redirects, permissions, scripting, exit codes.
// These assert REAL bash-like behavior, because "the commands feel real" is
// the product's core promise.
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import { baseFs } from '../src/engine/basefs'
import { Fs, FsError, modeString, permOf } from '../src/engine/fs'
import { ParseIncompleteError, ParseSyntaxError, parse } from '../src/engine/parse'
import { ShellSession } from '../src/engine/shell'
import { expandGlob } from '../src/engine/glob'
import { applyMissionSeeds } from '../src/engine/missionSeed'
import { InteractiveShell } from '../src/engine/interactive'

function makeSess(seed?: Record<string, unknown>): ShellSession {
  const sess = new ShellSession(baseFs())
  if (seed) {
    const home = sess.fs.tryGet('/home/tako')!
    sess.fs.applySpec(home, seed as never, 'tako')
  }
  return sess
}

async function run(sess: ShellSession, line: string): Promise<string> {
  const chunks: string[] = []
  await sess.runLine(line, { out: (s) => chunks.push(s) })
  return chunks.join('')
}

describe('parser', () => {
  it('parses simple commands, pipes, and logic', () => {
    expect(parse('ls -l foo').type).toBe('simple')
    expect(parse('cat a | grep b | wc -l').type).toBe('pipeline')
    expect(parse('true && echo hi || echo bye').type).toBe('andor')
  })

  it('rejects garbage with a syntax error', () => {
    expect(() => parse('ls | | wc')).toThrow(ParseSyntaxError)
    expect(() => parse('fi')).toThrow(ParseSyntaxError)
  })

  it('flags incomplete input for the PS2 continuation prompt', () => {
    expect(() => parse('echo "unterminated')).toThrow(ParseIncompleteError)
    expect(() => parse('if true')).toThrow(ParseIncompleteError)
  })

  it('keeps quoted strings intact', async () => {
    const sess = makeSess()
    expect(await run(sess, 'echo "a  b   c"')).toBe('a  b   c\n')
    expect(await run(sess, "echo 'no $HOME expansion'")).toBe('no $HOME expansion\n')
  })
})

describe('filesystem', () => {
  it('normalizes tricky paths', () => {
    const fs = baseFs()
    expect(fs.resolve('/home/tako', './Pictures/../Documents')).toBe('/home/tako/Documents')
    expect(fs.resolve('/home/tako', '../../etc')).toBe('/etc')
    expect(fs.resolve('/', 'home/tako')).toBe('/home/tako')
  })

  it('enforces permissions like the real thing', () => {
    const fs = baseFs()
    // traversal into /root is blocked for tako (x bit), allowed for root
    expect(() => fs.get('/root/anything', 'tako')).toThrow(FsError)
    expect(() => fs.get('/root', 'root')).not.toThrow()
    const root = fs.get('/root', 'root')
    expect(permOf(root, 'tako').x).toBe(false)
    expect(permOf(root, 'tako').r).toBe(false)
    expect(permOf(root, 'root').r).toBe(true)
  })

  it('serializes and hydrates losslessly', () => {
    const fs = baseFs()
    const json = fs.serialize()
    const fs2 = Fs.hydrate(json)
    expect(fs2.serialize()).toBe(json)
    expect(fs2.tryGet('/etc/passwd')?.content).toMatch(/tako:x:1000/)
  })

  it('moves and copies trees', () => {
    const sess = makeSess()
    sess.fs.mkdir('/home/tako/a/b', { recursive: true })
    sess.fs.createFile('/home/tako/a/b/f.txt', 'data')
    sess.fs.copy('/home/tako/a', '/home/tako/copy', { recursive: true })
    expect(sess.fs.tryGet('/home/tako/copy/b/f.txt')?.content).toBe('data')
    sess.fs.move('/home/tako/a', '/home/tako/renamed')
    expect(sess.fs.tryGet('/home/tako/a')).toBeNull()
    expect(sess.fs.tryGet('/home/tako/renamed/b/f.txt')).not.toBeNull()
  })
})

describe('core commands', () => {
  it('pwd/cd behave', async () => {
    const sess = makeSess()
    await run(sess, 'cd /var/log')
    expect(await run(sess, 'pwd')).toBe('/var/log\n')
    await run(sess, 'cd')
    expect(sess.cwd).toBe('/home/tako')
    await run(sess, 'cd -')
    expect(sess.cwd).toBe('/var/log')
  })

  it('mkdir and errors match bash style', async () => {
    const sess = makeSess()
    const err: string[] = []
    const rc = await sess.runLine('mkdir /home/tako/dojo', { err: (s) => err.push(s) })
    expect(rc).toBe(0)
    const rc2 = await sess.runLine('mkdir /home/tako/dojo', { err: (s) => err.push(s) })
    expect(rc2).toBe(1)
    expect(err.join('')).toMatch(/File exists/)
    await sess.runLine('mkdir -p /home/tako/deep/nest')
    expect(sess.fs.exists('/home/tako/deep/nest')).toBe(true)
  })

  it('ls -l prints long format', async () => {
    const sess = makeSess({ 'notes.txt': 'hello' })
    const outp = await run(sess, 'ls -l /home/tako')
    expect(outp).toMatch(/-rw-r--r--/)
    expect(outp).toMatch(/notes\.txt/)
    expect(outp).toMatch(/total /)
  })

  it('rm protects the cwd and /', async () => {
    const sess = makeSess()
    const err: string[] = []
    await sess.runLine('rm -r /', { err: (s) => err.push(s) })
    expect(err.join('')).toMatch(/standing in|refusing/)
    expect(sess.fs.exists('/etc')).toBe(true)
  })

  it('cat concatenates files', async () => {
    const sess = makeSess({ a: 'one\n', b: 'two\n' })
    expect(await run(sess, 'cat a b')).toBe('one\ntwo\n')
  })
})

describe('pipes and redirection', () => {
  const seed = {
    'app.log': [
      'INFO boot ok',
      'ERROR disk almost full',
      'INFO user logged in',
      'ERROR disk really full',
      'WARN who unplugged the fish tank',
    ].join('\n'),
  }

  it('grep finds and counts', async () => {
    const sess = makeSess(seed)
    expect(await run(sess, 'grep ERROR app.log | wc -l')).toBe('2\n')
    expect(await run(sess, 'grep -c ERROR app.log')).toBe('2\n')
    expect(await run(sess, 'grep -i error app.log | head -n 1')).toBe('ERROR disk almost full\n')
  })

  it('grep -v inverts, exit codes follow grep semantics', async () => {
    const sess = makeSess(seed)
    expect(await run(sess, 'grep -v INFO app.log | wc -l')).toBe('3\n')
    const rcFound = await sess.runLine('grep ERROR app.log')
    expect(rcFound).toBe(0)
    const rcNone = await sess.runLine('grep NOPE app.log')
    expect(rcNone).toBe(1)
  })

  it('redirects write and append', async () => {
    const sess = makeSess()
    await sess.runLine('echo line1 > /home/tako/out.txt')
    expect(sess.fs.tryGet('/home/tako/out.txt')?.content).toBe('line1\n')
    await sess.runLine('echo line2 >> /home/tako/out.txt')
    expect(sess.fs.tryGet('/home/tako/out.txt')?.content).toBe('line1\nline2\n')
    await sess.runLine('echo noise 2> /dev/null')
  })

  it('stdin redirect feeds commands', async () => {
    const sess = makeSess(seed)
    expect(await run(sess, 'wc -l < /home/tako/app.log')).toBe('5\n')
  })

  it('sort | uniq -c tally works like the classic', async () => {
    const sess = makeSess({ votes: 'x\ny\nx\nx\nz\ny\n' })
    const outp = await run(sess, 'sort votes | uniq -c')
    expect(outp).toContain('3 x')
    expect(outp).toContain('2 y')
    expect(outp).toContain('1 z')
  })

  it('cut slices passwd fields like on a real server', async () => {
    const sess = makeSess()
    const outp = await run(sess, 'cut -d: -f1 /etc/passwd')
    expect(outp.split('\n')).toContain('tako')
    expect(outp.split('\n')).toContain('www-data')
  })
})

describe('scripting', () => {
  it('runs if/for scripts with variables and ${1:-default}', async () => {
    const sess = makeSess()
    sess.fs.createFile(
      '/home/tako/greet.sh',
      [
        '#!/bin/bash',
        'NAME=${1:-stranger}',
        'if [ "$NAME" = "stranger" ]',
        'then',
        '  echo "hello stranger"',
        'else',
        '  echo "hello $NAME"',
        'fi',
        'for fruit in apple pear',
        'do',
        '  echo "fruit: $fruit"',
        'done',
      ].join('\n'),
    )
    expect(await run(sess, 'bash /home/tako/greet.sh')).toContain('hello stranger')
    expect(await run(sess, 'bash /home/tako/greet.sh tako')).toContain('hello tako')
    const loopOut = await run(sess, 'bash /home/tako/greet.sh tako')
    expect(loopOut).toContain('fruit: apple')
    expect(loopOut).toContain('fruit: pear')
  })

  it('counts with while loops and $(( )) arithmetic', async () => {
    const sess = makeSess()
    sess.fs.createFile(
      '/home/tako/count.sh',
      [
        'COUNT=0',
        'TOTAL=3',
        'while [ "$COUNT" -lt "$TOTAL" ]',
        'do',
        '  echo "tick $COUNT"',
        '  COUNT=$((COUNT+1))',
        'done',
        'echo done counting',
      ].join('\n'),
    )
    const outp = await run(sess, 'bash /home/tako/count.sh')
    expect(outp).toContain('tick 0')
    expect(outp).toContain('tick 2')
    expect(outp).not.toContain('tick 3')
    expect(outp).toContain('done counting')
  })

  it('requires +x for direct execution and honors shebang', async () => {
    const sess = makeSess()
    sess.fs.createFile('/home/tako/tool.sh', '#!/bin/bash\necho ran-tool\n', { mode: 0o644 })
    const err: string[] = []
    const rc = await sess.runLine('/home/tako/tool.sh', { err: (s) => err.push(s) })
    expect(rc).toBe(126)
    expect(err.join('')).toMatch(/Permission denied/)
    await sess.runLine('chmod +x /home/tako/tool.sh')
    expect(await run(sess, '/home/tako/tool.sh')).toBe('ran-tool\n')
  })

  it('exit codes and $? work', async () => {
    const sess = makeSess()
    await sess.runLine('false')
    expect(await run(sess, 'echo $?')).toBe('1\n')
    await sess.runLine('true')
    expect(await run(sess, 'echo $?')).toBe('0\n')
    expect(await run(sess, 'false || echo saved')).toBe('saved\n')
    const rc = await sess.runLine('false && echo never')
    expect(rc).toBe(1)
  })

  it('while loops with command substitution terminate', async () => {
    const sess = makeSess()
    sess.fs.createFile(
      '/home/tako/watch.sh',
      ['echo 0 > /home/tako/state', 'while [ "$(cat /home/tako/state)" = "0" ]', 'do', '  echo "waiting…"', '  echo 1 > /home/tako/state', 'done', 'echo finished'].join('\n'),
    )
    const outp = await run(sess, 'bash /home/tako/watch.sh')
    expect(outp).toContain('waiting…')
    expect(outp).toContain('finished')
  })
})

describe('apt permissions', () => {
  async function runBoth(sess: ShellSession, line: string) {
    const o: string[] = []
    const e: string[] = []
    const rc = await sess.runLine(line, { out: (s) => o.push(s), err: (s) => e.push(s) })
    return { rc, stdout: o.join(''), stderr: e.join('') }
  }

  it('apt update without sudo reaches the repo, then fails on permission', async () => {
    const sess = makeSess()
    const { rc, stdout, stderr } = await runBoth(sess, 'apt update')
    expect(stdout).toContain('Hit:1') // reading the catalog is allowed — it got that far
    expect(stderr).toContain('permission denied')
    expect(stderr).toContain('sudo apt update')
    expect(rc).not.toBe(0)
    // and with sudo it succeeds
    const ok = await runBoth(sess, 'sudo apt update')
    expect(ok.rc).toBe(0)
    expect(ok.stdout).toContain('All packages are up to date')
  })

  it('apt install without sudo still refuses (regression guard)', async () => {
    const sess = makeSess()
    const { rc, stderr } = await runBoth(sess, 'apt install cowsay')
    expect(rc).not.toBe(0)
    expect(stderr).toContain('permission denied')
  })
})

describe('globs', () => {
  it('expands * without crossing / or matching dotfiles', () => {
    const sess = makeSess({ a: '1', b: '2', '.secret': 'x', sub: { c: '3' } as never })
    const matches = expandGlob(sess.fs, '/home/tako', '*.txt', 'tako')
    expect(matches).toEqual(['*.txt']) // no match → literal, bash style
    const all = expandGlob(sess.fs, '/home/tako', '*', 'tako')
    expect(all).toContain('a')
    expect(all).toContain('b')
    expect(all).not.toContain('.secret')
    expect(all).toContain('sub')
  })
})

describe('the sandbox is sacred', () => {
  it('nothing escapes: serialize→hydrate round trip stays self-contained', async () => {
    const sess = makeSess()
    await sess.runLine('mkdir -p /home/tako/mess && touch /home/tako/mess/x')
    const restored = ShellSession.restoreState(sess.serializeState())
    expect(restored.fs.exists('/home/tako/mess/x')).toBe(true)
    // and mutating the restored copy never touches the original
    await run(restored, 'rm -r /home/tako/mess')
    expect(sess.fs.exists('/home/tako/mess')).toBe(true)
  })
})

describe('permissions', () => {
  it('chmod + numeric modes behave', async () => {
    const sess = makeSess({ 'notes.txt': 'hello' })
    await sess.runLine('chmod 600 /home/tako/notes.txt')
    expect(modeString(sess.fs.get('/home/tako/notes.txt')!)).toBe('-rw-------')
    await sess.runLine('chmod 755 /home/tako/notes.txt')
    expect(modeString(sess.fs.get('/home/tako/notes.txt')!)).toBe('-rwxr-xr-x')
  })
})

// ---------------------------------------------------------------------------
// chapters 2–8 engine surface: find, sed, ps/kill, apt, network
// ---------------------------------------------------------------------------

import { COMMANDS } from '../src/engine/commands'

describe('chapters 2-8 commands', () => {
  it('find walks trees and matches globs', async () => {
    const sess = makeSess({ work: { 'a.txt': 'x', sub: { 'b.txt': 'y' } } })
    const outp = await run(sess, 'find . -name "*.txt"')
    expect(outp).toContain('a.txt')
    expect(outp).toContain('b.txt')
    expect(outp).not.toContain('sub/sub')
  })

  it('sed substitutes, previews, and edits in place', async () => {
    const sess = makeSess({ cfg: 'port=8080\n' })
    expect(await run(sess, "sed 's/8080/9090/' cfg")).toBe('port=9090\n')
    expect(sess.fs.tryGet('/home/tako/cfg')?.content).toBe('port=8080\n')
    await sess.runLine("sed -i 's/8080/9090/g' cfg")
    expect(sess.fs.tryGet('/home/tako/cfg')?.content).toBe('port=9090\n')
  })

  it('ps lists seeded processes and kill stops them (root needs sudo)', async () => {
    const sess = makeSess()
    sess.systemProcs.push({ pid: 666, user: 'tako', cmd: 'yes (runaway)', cpu: 99, mem: 2, state: 'running' })
    const outp = await run(sess, 'ps aux')
    expect(outp).toContain('666')
    expect(outp).toContain('runaway')
    const err: string[] = []
    const rc = await sess.runLine('kill 1', { err: (s) => err.push(s) })
    expect(rc).toBe(1)
    expect(err.join('')).toMatch(/Operation not permitted|belongs to root/)
    await sess.runLine('kill 666')
    expect(sess.systemProcs.find((p) => p.pid === 666)?.state).toBe('killed')
  })

  it('apt installs with sudo only, and cowsay works after', async () => {
    const sess = makeSess()
    const errs: string[] = []
    const rcNoRoot = await sess.runLine('apt install cowsay', { err: (s) => errs.push(s) })
    expect(rcNoRoot).toBe(100)
    expect(errs.join('')).toMatch(/sudo/)
    await sess.runLine('sudo apt install cowsay')
    expect(sess.installedPkgs).toContain('cowsay')
    expect(await run(sess, 'cowsay hello')).toMatch(/\^__\^/)
    await sess.runLine('sudo apt remove cowsay')
    expect(sess.installedPkgs).not.toContain('cowsay')
    const rcUnknown = await sess.runLine('cowsay hello')
    expect(rcUnknown).toBe(127)
  })

  it('the simulated web answers curl/ping/wget', async () => {
    const sess = makeSess()
    expect(await run(sess, 'curl http://takoshell.io')).toMatch(/Welcome to takoshell\.io/)
    expect(await run(sess, 'curl http://takoshell.io/academy')).toMatch(/honk-honk-42/)
    const errs: string[] = []
    const rc404 = await sess.runLine('curl http://takoshell.io/nope', { err: (s) => errs.push(s) })
    expect(rc404).toBe(22)
    await sess.runLine('wget http://takoshell.io')
    expect(sess.fs.tryGet('/home/tako/index.html')?.content).toMatch(/gazette/)
  })
})

describe('seed specs (Lost & Found regression)', () => {
  it('an empty object in a spec is an empty DIRECTORY, not a file', () => {
    const fs = Fs.fromSpec({ home: { tako: { Documents: {}, Downloads: {} } } })
    expect(fs.get('/home/tako/Documents').kind).toBe('dir')
    expect(fs.get('/home/tako/Downloads').kind).toBe('dir')
  })

  it('dir seeds merge into existing dirs and are idempotent', () => {
    const fs = Fs.fromSpec({ home: { tako: { Documents: {} } } })
    const home = fs.get('/home/tako')
    fs.applySpec(home, { Documents: { 'notes.txt': 'hello', archive: { 'code.txt': '8231' } } }, 'tako')
    fs.applySpec(home, { Documents: { 'notes.txt': 'hello', archive: { 'code.txt': '8231' } } }, 'tako')
    expect(fs.get('/home/tako/Documents/notes.txt').content).toBe('hello')
    expect(fs.get('/home/tako/Documents/archive/code.txt').content).toBe('8231')
    // no duplicates from re-application
    expect(fs.get('/home/tako/Documents').children.filter((c) => c.name === 'archive').length).toBe(1)
    expect(fs.get('/home/tako/Documents').children.filter((c) => c.name === 'notes.txt').length).toBe(1)
  })

  it('replaceFilesWithDirs heals a 0-byte file blocking a dir seed', () => {
    const fs = Fs.fromSpec({ home: { tako: { Documents: {} } } })
    // simulate the old bug: Documents exists as an empty FILE
    fs.get('/home/tako').children = fs.get('/home/tako').children.filter((c) => c.name !== 'Documents')
    fs.get('/home/tako').children.push({
      name: 'Documents', kind: 'file', mode: 0o644, uid: 'tako', gid: 'tako', mtime: 0, content: '', children: [],
    })
    const home = fs.get('/home/tako')
    // without the flag: blocked
    fs.applySpec(home, { Documents: { 'door.txt': 'DOOR-CODE' } }, 'tako')
    expect(fs.tryGet('/home/tako/Documents')!.kind).toBe('file')
    // with the flag: healed
    fs.applySpec(home, { Documents: { 'door.txt': 'DOOR-CODE' } }, 'tako', { replaceFilesWithDirs: true })
    expect(fs.get('/home/tako/Documents').kind).toBe('dir')
    expect(fs.get('/home/tako/Documents/door.txt').content).toBe('DOOR-CODE')
  })
})

it('a for-loop without done is incomplete (PS2), not silently broken', () => {
  expect(() => parse('for i in a b\ndo\necho x')).toThrow(ParseIncompleteError)
  expect(() => parse('for i in a b\ndo\necho x\ndone')).not.toThrow()
})

// ---------------------------------------------------------------------------
// Wildcards (ch2.m2) — the rename step must credit ANY new name the learner
// picked. Marko typed `mv a.txt l-a.txt` (lowercase L, a fair misread of the
// digit 1 in a terminal font) and the old exact-name check refused to credit
// a perfectly good rename. The lesson is mv-the-operation, not the name.
// ---------------------------------------------------------------------------
import { evalCheck } from '../src/game/checker'
import { getMission } from '../src/content/registry'
import { CommandEvent } from '../src/engine/shell'

describe('Wildcards rename accepts any new name (regression: Marko l-a.txt)', () => {
  const mission = getMission('ch2.m2')!
  const STEPS = mission.steps!

  async function evt(sess: ShellSession, line: string): Promise<CommandEvent> {
    const out: string[] = []
    const err: string[] = []
    const rc = await sess.runLine(line, { out: (s) => out.push(s), err: (s) => err.push(s) })
    return { line, rc, stdout: out.join(''), stderr: err.join('') }
  }

  async function firstThreeSteps(): Promise<ShellSession> {
    const sess = makeSess(mission.seed as Record<string, unknown>)
    const openers = ['cd docs && ls *.txt', 'mkdir copies', 'cp *.txt copies/']
    for (let i = 0; i < 3; i++) {
      const e = await evt(sess, openers[i])
      expect(evalCheck(STEPS[i].check, { sess, evt: e }), `step ${i + 1} should fire`).toBe(true)
    }
    return sess
  }

  it('a rename to l-a.txt (lowercase L) completes the step', async () => {
    const sess = await firstThreeSteps()
    const e = await evt(sess, 'mv a.txt l-a.txt')
    expect(evalCheck(STEPS[3].check, { sess, evt: e })).toBe(true)
  })

  it('the golden name 1-a.txt (digit one) still completes the step', async () => {
    const sess = await firstThreeSteps()
    const e = await evt(sess, 'mv a.txt 1-a.txt')
    expect(evalCheck(STEPS[3].check, { sess, evt: e })).toBe(true)
  })

  it('a COPY is not a rename: a.txt still present, step must not fire', async () => {
    const sess = await firstThreeSteps()
    const e = await evt(sess, 'cp a.txt zzz.txt')
    expect(evalCheck(STEPS[3].check, { sess, evt: e })).toBe(false)
  })

  it('step 1 accepts cd ~/docs too — cwdIs proves location, regex vouches the wildcard', async () => {
    const sess = makeSess(mission.seed as Record<string, unknown>)
    const e = await evt(sess, 'cd ~/docs && ls *.txt')
    expect(evalCheck(STEPS[0].check, { sess, evt: e })).toBe(true)
  })
})

describe('id resolves group GIDs from /etc/group', () => {
  it('shows 27(sudo) — the real Ubuntu GID and the same number cat /etc/group prints', async () => {
    const sess = makeSess()
    const out = await run(sess, 'id')
    expect(out).toBe('uid=1000(tako) gid=1000(tako) groups=1000(tako),27(sudo)\n')
    // agreement with the sandbox's own /etc/group is the invariant
    const etc = await run(sess, 'grep sudo /etc/group | cut -d: -f3')
    expect(out).toContain(`,${etc.trim()}(sudo)`)
  })

  it('groups still prints bare names', async () => {
    const sess = makeSess()
    expect(await run(sess, 'groups')).toBe('tako sudo\n')
  })
})

// ---------------------------------------------------------------------------
// Networking & Security course — engine behavior of the simulated netsec set
// ---------------------------------------------------------------------------

describe('networking & security commands', () => {
  it('ip a reveals interfaces; ip route names the gateway', async () => {
    const sess = makeSess()
    expect(await run(sess, 'ip a')).toMatch(/inet 10\.0\.0\.15\/24/)
    expect(await run(sess, 'ip a show lo')).toMatch(/127\.0\.0\.1\/8/)
    expect(await run(sess, 'ip route')).toMatch(/default via 10\.0\.0\.1/)
    expect(await run(sess, 'ip r')).toMatch(/default via 10\.0\.0\.1/)
  })

  it('nslookup resolves the DNS zone and flags /etc/hosts hits', async () => {
    const sess = makeSess()
    expect(await run(sess, 'nslookup takoshell.io')).toMatch(/Address: 10\.0\.0\.9/)
    expect(await run(sess, 'nslookup homelab')).toMatch(/10\.0\.0\.7.*\/etc\/hosts/s)
    const errs: string[] = []
    const rc = await sess.runLine('nslookup banana.fruit', { err: (s) => errs.push(s) })
    expect(rc).toBe(1)
    expect(errs.join('')).toMatch(/NXDOMAIN/)
  })

  it('ping resolves names through /etc/hosts and IP literals answer', async () => {
    const sess = makeSess()
    sess.fs.createFileDeep('/etc/hosts', '10.0.0.21 dock\n', 'root')
    expect(await run(sess, 'ping dock')).toMatch(/PING dock \(10\.0\.0\.21\)/)
    expect(await run(sess, 'ping 10.0.0.55')).toMatch(/0% packet loss/)
  })

  it('echo | sudo tee -a appends to root files; without sudo it fails honestly', async () => {
    const sess = makeSess()
    await run(sess, 'echo "10.0.0.21 dock" | sudo tee -a /etc/hosts')
    expect(sess.fs.get('/etc/hosts', 'root').content).toMatch(/10\.0\.0\.21\s+dock/)
    // the engine refuses a plain redirect into a root file (why the sudo tee
    // idiom exists) — bash would print "Permission denied" and move on
    await expect(sess.runLine('echo "nope" > /etc/hosts', { out: () => {}, err: () => {} })).rejects.toThrow(/Permission denied/)
  })

  it('ssh one-shot runs on the far machine; plain ssh shows the banner', async () => {
    const sess = makeSess()
    // first connection: the real host-key handshake (authenticity notice), then the answer
    expect(await run(sess, 'ssh tako@homelab hostname')).toMatch(/authenticity of host.*\n.*homelab\n/s)
    expect(sess.fs.get('/home/tako/.ssh/known_hosts', 'tako').content).toMatch(/homelab ssh-ed25519 SHA256:/)
    // now that the key is known, the answer comes back clean
    expect(await run(sess, 'ssh tako@homelab hostname')).toBe('homelab\n')
    expect(await run(sess, 'ssh tako@homelab')).toMatch(/Welcome to TakoShell OS/)
    expect(await run(sess, 'ssh tako@homelab uname -a')).toMatch(/Linux homelab/)
    const errs: string[] = []
    await sess.runLine('ssh tako@nowhere.island hostname', { err: (s) => errs.push(s) })
    expect(errs.join('')).toMatch(/Could not resolve hostname/)
  })

  it('a changed host key is refused until the stale key is forgotten', async () => {
    const sess = makeSess()
    await run(sess, 'ssh tako@homelab hostname') // learn the current key
    // the server was rebuilt: stale key in known_hosts
    sess.fs.createFile('/home/tako/.ssh/known_hosts', 'homelab ssh-ed25519 SHA256:OLDREBUILTKEY\n', { user: 'tako' })
    const errs: string[] = []
    const rc = await sess.runLine('ssh tako@homelab hostname', { out: () => {}, err: (s) => errs.push(s) })
    expect(rc).toBe(255)
    expect(errs.join('')).toMatch(/REMOTE HOST IDENTIFICATION HAS CHANGED/)
    await run(sess, 'ssh-keygen -R homelab')
    expect(await run(sess, 'ssh tako@homelab hostname')).toMatch(/homelab/)
  })

  it('ssh -L digs a tunnel that curl localhost can walk through', async () => {
    const sess = makeSess()
    await run(sess, 'ssh -L 8080:localhost:80 tako@homelab')
    expect(await run(sess, 'curl localhost:8080')).toMatch(/The Homelab Dock/)
  })

  it('ssh config aliases expand like a tiny address book', async () => {
    const sess = makeSess()
    sess.fs.mkdir('/home/tako/.ssh', { user: 'tako' })
    sess.fs.createFile('/home/tako/.ssh/config', 'Host lab\n  HostName 10.0.0.7\n  User tako\n', { user: 'tako' })
    expect(await run(sess, 'ssh lab hostname')).toMatch(/authenticity of host.*\n.*homelab\n/s)
  })

  it('ssh localhost refuses until openssh-server is installed', async () => {
    const sess = makeSess()
    const errs: string[] = []
    await sess.runLine('ssh tako@localhost hostname', { err: (s) => errs.push(s) })
    expect(errs.join('')).toMatch(/Connection refused/)
    await run(sess, 'sudo apt install openssh-server')
    expect(await run(sess, 'ssh tako@localhost hostname')).toBe('takoshell\n')
  })

  it('the key ceremony: keygen writes the pair, copy-id flips the auth, banner notices', async () => {
    const sess = makeSess()
    await run(sess, 'ssh-keygen -t ed25519')
    const pub = sess.fs.get('/home/tako/.ssh/id_ed25519.pub', 'tako')
    expect(pub.content).toMatch(/^ssh-ed25519 .+ tako@takoshell/)
    expect(sess.fs.get('/home/tako/.ssh/id_ed25519', 'tako').mode & 0o777).toBe(0o600)
    await run(sess, 'ssh-copy-id tako@homelab')
    expect(await run(sess, 'ssh tako@homelab')).toMatch(/authenticated with YOUR key/)
  })

  it('ssh-copy-id without a key errors instead of pretending', async () => {
    const sess = makeSess()
    const errs: string[] = []
    await sess.runLine('ssh-copy-id tako@homelab', { err: (s) => errs.push(s) })
    expect(errs.join('')).toMatch(/no identities found/)
  })

  it('scp ships files to the far machine and they are readable over ssh only', async () => {
    const sess = makeSess({ 'manifest.txt': 'rope, bucket\n' })
    expect(await run(sess, 'scp manifest.txt tako@homelab:~/')).toMatch(/100%/)
    expect(await run(sess, 'ssh tako@homelab cat manifest.txt')).toMatch(/rope, bucket/)
    expect(await run(sess, 'ssh tako@homelab ls')).toMatch(/manifest\.txt/)
    // pulling a file that was never shipped fails honestly
    const errs: string[] = []
    await sess.runLine('scp tako@homelab:~/ghost.txt ./g.txt', { err: (s) => errs.push(s) })
    expect(errs.join('')).toMatch(/No such file/)
  })

  it('ss lists listening ports; :22 appears only after openssh-server', async () => {
    const sess = makeSess()
    expect(await run(sess, 'ss -tln')).toMatch(/:80/)
    expect(await run(sess, 'ss -tln')).not.toMatch(/:22/)
    await run(sess, 'sudo apt install openssh-server')
    expect(await run(sess, 'ss -tln')).toMatch(/:22/)
  })

  it('ufw needs sudo, tracks state, and renders rules', async () => {
    const sess = makeSess()
    const errs: string[] = []
    await sess.runLine('ufw status', { err: (s) => errs.push(s) })
    expect(errs.join('')).toMatch(/You need to be root/)
    expect(await run(sess, 'sudo ufw status')).toMatch(/Status: inactive/)
    expect(await run(sess, 'sudo ufw enable')).toMatch(/Firewall is active/)
    await run(sess, 'sudo ufw allow 22/tcp')
    await run(sess, 'sudo ufw deny from 203.0.113.66')
    const status = await run(sess, 'sudo ufw status')
    expect(status).toMatch(/22\/tcp\s+ALLOW\s+IN/)
    expect(status).toMatch(/Anywhere\s+DENY\s+IN\s+203\.0\.113\.66/)
    expect(sess.fwRules).toEqual(['allow 22/tcp', 'deny from 203.0.113.66'])
  })

  it('ufw allow OpenSSH is the friendly spelling of allow 22/tcp', async () => {
    const sess = makeSess()
    await run(sess, 'sudo ufw allow OpenSSH')
    expect(sess.fwRules).toEqual(['allow 22/tcp'])
  })

  it('hostnamectl renames the machine: env, /etc/hostname and the prompt agree', async () => {
    const sess = makeSess()
    expect(await run(sess, 'hostnamectl')).toMatch(/Static hostname: takoshell/)
    await run(sess, 'sudo hostnamectl set-hostname homelab')
    expect(sess.env.HOSTNAME).toBe('homelab')
    expect(sess.fs.get('/etc/hostname', 'root').content).toMatch(/homelab/)
    expect(await run(sess, 'hostname')).toBe('homelab\n')
    const errs: string[] = []
    await sess.runLine('hostnamectl set-hostname nope', { err: (s) => errs.push(s) })
    expect(errs.join('')).toMatch(/permission denied/)
  })

  it('the new commands appear in help and man', async () => {
    const sess = makeSess()
    expect(await run(sess, 'help')).toMatch(/Network & security/)
    expect(await run(sess, 'man ufw')).toMatch(/SYNOPSIS/)
    expect(await run(sess, 'man ssh-keygen')).toMatch(/never share/)
    expect(await run(sess, 'man tee')).toMatch(/sudo/)
  })
})

describe("df -h tells the story's truth (regression: the Disk Saver)", () => {
  // seed exactly the way the mission screen and the robot do
  function missionSess(id: string): ShellSession {
    const sess = new ShellSession(baseFs())
    applyMissionSeeds(sess, getMission(id)!)
    return sess
  }

  it('default island disk: single units — no doubled GM/MM garble, columns aligned', async () => {
    const out = await run(makeSess(), 'df -h')
    expect(out).not.toMatch(/GM|MM/) // h() already carries the unit; the table must not add another
    expect(out).toMatch(/^\/dev\/vda1\s+8192\.0G\s+6\.0G\s+\S+\s+0%  \/$/m)
    expect(out).toMatch(/^tmpfs\s+512M\s+12M\s+500M\s+2%  \/tmp$/m)
  })

  it('the Disk Saver: df shows the island nearly full BEFORE the cleanup', async () => {
    const out = await run(missionSess('ch8.m4'), 'df -h')
    expect(out).toMatch(/^\/dev\/vda1\s+1\.0G\s+960M\s+64M\s+94%  \/$/m)
  })

  it('the hog is really hundreds of megabytes (ls -lh, du -h agree with the story)', async () => {
    const sess = missionSess('ch8.m4')
    expect(await run(sess, 'ls -lh /var/log/disk_hog.log')).toMatch(/448M/)
    expect(await run(sess, 'du -h /var/log/disk_hog.log')).toMatch(/448\.0M/)
  })

  it('after the cleanup the fire is out: Use% drops on the next df', async () => {
    const sess = missionSess('ch8.m4')
    await run(sess, 'sudo rm /var/log/disk_hog.log')
    const out = await run(sess, 'df -h')
    expect(out).toMatch(/^\/dev\/vda1\s+1\.0G\s+512M\s+512M\s+50%  \/$/m)
  })

  it('Watching the Vitals: df matches its "You should see" 22%', async () => {
    const out = await run(missionSess('ch15.m4'), 'df -h')
    expect(out).toMatch(/^\/dev\/vda1\s+20\.0G\s+4\.4G\s+15\.6G\s+22%  \/$/m)
  })
})

describe('the boot banner box draws straight (regression: corners drifted)', () => {
  function bootOutput(): string {
    const out: string[] = []
    new InteractiveShell(new ShellSession(baseFs())).attach((s) => out.push(s))
    return out.join('')
  }

  it('all three border lines are the same visible width — corners meet their │', () => {
    const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '')
    const box = strip(bootOutput())
      .split('\r\n')
      .filter((l) => /[┌└│]/.test(l))
    expect(box).toHaveLength(3)
    // the title line once carried 3-space padding against 45-dash borders and
    // its │ floated two columns past the ┐/┘
    expect(new Set(box.map((l) => l.length)).size).toBe(1)
    expect(box[0].endsWith('┐')).toBe(true)
    expect(box[1].endsWith('│')).toBe(true)
    expect(box[2].endsWith('┘')).toBe(true)
  })
})

describe('atIdlePrompt — the bare-Enter signal the mission UI borrows', () => {
  function shell(): InteractiveShell {
    const sh = new InteractiveShell(new ShellSession(baseFs()))
    sh.attach(() => {})
    return sh
  }

  it('is true on a fresh prompt and after submitting an empty line', () => {
    const sh = shell()
    expect(sh.atIdlePrompt).toBe(true)
    sh.feed('\r') // bare Enter: re-prompts, stays idle
    expect(sh.atIdlePrompt).toBe(true)
  })

  it('is false while something is typed, pending, or executing', () => {
    const sh = shell()
    sh.feed('who') // mid-word
    expect(sh.atIdlePrompt).toBe(false)
    sh.feed("'unclosed") // would leave a pending continuation on Enter
    sh.feed('\r')
    expect(sh.atIdlePrompt).toBe(false)
    sh.feed('\x03') // Ctrl+C cancels the line — idle again
    expect(sh.atIdlePrompt).toBe(true)
    sh.feed('sleep 0.3\r') // while a command runs, not idle
    expect(sh.atIdlePrompt).toBe(false)
  })
})
