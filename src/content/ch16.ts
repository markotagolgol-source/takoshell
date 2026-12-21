// ---------------------------------------------------------------------------
// ch16.ts — First Services (5 missions): your first web server, editing what
// it serves, cron backups, and what the padlock (TLS) actually means
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_16: Chapter = {
  id: 'ch16',
  title: 'First Services',
  emoji: '🕸️',
  blurb: 'Serve your own web page, wake it up on a schedule, and learn what the padlock in the browser really is.',
  missions: [
    {
      id: 'ch16.m1',
      chapterId: 'ch16',
      type: 'guided',
      title: 'Your First Web Server',
      emoji: '🖥️',
      xp: 75,
      briefing: [
        'Time to become the machine OTHERS visit. nginx is the world\'s most popular web server: install it, and this box starts answering web requests on port 80.',
        'Then you will do what real operators do after every change: VERIFY with your own eyes.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Install the web server. Type:',
          cmd: 'sudo apt install nginx',
          teach:
            'One apt line and this box becomes a web server. nginx starts immediately on install (real Ubuntu behavior) and drops a placeholder page into /var/www/html — the folder nginx serves.',
          expect: 'Setting up nginx… plus a line about the service starting',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+nginx\\s*$' },
            { kind: 'pkgInstalled', name: 'nginx' },
          ),
        }),
        g({
          id: 's2',
          text: 'Check the butler has it on duty. Type:',
          cmd: 'systemctl status nginx',
          teach:
            'systemctl status nginx is the "is my web server alive?" question. Green "active (running)" = alive. Most web-server incidents end with someone typing exactly this.',
          expect: '● nginx.service … Active: active (running)',
          check: all(
            { kind: 'cmdRan', pattern: '^systemctl\\s+status\\s+(nginx|nginx\\.service)\\s*$' },
            { kind: 'serviceActive', name: 'nginx', active: true },
          ),
        }),
        g({
          id: 's3',
          text: 'See the doors — port 80 should now listen. Type:',
          cmd: 'ss -tln',
          teach:
            'Your chapter reflexes pay off: nginx opens port 80, so the door table gains a row. Install → service → port → verify. That chain is the whole rhythm of running services.',
          expect: 'the table includes 0.0.0.0:80',
          check: all(
            { kind: 'cmdRan', pattern: '^ss( +-[tulnp]+)*\\s*$' },
            { kind: 'outputMatches', pattern: ':80' },
          ),
        }),
        g({
          id: 's4',
          text: 'Now visit your own machine as a visitor would. Type:',
          cmd: 'curl localhost',
          teach:
            'localhost always means "this machine, itself" — curl asks port 80, nginx answers with the placeholder page. This loop (serve → ask yourself → read) is the fastest way to test anything you ever deploy.',
          expect: '<h1>Welcome to nginx on the island!</h1> — the placeholder page',
          note: 'On a real server you would open http://<its-ip>/ in a browser — same page, same test.',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+localhost/?\\s*$' },
            { kind: 'outputMatches', pattern: 'Welcome to nginx' },
          ),
        }),
      ],
    },
    {
      id: 'ch16.m2',
      chapterId: 'ch16',
      type: 'guided',
      title: 'Make It Yours',
      emoji: '✏️',
      xp: 70,
      briefing: [
        'The placeholder page lives in /var/www/html/index.html — a plain file you own the CONTENT of (root owns the folder, hence sudo to write). Change the file, refresh, and the web is yours.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Install the web server (fresh box, fresh nginx). Type:',
          cmd: 'sudo apt install nginx',
          teach:
            'A fresh mission is a fresh box, so nginx goes in again — one command, service starts, placeholder page lands in /var/www/html.',
          expect: 'Setting up nginx…',
          check: all(
            { kind: 'cmdRan', pattern: '^sudo\\s+apt\\s+install\\s+nginx\\s*$' },
            { kind: 'pkgInstalled', name: 'nginx' },
          ),
        }),
        g({
          id: 's2',
          text: 'Look at what nginx serves now. Type:',
          cmd: 'cat /var/www/html/index.html',
          teach:
            'A web page is just a FILE on disk — cat it and there are no secrets. Whatever this file contains is what every visitor gets. /var/www is the traditional home of web content.',
          expect: 'the nginx placeholder: Welcome to nginx on the island!',
          check: all(
            { kind: 'cmdRan', pattern: '^cat( +-\\w+)* +/var/www/html/index\\.html\\s*$' },
            { kind: 'outputMatches', pattern: 'Welcome to nginx' },
          ),
        }),
        g({
          id: 's3',
          text: 'Replace it with a page of your own. Type:',
          cmd: 'echo "<h1>TAKO RULES THE REEF</h1>" | sudo tee /var/www/html/index.html',
          teach:
            'The root-owned file, so the sudo tee idiom again — echo writes, tee (as root) replaces the file (no -a this time: you want a fresh page, not an appended one). nginx serves the NEW content instantly; no restart needed.',
          expect: 'your line echoed back',
          check: all(
            { kind: 'cmdRan', pattern: '^echo\\s+.+\\|\\s*sudo\\s+tee\\s+/var/www/html/index\\.html\\s*$' },
            { kind: 'fileContains', path: '/var/www/html/index.html', pattern: 'TAKO RULES THE REEF' },
          ),
        }),
        g({
          id: 's4',
          text: 'Refresh and see your reign begin. Type:',
          cmd: 'curl localhost',
          teach:
            'Same visitor, new answer: your page, served by your server, on your machine. You just deployed a web page — the loop is edit → serve → verify, forever.',
          expect: 'TAKO RULES THE REEF',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+localhost/?\\s*$' },
            { kind: 'outputMatches', pattern: 'TAKO RULES THE REEF' },
          ),
        }),
      ],
    },
    {
      id: 'ch16.m3',
      chapterId: 'ch16',
      type: 'guided',
      title: 'The Wake-Up Call',
      emoji: '⏰',
      xp: 75,
      briefing: [
        'Backups only protect you if they happen WITHOUT you. cron is the machine\'s alarm clock: you give it lines like "0 3 * * * run this", and it does, every night at 3, forever.',
        'Today: a tiny backup script, and a cron line that runs it nightly.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Write the backup script. Type:',
          cmd: 'echo "tar -czf /home/tako/home-backup.tgz /home/tako/Documents" > backup.sh',
          teach:
            'tar -czf FILE SOURCE packs the Documents folder into one compressed archive — the classic Unix backup move. Scripts start as one honest line; yours says "pack my Documents".',
          expect: '(silence — backup.sh exists)',
          check: all(
            { kind: 'cmdRan', pattern: '^echo\\s+.+\\s*>\\s*backup\\.sh\\s*$' },
            { kind: 'fileContains', path: '/home/tako/backup.sh', pattern: 'tar -czf' },
          ),
        }),
        g({
          id: 's2',
          text: 'Make it executable (the chapter 5 reflex). Type:',
          cmd: 'chmod +x backup.sh',
          teach:
            'chmod +x turns a text file into a runnable program — cron will run it as-is at 3 a.m., so it needs the executable bit, just like your ScriptCraft scripts did.',
          expect: '(silence)',
          check: all(
            { kind: 'cmdRan', pattern: '^chmod\\s+\\+x\\s+backup\\.sh\\s*$' },
            { kind: 'fileModeIs', path: '/home/tako/backup.sh', mode: '755' },
          ),
        }),
        g({
          id: 's3',
          text: 'Give cron the appointment. Type:',
          cmd: 'echo "0 3 * * * /home/tako/backup.sh" | crontab -',
          teach:
            'A cron line has five time fields then the command: minute hour day month weekday — so 0 3 * * * reads "3:00 AM, every day, all months, all weekdays". The | crontab - pattern installs the line as YOUR crontab (your personal schedule).',
          expect: '(silence — the schedule is installed)',
          note: 'Real you will sleep through the backup. That is the entire point.',
          check: all(
            { kind: 'cmdRan', pattern: '^echo\\s+.+\\|\\s*crontab\\s+-\\s*$' },
            { kind: 'cronHas', pattern: '0 3 \\* \\* \\* .*/home/tako/backup\\.sh' },
          ),
        }),
        g({
          id: 's4',
          text: 'Read the schedule back. Type:',
          cmd: 'crontab -l',
          teach:
            'crontab -l lists your scheduled jobs — the habit of reading back applies to schedules too. "Did my backup actually get scheduled?" is a question you never want to ask at 4 a.m.',
          expect: '0 3 * * * /home/tako/backup.sh — the appointment, confirmed',
          check: all(
            { kind: 'cmdRan', pattern: '^crontab\\s+-l\\s*$' },
            { kind: 'outputMatches', pattern: '/home/tako/backup\\.sh' },
          ),
        }),
      ],
    },
    {
      id: 'ch16.m4',
      chapterId: 'ch16',
      type: 'guided',
      title: 'The Padlock',
      emoji: '🔒',
      xp: 75,
      briefing: [
        'Your server speaks plain http — anyone between a visitor and your box can read every byte. The padlock in a browser means TLS: the traffic is ENCRYPTED and the server proved its identity with a CERTIFICATE.',
        'Feel the difference yourself: the island website has TLS; your fresh nginx does not.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Ask the island website the plain way. Type:',
          cmd: 'curl http://takoshell.io',
          teach:
            'http:// is the unencrypted door — fine for a simulation, dangerous for logins on the real internet. Watch what comes back; then try the locked door.',
          expect: 'the island gazette page',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+http://takoshell\\.io/?\\s*$' },
            { kind: 'outputMatches', pattern: 'Welcome to takoshell\\.io' },
          ),
        }),
        g({
          id: 's2',
          text: 'Now the locked door. Type:',
          cmd: 'curl https://takoshell.io',
          teach:
            'https:// is http inside TLS: same page, but the connection is encrypted and takoshell.io PROVED who it is with a certificate — the padlock. Same content here because the page is public; the point is that a stranger on the wifi sees only noise.',
          expect: 'the same gazette — but delivered through the padlock',
          note: 'Real servers get certificates free from Let\'s Encrypt (the certbot tool). One command, auto-renewing padlock.',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+https://takoshell\\.io/?\\s*$' },
            { kind: 'outputMatches', pattern: 'Welcome to takoshell\\.io' },
          ),
        }),
        g({
          id: 's3',
          text: 'And try the padlock on YOUR fresh server. Type:',
          cmd: 'curl https://localhost',
          teach:
            'Refused — your nginx speaks only plain http so far. THIS is the gap between "it works" and "it works safely". Now you know exactly what the padlock requires: a certificate, installed and renewed.',
          expect: 'an error about no TLS configured — the padlock lesson in one line',
          check: all(
            { kind: 'cmdRan', pattern: '^curl\\s+https://localhost/?\\s*$' },
            { kind: 'outputMatches', pattern: 'no TLS configured' },
          ),
        }),
      ],
    },
    {
      id: 'ch16.m5',
      chapterId: 'ch16',
      type: 'scenario',
      title: 'Ship the Site',
      emoji: '🚢',
      xp: 130,
      story: [
        'The lighthouse keeper needs a web page for the harbor — tonight. "Something with TAKO in it," he says, "on the reef machine, behind the firewall like a civilized island."',
        'You know every move: install, personalize, open exactly the web door, verify. Ship it.',
      ],
      briefing: [
        'YOUR GOAL: nginx installed AND running · /var/www/html/index.html contains TAKO · the web door (80/tcp) allowed through the firewall with ufw enabled · curl localhost shows your page.',
        'That is the full ship-it checklist: service up, content yours, door open through the walls, verified from the outside.',
      ],
      goal: {
        text: 'nginx active · your page in place · 80/tcp allowed · ufw enabled · curl localhost prints your page.',
        check: all(
          { kind: 'serviceActive', name: 'nginx', active: true },
          { kind: 'pkgInstalled', name: 'nginx' },
          { kind: 'fileContains', path: '/var/www/html/index.html', pattern: 'TAKO' },
          { kind: 'fwRule', pattern: 'allow 80/tcp' },
          { kind: 'fwEnabled', enabled: true },
          { kind: 'cmdRan', pattern: '^curl\\s+localhost/?\\s*$' },
          { kind: 'outputMatches', pattern: 'TAKO' },
        ),
        hints: {
          idea: 'Four moves: install nginx, write your page (sudo tee — root owns the folder), allow 80/tcp, enable the firewall. Then curl localhost to prove it.',
          tool: 'sudo apt install nginx · echo … | sudo tee /var/www/html/index.html · sudo ufw allow 80/tcp · sudo ufw enable · curl localhost',
          example: 'echo "<h1>TAKO RULES THE REEF</h1>" | sudo tee /var/www/html/index.html — then check with curl localhost',
          solution:
            'sudo apt install nginx  ·  echo "<h1>TAKO RULES THE REEF</h1>" | sudo tee /var/www/html/index.html  ·  sudo ufw allow 80/tcp  ·  sudo ufw enable  ·  curl localhost',
        },
      },
    },
  ],
}

export { CHAPTER_16 }
