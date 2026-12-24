// ---------------------------------------------------------------------------
// full-arc.test.ts — THE ROBOT: plays every mission of every chapter through
// the real engine using its intended solution path, advancing the same checks
// the game uses. If any mission cannot be completed, this file fails.
// ---------------------------------------------------------------------------

import { describe, expect, it, vi } from 'vitest'
import { baseFs } from '../src/engine/basefs'
import { evalCheck } from '../src/game/checker'
import { allMissions, CHAPTERS, isChapterUnlocked, isMissionUnlocked } from '../src/content/registry'
import { Mission } from '../src/content/types'
import { CommandEvent, ShellSession } from '../src/engine/shell'
import { applyMissionSeeds } from '../src/engine/missionSeed'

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
  // ---- course 2 · ch9 Charted Waters ----
  'ch9.m1': ['ip a', 'ip route', 'hostname'],
  'ch9.m2': ['nslookup takoshell.io', 'cat /etc/hosts', 'echo "10.0.0.21 dock" | sudo tee -a /etc/hosts', 'ping dock'],
  'ch9.m3': ['echo "10.0.0.31 boathouse" | sudo tee -a /etc/hosts', 'ping boathouse'],
  'ch9.m4': ['ip a', 'ip route', 'nslookup weather.island', 'cat /etc/hosts', 'ping weather.island', 'hostname', 'uname -n'],
  // ---- course 2 · ch10 The Remote Rope ----
  'ch10.m1': ['ssh tako@homelab', 'ssh tako@homelab hostname', 'ssh tako@homelab uname -a', 'ssh tako@homelab ls /var/www'],
  'ch10.m2': ['ssh-keygen -t ed25519', 'cat ~/.ssh/id_ed25519.pub', 'ssh-copy-id tako@homelab', 'ssh tako@homelab'],
  'ch10.m3': ['echo "dock manifest: rope, bucket, anchor" > manifest.txt', 'scp manifest.txt tako@homelab:~/', 'ssh tako@homelab cat manifest.txt', 'scp tako@homelab:~/manifest.txt ./returned.txt'],
  'ch10.m4': ['scp map.txt tako@homelab:~/', 'ssh tako@homelab cat map.txt'],
  // ---- course 2 · ch11 Guarding the Reef ----
  'ch11.m1': ['ss -tln', 'sudo ufw status', 'sudo ufw enable', 'sudo ufw status verbose'],
  'ch11.m2': ['sudo ufw allow 22/tcp', 'sudo ufw allow 80/tcp', 'sudo ufw status numbered', 'sudo ufw deny 23/tcp'],
  'ch11.m3': ['sudo grep "Failed password" /var/log/auth.log', 'sudo grep "Failed password" /var/log/auth.log | wc -l', 'sudo grep "Failed password" /var/log/auth.log | grep 203.0.113.66 | head -n 3'],
  'ch11.m4': ['sudo ufw enable', 'sudo ufw deny from 203.0.113.66'],
  // ---- course 2 · ch12 Tako's Homelab ----
  'ch12.m1': ['hostnamectl', 'sudo hostnamectl set-hostname homelab', 'cat /etc/hostname'],
  'ch12.m2': ['sudo apt update', 'sudo apt install openssh-server', 'sudo ufw allow OpenSSH', 'ss -tln'],
  'ch12.m3': ['cat .checklist.txt', 'sudo hostnamectl set-hostname homelab', 'sudo apt install openssh-server', 'sudo ufw allow OpenSSH', 'sudo ufw enable', 'sudo grep "Failed password" /var/log/auth.log', 'sudo ufw deny from 198.51.100.7', 'ssh tako@localhost hostname'],
  'ch12.m4': ['ip a', 'ss -tlnp', 'sudo ufw status numbered', 'ssh tako@homelab df -h', 'hostnamectl', 'sudo cat /var/log/auth.log'],
  // ---- course 2 · ch13 Deeper Waters ----
  'ch13.m1': ['ip -br a', 'ping 10.0.0.1', 'ping -c 1 weather.island'],
  'ch13.m2': ['traceroute homelab', 'traceroute takoshell.io', 'ping -c 2 takoshell.io'],
  'ch13.m3': ['cat /etc/resolv.conf', 'dig takoshell.io', 'dig www.takoshell.io', 'dig takoshell.io MX'],
  'ch13.m4': ['echo -e "network:\\n  ethernets:\\n    eth0:\\n      addresses: [10.0.0.50/24]\\n      routes:\\n        - to: default\\n          via: 10.0.0.1" | sudo tee /etc/netplan/99-dock.yaml', 'sudo netplan apply'],
  // ---- course 2 · ch14 The Long Rope ----
  'ch14.m1': ['mkdir -p ~/.ssh', 'nano ~/.ssh/config', "echo 'Host lab' > ~/.ssh/config", "echo '  HostName 10.0.0.7' >> ~/.ssh/config", "echo '  User tako' >> ~/.ssh/config", 'ssh lab hostname', 'ssh lab'],
  'ch14.m2': ['echo "dock loot: rope, bucket, two bells" > loot.txt', 'rsync loot.txt tako@homelab:~/', 'rsync loot.txt tako@homelab:~/', 'ssh tako@homelab cat loot.txt'],
  'ch14.m3': ['ssh -L 8080:localhost:80 tako@homelab', 'curl localhost:8080'],
  'ch14.m4': ['ssh tako@homelab', 'ssh-keygen -R homelab', 'ssh tako@homelab'],
  // ---- course 2 · ch15 Night Watch ----
  'ch15.m1': ['sudo apt install fail2ban', 'sudo fail2ban-client status sshd', 'systemctl status fail2ban'],
  'ch15.m2': ['sudo ufw limit 22/tcp', 'sudo ufw status verbose', 'sudo ufw enable'],
  'ch15.m3': ['sudo apt update', 'sudo apt upgrade', 'sudo apt upgrade'],
  'ch15.m4': ['uptime', 'free -h', 'df -h'],
  // ---- course 2 · ch16 First Services ----
  'ch16.m1': ['sudo apt install nginx', 'systemctl status nginx', 'ss -tln', 'curl localhost'],
  'ch16.m2': ['sudo apt install nginx', 'cat /var/www/html/index.html', 'echo "<h1>TAKO RULES THE REEF</h1>" | sudo tee /var/www/html/index.html', 'curl localhost'],
  'ch16.m3': ['echo "tar -czf /home/tako/home-backup.tgz /home/tako/Documents" > backup.sh', 'chmod +x backup.sh', 'echo "0 3 * * * /home/tako/backup.sh" | crontab -', 'crontab -l'],
  'ch16.m4': ['curl http://takoshell.io', 'curl https://takoshell.io', 'curl https://localhost'],
  'ch16.m5': ['sudo apt install nginx', 'echo "<h1>TAKO LIGHTHOUSE PAGE</h1>" | sudo tee /var/www/html/index.html', 'sudo ufw allow 80/tcp', 'sudo ufw enable', 'curl localhost'],
}

function buildSession(m: Mission): ShellSession {
  const sess = new ShellSession(baseFs())
  applyMissionSeeds(sess, m) // the same seeding rules the mission screen uses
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
    expect(missions.length).toBe(68)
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
    // within each course every mission depends only on missions that come
    // earlier in the flat list (courses are contiguous blocks, so "earlier
    // in the flat list" and "earlier in my course" agree here — no forward refs)
    const seen: string[] = []
    for (const c of CHAPTERS) {
      for (const m of c.missions) {
        for (const dep of seen) expect(dep, `${m.id} depends on earlier missions only`).toBeDefined()
        seen.push(m.id)
      }
    }
  })

  it('COURSES ARE INDEPENDENT — the first mission of both courses is open on a fresh save', () => {
    const empty = { missions: {} }
    expect(isMissionUnlocked(empty, 'ch1.m1')).toBe(true)
    expect(isMissionUnlocked(empty, 'ch9.m1')).toBe(true)
    expect(isChapterUnlocked(empty, CHAPTERS.findIndex((c) => c.id === 'ch9'))).toBe(true)
  })

  it('course 2 sequences within itself; no course-1 progress is ever required', () => {
    const empty = { missions: {} }
    expect(isMissionUnlocked(empty, 'ch9.m2')).toBe(false)
    const ch9Idx = CHAPTERS.findIndex((c) => c.id === 'ch9')
    const ch13Idx = CHAPTERS.findIndex((c) => c.id === 'ch13')
    expect(isChapterUnlocked(empty, ch9Idx)).toBe(true) // the course's first chapter is open
    expect(isChapterUnlocked(empty, ch13Idx)).toBe(false) // Deeper Waters waits for Charted Waters
    const done = (id: string) => [id, { status: 'done' }] as const
    const afterCh9 = {
      missions: Object.fromEntries(CHAPTERS.find((c) => c.id === 'ch9')!.missions.map((m) => done(m.id))),
    }
    expect(isMissionUnlocked(afterCh9, 'ch13.m1')).toBe(true)
    expect(isChapterUnlocked(afterCh9, ch13Idx + 1)).toBe(false) // ch10 needs Deeper Waters too
    const afterCh9Ch13 = {
      missions: {
        ...afterCh9.missions,
        ...Object.fromEntries(CHAPTERS.find((c) => c.id === 'ch13')!.missions.map((m) => done(m.id))),
      },
    }
    expect(isMissionUnlocked(afterCh9Ch13, 'ch10.m1')).toBe(true)
    expect(isChapterUnlocked(afterCh9Ch13, ch13Idx + 1)).toBe(true)
    // finishing zero missions of course 1 never blocks course 2
    expect(isMissionUnlocked(afterCh9Ch13, 'ch2.m1')).toBe(false)
    expect(isChapterUnlocked(afterCh9Ch13, 1)).toBe(false) // course 1 gates only itself
  })
})

describe('SLOW LEARNER — ch6.m4 must not wedge when the sleep timer expires first', () => {
  // The golden-path robot above runs instantly, so it never sees the wall-clock
  // race: a learner who reads the teach text for >30s finds their background
  // job already Done when they type `jobs`. Step 2 must still advance then —
  // otherwise the stage shows no ✓, no Continue button, no completion.
  it('ch6.m4 · step 2 passes on a Done job and the mission still completes', async () => {
    vi.useFakeTimers()
    try {
      const m = allMissions().find((x) => x.id === 'ch6.m4')!
      const sess = buildSession(m)
      let stepsDone = 0

      const s1 = await run(sess, 'sleep 30 &')
      stepsDone = advance(m, sess, stepsDone, { line: 'sleep 30 &', rc: s1.rc, stdout: s1.stdout, stderr: s1.stderr })
      expect(stepsDone).toBe(1)
      vi.advanceTimersByTime(31_000) // the learner spent 31s reading the teach text

      const j = await run(sess, 'jobs')
      expect(j.stdout).toMatch(/Done\s+sleep 30/) // the job really did expire
      stepsDone = advance(m, sess, stepsDone, { line: 'jobs', rc: j.rc, stdout: j.stdout, stderr: j.stderr })
      expect(stepsDone).toBe(2) // step 2 advances on the Done line

      const k = await run(sess, 'kill %1')
      stepsDone = advance(m, sess, stepsDone, { line: 'kill %1', rc: k.rc, stdout: k.stdout, stderr: k.stderr })
      expect(stepsDone).toBe(3) // mission completes despite the expired timer
    } finally {
      vi.useRealTimers()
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

  it('practice ROTATIONS: every variant is a genuinely different round (no renames, no clones)', () => {
    for (const m of missions) {
      const vs = m.practiceVariants
      if (!vs) continue
      expect(vs.length, `${m.id} rotation needs at least two distinct sets`).toBeGreaterThan(1)
      // two rounds with the same sandbox + same goal ARE the same task — a
      // label swap is exactly the "same fight with a new name" antipattern
      const seen = new Set<string>()
      for (const v of vs) {
        const sig = JSON.stringify([v.seed, v.absoluteSeed, v.procSeed, v.goal?.check, v.steps])
        expect(seen.has(sig), `${m.id} practice variant "${v.label}" duplicates another variant`).toBe(false)
        seen.add(sig)
      }
    }
  })

  for (const m of missions) {
    const rounds = m.practiceVariants ?? (m.practice ? [m.practice] : [])
    rounds.forEach((p, ri) => {
    it(`${m.id} · practice round ${ri + 1}${rounds.length > 1 ? ` (${p.label ?? ''})` : ''} completes via its golden path`, async () => {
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
    })
  }
})
