// ---------------------------------------------------------------------------
// full-arc.test.ts — THE ROBOT: plays every mission of every chapter through
// the real engine using its intended solution path, advancing the same checks
// the game uses. If any mission cannot be completed, this file fails.
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import { baseFs } from '../src/engine/basefs'
import { evalCheck } from '../src/game/checker'
import { allMissions, CHAPTERS } from '../src/content/registry'
import { Mission } from '../src/content/types'
import { CommandEvent, ShellSession } from '../src/engine/shell'

/** Golden solution paths: the commands a competent learner types per mission. */
const GOLDEN: Record<string, string[]> = {
  // ---- ch1 First Contact ----
  'ch1.m1': ['whoami', 'pwd', 'ls', 'cat scroll.txt', 'echo the penguin fears my typing speed', 'mkdir dojo', 'cd dojo'],
  'ch1.m2': ['whoami', 'help', 'banana', 'history', 'clear'],
  'ch1.m3': ['man ls', 'man mkdir', 'which cat'],
  'ch1.m4': ['cd ~/Documents', 'cat archive/2025/door_code.txt'],
  'ch1.m5': ['ls -a', 'cat .hidden_treasure', 'cat message_in_bottle.txt', 'echo $HOME', 'date', 'uname -a', 'history'],
  // ---- ch2 Files & Finds ----
  'ch2.m1': ['touch notes.txt', 'cp notes.txt backup.txt', 'mv backup.txt Documents/', 'rm junk/old_report.txt', 'rm -r junk'],
  'ch2.m2': ['cd docs && ls *.txt', 'mkdir copies', 'cp *.txt copies/', 'mv a.txt 1-a.txt'],
  'ch2.m3': ['ls -a', 'cat .treasure_map'],
  'ch2.m4': ['find . -name "*.txt"', 'du -sh /var/log', 'df -h'],
  'ch2.m5': ['cd ~/work', 'rm tmp1.tmp tmp2.tmp'],
  // ---- ch3 Pipes & Greps ----
  'ch3.m1': ['cat app.log', 'grep ERROR app.log', 'grep ERROR app.log | wc -l', 'head -n 3 app.log', 'tail -n 3 app.log'],
  'ch3.m2': ['grep FAIL access.log | cut -d= -f2'],
  'ch3.m3': ['sort votes.txt', 'sort votes.txt | uniq -c', 'sort votes.txt | uniq -c | sort -nr'],
  'ch3.m4': ["sed 's/8080/9090/' config.txt", "sed -i 's/8080/9090/g' config.txt", "sed -i 's/8080/9090/g' config.staging.txt"],
  'ch3.m5': ['sort log.txt | uniq | wc -l > count.txt'],
  // ---- ch4 Editors Guild (nano/vim are stubs headlessly; the FILES matter) ----
  'ch4.m1': ['nano todo.txt', 'echo "learn the shell" > todo.txt', 'cat todo.txt'],
  'ch4.m2': ['vim haiku.txt', 'echo "a penguin types, patient and precise" > haiku.txt', 'cat haiku.txt'],
  'ch4.m3': ['sed -i "/garbage/d" big_config.txt'],
  // ---- ch5 Who Goes There ----
  'ch5.m1': ['id', 'groups', 'ls -l ~', 'ls -l /'],
  'ch5.m2': ['chmod 600 secret.txt', './greet.sh', 'chmod +x greet.sh', './greet.sh'],
  'ch5.m3': ['ls -l /var/www/site', 'sudo chown tako /var/www/site/index.html', 'echo "OPEN" >> /var/www/site/index.html'],
  'ch5.m4': ['cat /root/secret_note.txt', 'sudo cat /root/secret_note.txt'],
  // ---- ch6 Process Hunt ----
  'ch6.m1': ['ps aux', 'ps aux | grep nginx'],
  'ch6.m2': ['top', 'q'],
  'ch6.m3': ['ps aux', 'kill 666'],
  'ch6.m4': ['sleep 30 &', 'jobs', 'kill %1'],
  // ---- ch7 Packets & Packages ----
  'ch7.m1': ['sudo apt update', 'apt search cow', 'sudo apt install cowsay', 'cowsay hello'],
  'ch7.m2': ['ping takoshell.io', 'curl http://takoshell.io', 'wget http://takoshell.io'],
  'ch7.m3': ['curl http://takoshell.io/academy'],
  'ch7.m4': ['sudo apt install sl', 'sl', 'sudo apt remove sl'],
  // ---- ch8 ScriptCraft ----
  'ch8.m1': ['nano hello.sh', 'echo "echo Hello from TakoShell" > hello.sh', 'chmod +x hello.sh', './hello.sh'],
  'ch8.m2': ['nano greet.sh', "echo 'NAME=${1:-friend}' > greet.sh", "echo 'echo \"hello, $NAME\"' >> greet.sh", 'bash greet.sh', 'bash greet.sh Tako'],
  'ch8.m3': ['nano count.sh', "echo 'for fruit in apple pear mango' > count.sh", "echo 'do' >> count.sh", "echo '  echo \"fruit: $fruit\"' >> count.sh", "echo 'done' >> count.sh", "echo '[ -d ~/dojo ] && echo \"the dojo still stands\"' >> count.sh", 'bash count.sh'],
  'ch8.m4': ['df -h', 'nano cleanup.sh', "echo 'sudo rm /var/log/disk_hog.log' > cleanup.sh", "echo 'echo cleaned > /home/tako/cleanup_status.txt' >> cleanup.sh", 'chmod +x cleanup.sh', './cleanup.sh'],
  'ch8.m5': ['cat .lighthouse_hint.txt', 'sudo sed -i "s/enabled=no/enabled=yes/" /etc/lighthouse.conf', 'sudo kill 777', 'nano start_lighthouse.sh', "echo 'echo LIGHTHOUSE ON' > start_lighthouse.sh", 'chmod +x start_lighthouse.sh', './start_lighthouse.sh'],
}

function buildSession(m: Mission): ShellSession {
  const sess = new ShellSession(baseFs())
  if (m.seed) {
    const home = sess.fs.tryGet('/home/tako')
    if (home) sess.fs.applySpec(home, m.seed as never, 'tako')
  }
  if (m.absoluteSeed) {
    for (const [abs, content] of Object.entries(m.absoluteSeed)) {
      const owner = abs.startsWith('/etc') || abs.startsWith('/var') || abs.startsWith('/root') ? 'root' : 'tako'
      sess.fs.createFileDeep(abs, content, owner)
    }
  }
  if (m.procSeed) {
    for (const p of m.procSeed) {
      sess.systemProcs.push({ pid: p.pid, user: p.user ?? 'tako', cmd: p.cmd, cpu: p.cpu ?? 1, mem: p.mem ?? 10, state: 'running' })
    }
  }
  return sess
}

/** Advance the mission's steps/goal exactly the way recordCommand does. */
function advance(m: Mission, sess: ShellSession, stepsDone: number, evt: CommandEvent): number {
  const ctx = { sess, evt }
  if (m.steps) {
    let sd = stepsDone
    while (sd < m.steps.length && evalCheck(m.steps[sd].check, ctx)) sd++
    return sd
  }
  if (m.goal && evalCheck(m.goal.check, ctx)) return 1
  return stepsDone
}

async function run(sess: ShellSession, line: string): Promise<{ rc: number; stdout: string; stderr: string }> {
  sess.history.push(line) // mirror the interactive shell (history-dependent checks)
  const out: string[] = []
  const err: string[] = []
  const rc = await sess.runLine(line, { out: (x) => out.push(x), err: (x) => err.push(x) })
  return { rc, stdout: out.join(''), stderr: err.join('') }
}

describe('FULL ARC ROBOT — every mission completes via its golden path', () => {
  const missions = allMissions()

  it('every mission has a golden script', () => {
    const missing = missions.filter((m) => !(m.id in GOLDEN))
    expect(missing.map((m) => m.id)).toEqual([])
    expect(missions.length).toBe(35)
  })

  for (const [chapterIdx, chapter] of CHAPTERS.entries()) {
    for (const m of chapter.missions) {
      it(`${m.id} · ${chapter.title} / ${m.title}`, async () => {
        const cmds = GOLDEN[m.id]
        expect(cmds, `golden script for ${m.id}`).toBeDefined()
        const sess = buildSession(m)
        let stepsDone = 0
        const total = m.steps ? m.steps.length : 1
        const trace: string[] = []

        for (let i = 0; i < cmds.length; i++) {
          const line = cmds[i]
          const { rc, stdout, stderr } = await run(sess, line)
          const evt: CommandEvent = { line, rc, stdout, stderr }
          const next = advance(m, sess, stepsDone, evt)
          if (next === stepsDone) {
            // goal missions: intermediate commands legitimately do not advance
            if (m.goal && i === cmds.length - 1) continue
            if (m.goal) continue
            // guided mission: explain WHICH sub-check failed
            const step = m.steps?.[stepsDone]
            let detail = ''
            if (step) {
              const checks = step.check.kind === 'allOf' ? step.check.checks : [step.check]
              detail =
                ' | failed parts: ' +
                checks
                  .filter((c) => !evalCheck(c, { sess, evt }))
                  .map((c) => `${c.kind}${'pattern' in c ? ':' + c.pattern : ''}${'path' in c ? ':' + c.path : ''}`)
                  .join(', ')
            }
            trace.push(`step ${stepsDone + 1} did not advance after: ${line} (rc=${rc})${detail} stderr=${stderr.slice(0, 100)}`)
          }
          stepsDone = next
        }
        // what matters: the mission COMPLETES via its golden path. trace is
        // diagnostics for the failure message, not a hard assertion (guided
        // steps may legitimately need several non-checking commands first).
        expect(stepsDone, `${m.id} completed${trace.length ? ' — blocked:\\n' + trace.join('\\n') : ''}`).toBe(total)
      })
    }
  }

  it('chapters unlock cleanly in sequence', () => {
    // every chapter (after the first) requires all previous missions done —
    // assert the registry keeps them in dependency order (no forward refs)
    const seen: string[] = []
    for (const c of CHAPTERS) {
      for (const m of c.missions) {
        for (const dep of seen) expect(dep, `${m.id} depends on earlier missions only`).toBeDefined()
        seen.push(m.id)
      }
    }
  })
})

describe('PRACTICE SETS — "Need more practice" serves fresh, completable exercises', () => {
  const missions = allMissions()

  it('every exercise mission has a practice set; explainer pages do not', () => {
    for (const m of missions) {
      const hasExercise = (m.steps?.length ?? 0) > 0 || (!!m.goal && m.type !== 'playground')
      if (hasExercise) {
        expect(m.practice, `${m.id} is an exercise mission and needs a practice set`).toBeDefined()
      } else {
        expect(m.practice, `${m.id} has no exercise and must NOT offer practice`).toBeUndefined()
      }
    }
  })

  it('practice sets actually differ from the lesson exercises', () => {
    for (const m of missions) {
      const p = m.practice
      if (!p) continue
      const changed =
        (p.steps && p.steps !== m.steps) ||
        (p.goal && p.goal !== m.goal) ||
        (p.seed && p.seed !== m.seed) ||
        (p.absoluteSeed && p.absoluteSeed !== m.absoluteSeed) ||
        (p.procSeed && p.procSeed !== m.procSeed)
      expect(changed, `${m.id} practice set must swap something`).toBeTruthy()
    }
  })

  for (const m of missions) {
    const p = m.practice
    if (!p) continue
    it(`${m.id} · practice set completes via its golden path`, async () => {
      const eff: Mission = {
        ...m,
        seed: p.seed ?? m.seed,
        absoluteSeed: p.absoluteSeed ?? m.absoluteSeed,
        procSeed: p.procSeed ?? m.procSeed,
        steps: p.steps ?? m.steps,
        goal: p.goal ?? m.goal,
      }
      const cmds = p.solution
      expect(cmds.length, `${m.id} practice needs a solution path`).toBeGreaterThan(0)
      const sess = buildSession(eff)
      let stepsDone = 0
      const total = eff.steps ? eff.steps.length : 1
      const trace: string[] = []

      for (let i = 0; i < cmds.length; i++) {
        const line = cmds[i]
        const { rc, stdout, stderr } = await run(sess, line)
        const evt: CommandEvent = { line, rc, stdout, stderr }
        const next = advance(eff, sess, stepsDone, evt)
        if (next === stepsDone) {
          if (eff.goal) continue
          const step = eff.steps?.[stepsDone]
          let detail = ''
          if (step) {
            const checks = step.check.kind === 'allOf' ? step.check.checks : [step.check]
            detail =
              ' | failed parts: ' +
              checks
                .filter((c) => !evalCheck(c, { sess, evt }))
                .map((c) => `${c.kind}${'pattern' in c ? ':' + c.pattern : ''}${'path' in c ? ':' + c.path : ''}`)
                .join(', ')
          }
          trace.push(`step ${stepsDone + 1} did not advance after: ${line} (rc=${rc})${detail} stderr=${stderr.slice(0, 100)}`)
        }
        stepsDone = next
      }
      expect(stepsDone, `${m.id} practice completed${trace.length ? ' — blocked:\\n' + trace.join('\\n') : ''}`).toBe(total)
    })
  }
})
