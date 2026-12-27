// ---------------------------------------------------------------------------
// manpages.ts — short, friendly manual pages. Real man pages overwhelm
// beginners; these keep NAME / SYNOPSIS / DESCRIPTION / EXAMPLES and a
// playable tone while staying accurate.
// ---------------------------------------------------------------------------

export interface ManPage {
  name: string
  synopsis: string
  description: string[]
  options?: [string, string][]
  examples?: [string, string][]
  note?: string
}

export const MAN_PAGES: Record<string, ManPage> = {
  man: {
    name: 'man — read the manual for a command',
    synopsis: 'man COMMAND',
    description: [
      'Shows the manual page for COMMAND.',
      'The manual is the oldest help system in computing. Reading it is a',
      'superpower: the answer is usually one `man` away.',
    ],
    examples: [
      ['man ls', 'read everything about ls'],
      ['man man', 'yes, the manual has a manual'],
    ],
    note: 'Scroll with j / k (or arrows). Quit with q. You are allowed to quit. Everyone does.',
  },
  ls: {
    name: 'ls — list directory contents',
    synopsis: 'ls [-a] [-l] [-h] [PATH...]',
    description: [
      'Lists what is inside a directory (or details about a file).',
      'With no arguments, lists the current directory.',
    ],
    options: [
      ['-a', 'show ALL entries, including hidden ones (hidden = name starts with a dot)'],
      ['-l', 'long format: permissions, owner, size, date'],
      ['-h', 'with -l: human-readable sizes (4.0K instead of 4096)'],
    ],
    examples: [
      ['ls', "what's here?"],
      ['ls -a', 'reveal the hidden files'],
      ['ls -lh /var/log', 'details on the log directory, readable sizes'],
    ],
  },
  cd: {
    name: 'cd — change directory (move somewhere else)',
    synopsis: 'cd [PATH]',
    description: [
      'Moves you to PATH. With no argument, goes home (~).',
      'cd - jumps back to wherever you just were.',
    ],
    examples: [
      ['cd /var/log', 'go to the logs'],
      ['cd ..', 'up one level'],
      ['cd', 'go home'],
    ],
    note: 'Two dots (..) mean "the parent directory". One dot (.) means "right here".',
  },
  pwd: {
    name: 'pwd — print working directory (where am I?)',
    synopsis: 'pwd',
    description: ['Prints the full path of the directory you are currently in.'],
    examples: [['pwd', 'prints something like /home/tako']],
  },
  mkdir: {
    name: 'mkdir — make a directory',
    synopsis: 'mkdir [-p] NAME...',
    description: ['Creates a new directory (a folder).'],
    options: [['-p', 'also create missing parent directories; never complain if it exists']],
    examples: [
      ['mkdir dojo', 'create a directory called dojo here'],
      ['mkdir -p quests/chapter1/act1', 'create a whole path at once'],
    ],
  },
  touch: {
    name: 'touch — create an empty file (or refresh a timestamp)',
    synopsis: 'touch FILE...',
    description: [
      'If FILE does not exist, creates an empty file.',
      'If it exists, updates its modification time (contents unchanged).',
    ],
    examples: [['touch notes.txt', 'an empty file appears']],
  },
  rm: {
    name: 'rm — remove files or directories',
    synopsis: 'rm [-r] [-f] NAME...',
    description: [
      'Deletes files. There is no trash can. What rm removes is gone.',
      'In this sandbox, a reset always brings everything back — practice freely.',
    ],
    options: [
      ['-r', 'recursive: delete directories and everything inside'],
      ['-f', 'force: never ask, never complain about missing files'],
    ],
    examples: [
      ['rm junk.txt', 'delete one file'],
      ['rm -r oldbuild', 'delete a directory and its contents'],
    ],
    note: 'On real systems rm -rf is the famous foot-gun. Here it is just a cat with no claws.',
  },
  cp: {
    name: 'cp — copy files and directories',
    synopsis: 'cp [-r] SOURCE... DEST',
    description: ['Copies files. To copy a directory and its contents, use -r.'],
    options: [['-r', 'recursive: copy directories too']],
    examples: [
      ['cp notes.txt backup.txt', 'copy a file'],
      ['cp -r quests quests_backup', 'copy a whole directory'],
    ],
  },
  mv: {
    name: 'mv — move or rename files',
    synopsis: 'mv SOURCE... DEST',
    description: [
      'Moves files to DEST. If DEST is a new name in the same directory,',
      'that is a rename. Same trick, two names.',
    ],
    examples: [
      ['mv draft.txt final.txt', 'rename'],
      ['mv final.txt ~/quests/', 'move into your quests folder'],
    ],
  },
  cat: {
    name: 'cat — print a file to the screen',
    synopsis: 'cat [-n] FILE...',
    description: [
      'Prints file contents, end to end. Named for catenate (to chain),',
      'not for the animal. The animal is a bonus.',
    ],
    options: [['-n', 'number the lines']],
    examples: [['cat scroll.txt', 'read a file'], ['cat -n script.sh', 'read with line numbers']],
    note: 'For big files prefer less or: cat file | head.',
  },
  echo: {
    name: 'echo — print text',
    synopsis: 'echo [-n] [-e] TEXT...',
    description: ['Prints its arguments. The hello world of every shell course.'],
    options: [['-n', 'no newline at the end'], ['-e', 'interpret escapes like \\n and \\t']],
    examples: [
      ['echo hello', 'prints: hello'],
      ['echo "two  spaces  kept"', 'quotes preserve spacing'],
      ['echo $HOME', 'variables are expanded first'],
    ],
  },
  grep: {
    name: 'grep — search text for lines matching a pattern',
    synopsis: 'grep [-i] [-v] [-n] [-c] [-q] [-r] PATTERN [FILE...]',
    description: [
      'Prints every line that matches PATTERN (a regular expression).',
      'grep is the single most useful text tool in Linux. Learn it well.',
    ],
    options: [
      ['-i', 'ignore case'],
      ['-v', 'invert: show lines that do NOT match'],
      ['-n', 'show line numbers'],
      ['-c', 'count matching lines instead of printing them'],
      ['-q', 'quiet: no output, just exit code (for scripts)'],
      ['-r', 'recursive: search whole directories'],
    ],
    examples: [
      ['grep error app.log', 'show the error lines'],
      ['grep -i todo notes.md', 'case-insensitive search'],
      ['grep -c fail /var/log/syslog', 'how many failures?'],
    ],
    note: 'Exit codes matter: 0 = found something, 1 = nothing found. Scripts live off this.',
  },
  head: {
    name: 'head — print the first lines',
    synopsis: 'head [-n N] [FILE...]',
    description: ['Prints the first 10 lines (or N lines with -n).'],
    examples: [['head -n 3 big.log', 'just the first 3 lines']],
  },
  tail: {
    name: 'tail — print the last lines',
    synopsis: 'tail [-n N] [FILE...]',
    description: ['Prints the last 10 lines (or N lines with -n).'],
    examples: [['tail -n 5 /var/log/syslog', 'the most recent log lines']],
  },
  wc: {
    name: 'wc — count lines, words, characters',
    synopsis: 'wc [-l] [-w] [-c] [FILE...]',
    description: ['Word count. Prints lines, words, and bytes; flags pick columns.'],
    options: [['-l', 'lines only'], ['-w', 'words only'], ['-c', 'bytes only']],
    examples: [['wc -l poem.txt', 'how many lines?'], ['ls | wc -l', 'how many things are here?']],
  },
  sort: {
    name: 'sort — sort lines',
    synopsis: 'sort [-n] [-r] [-u] [FILE...]',
    description: ['Sorts lines alphabetically by default.'],
    options: [['-n', 'numeric order (2 before 10)'], ['-r', 'reverse'], ['-u', 'unique: drop duplicates']],
    examples: [['sort names.txt', 'alphabetical'], ['du | sort -nr', 'biggest first (later!)']],
  },
  uniq: {
    name: 'uniq — filter repeated adjacent lines',
    synopsis: 'uniq [-c] [-d] [-u] [FILE]',
    description: [
      'Collapses runs of identical ADJACENT lines into one.',
      'That is why the classic combo is: sort | uniq -c',
    ],
    options: [['-c', 'prefix each line with its count'], ['-d', 'only show lines that repeat'], ['-u', 'only show lines that appear once']],
    examples: [['sort votes.txt | uniq -c | sort -nr', 'the classic vote tally pipeline']],
  },
  cut: {
    name: 'cut — slice columns out of each line',
    synopsis: 'cut -d DELIM -f LIST [FILE...]   |   cut -c LIST [FILE...]',
    description: ['Cuts selected fields (-f, split by DELIM) or characters (-c).'],
    options: [['-d', 'field delimiter (default is TAB)'], ['-f', 'field list: 1, 2,4, 2-5'], ['-c', 'character positions: 1-5,8']],
    examples: [
      ["cut -d: -f1 /etc/passwd", 'first field of every passwd line: usernames'],
      ['cut -c1-3 letters.txt', 'first three letters of every line'],
    ],
  },
  tr: {
    name: 'tr — translate or delete characters',
    synopsis: 'tr SET1 SET2   |   tr -d SET1',
    description: ['Reads standard input only. Maps characters from SET1 to SET2.'],
    options: [['-d', 'delete the characters in SET1']],
    examples: [
      ["echo shout | tr 'a-z' 'A-Z'", 'SHOUT'],
      ["tr -d '\\n' < file", 'glue all lines together'],
    ],
  },
  chmod: {
    name: 'chmod — change permission bits',
    synopsis: 'chmod MODE FILE...',
    description: [
      'MODE can be numeric (755) or symbolic (u+x, go-r).',
      'Each file carries nine bits: read/write/execute for user/group/others.',
      'r=4, w=2, x=1 — add them per trio: 7 = rwx, 6 = rw-, 5 = r-x.',
    ],
    examples: [
      ['chmod +x script.sh', 'make a script executable'],
      ['chmod 644 notes.txt', 'rw- for you, r-- for everyone else'],
      ['chmod 700 secrets/', 'nobody but you gets in'],
    ],
  },
  chown: {
    name: 'chown — change file ownership',
    synopsis: 'chown USER[:GROUP] FILE...',
    description: ['Transfers a file to another user. Usually needs sudo.'],
    examples: [['sudo chown www-data report.html', 'give the file to www-data']],
  },
  sudo: {
    name: 'sudo — run a command as root (the superuser)',
    synopsis: 'sudo COMMAND',
    description: [
      'Root can do anything: read any file, change any owner, install packages.',
      'sudo borrows that power for one command.',
    ],
    examples: [['sudo apt install cowsay', 'install a package (needs root)'],
    ],
    note: 'With great power comes great responsibility. Also: the cow is worth it.',
  },
  ps: {
    name: 'ps — list processes',
    synopsis: 'ps aux',
    description: [
      'Shows the programs currently running on the machine.',
      'aux is a classic combo: all users, full details, including background.',
    ],
    examples: [['ps aux', 'see everything running'], ['ps aux | grep nginx', 'is nginx running?']],
  },
  kill: {
    name: 'kill — stop a process by id',
    synopsis: 'kill [-9] PID',
    description: [
      'Politely asks a process (PID) to stop. Default signal is TERM.',
      'kill -9 does not ask. It is the fire alarm.',
    ],
    examples: [['kill 1234', 'politely stop process 1234'], ['kill -9 1234', 'stop it RIGHT NOW']],
  },
  apt: {
    name: 'apt — install and manage packages',
    synopsis: 'apt update | apt search TERM | apt install PKG | apt remove PKG',
    description: [
      'Downloads and installs software from the package repositories.',
      'The repository is a catalog of programs your distro has curated.',
    ],
    examples: [
      ['sudo apt update', 'refresh the catalog'],
      ['apt search cow', 'find cow-related software (there is some)'],
      ['sudo apt install cowsay', 'install the famous talking cow'],
    ],
  },
  curl: {
    name: 'curl — fetch a URL from the network',
    synopsis: 'curl URL',
    description: ['Downloads the content at URL and prints it.'],
    examples: [['curl http://takoshell.io', 'print a web page into your terminal']],
  },
  nano: {
    name: 'nano — a small, friendly text editor',
    synopsis: 'nano FILE',
    description: [
      'Opens FILE for editing. The shortcuts are written at the bottom of the',
      'screen, which is why beginners survive nano.',
    ],
    examples: [['nano todo.txt', 'edit (or create) todo.txt']],
    note: 'Write out with Ctrl+O (Enter), exit with Ctrl+X. That is 90% of nano.',
  },
  vim: {
    name: 'vim — a modal text editor (a way of life)',
    synopsis: 'vim FILE',
    description: [
      'Vim has modes: NORMAL for commands, INSERT (i) for typing.',
      'Exit with Esc, then :wq and Enter (write + quit).',
      'Generations of sysadmins have panicked here first. You will be fine.',
    ],
    examples: [['vim notes.txt', 'open the editor']],
    note: 'If you are ever trapped: Esc, then type :q! and press Enter. You are free.',
  },
  history: {
    name: 'history — show commands you have typed',
    synopsis: 'history',
    description: ['Numbered list of your recent commands.'],
    examples: [['history', 'look at your past'], ['!3', 're-run command number 3 (up to you)']],
  },
  export: {
    name: 'export — put a variable into the environment',
    synopsis: 'export NAME=VALUE',
    description: ['Environment variables travel to every program you run.'],
    examples: [['export GREETING=hi', 'set it'], ['echo $GREETING', 'use it']],
  },
  uname: {
    name: 'uname — print system information',
    synopsis: 'uname [-a]',
    description: ['Tells you the kernel name and version. -a tells you everything.'],
    examples: [['uname -a', 'the full story of this machine']],
  },
  which: {
    name: 'which — find where a command lives',
    synopsis: 'which COMMAND',
    description: ['Prints the full path of the program that would run.'],
    examples: [['which ls', 'usually /usr/bin/ls or /bin/ls']],
  },
  find: {
    name: 'find — search for files and directories',
    synopsis: 'find [PATH] [-name PATTERN] [-type f|d]',
    description: [
      'Walks a directory tree and prints everything that matches.',
      'The classic way to find "that file somewhere" on a real machine.',
    ],
    options: [
      ['-name', 'match by filename (use quotes around globs: -name "*.log")'],
      ['-type', 'f = files only, d = directories only'],
    ],
    examples: [
      ['find . -name "*.txt"', 'every .txt from here down'],
      ['find /var/log -type f', 'all files in the logs'],
    ],
  },
  sed: {
    name: 'sed — edit text in a stream (substitute)',
    synopsis: "sed 's/old/new/[g]' [-i] [FILE]",
    description: [
      'The substitute editor: replaces text in every line.',
      'Without -i it shows the result; with -i it edits the file in place.',
    ],
    options: [['-i', 'edit the file in place (careful: no undo)']],
    examples: [
      ["echo hello | sed 's/l/o/'", 'heolo (first l only)'],
      ["sed 's/ERROR/warn/g' -i app.log", 'rewrite the file'],
    ],
  },
  du: {
    name: 'du — estimate directory size (disk usage)',
    synopsis: 'du -sh [PATH]',
    description: ['Tells you how much space a folder (or file) takes.'],
    examples: [['du -sh /var/log', 'how big are the logs?']],
  },
  df: {
    name: 'df — show free disk space',
    synopsis: 'df -h',
    description: ['Shows the filesystems and how full they are. "disk full" outages are found here.'],
    examples: [['df -h', 'the classic first command when a server acts weird']],
  },
  top: {
    name: 'top — watch processes live',
    synopsis: 'top',
    description: ['A live table of what the machine is running, busiest first.'],
    examples: [['top', 'watch, then q to quit']],
  },
  ping: {
    name: 'ping — check that a host answers',
    synopsis: 'ping HOST',
    description: ['Sends small packets to a host and measures the reply time.'],
    examples: [['ping takoshell.io', 'is the island online?']],
  },
  wget: {
    name: 'wget — download a page to a file',
    synopsis: 'wget URL',
    description: ['Fetches a URL and saves it as a file in the current directory.'],
    examples: [['wget http://takoshell.io/academy', 'saves the academy page']],
  },
  cowsay: {
    name: 'cowsay — a configurable talking cow',
    synopsis: 'cowsay TEXT',
    description: ['You type words. A cow says them. This is one of the pillars of Linux culture.'],
    examples: [['cowsay moo', 'the classics never die']],
    note: 'Requires: sudo apt install cowsay',
  },
  ip: {
    name: 'ip — show interfaces, addresses, routes',
    synopsis: 'ip a | ip addr | ip route',
    description: [
      'Shows the machine\'s network hardware and its addresses.',
      'Every machine on a network has an IP address — ip a reveals yours.',
      'The lo interface (127.0.0.1) is "this machine, talking to itself".',
    ],
    options: [['-br', 'brief form: one line per interface — the quick look']],
    examples: [
      ['ip a', 'every interface and its address'],
      ['ip -br a', 'the same facts, one line each'],
      ['ip a show eth0', 'just the wired interface'],
      ['ip route', 'where packets leave — the default gateway line'],
    ],
    note: 'Modern replacement for the older ifconfig/route commands.',
  },
  nslookup: {
    name: 'nslookup — ask a name server for an IP',
    synopsis: 'nslookup NAME',
    description: [
      'Turns a name (takoshell.io) into an address (10.0.0.9) using DNS —',
      'the internet\'s phone book. The island also shows /etc/hosts hits.',
    ],
    examples: [
      ['nslookup takoshell.io', 'resolve the island website'],
      ['cat /etc/hosts', 'your LOCAL name→address book, checked before DNS'],
    ],
  },
  ss: {
    name: 'ss — list open ports (who is listening?)',
    synopsis: 'ss -tln [-p]',
    description: [
      'Shows the network "doors" (ports) programs are listening on.',
      'Every service — ssh, web, game server — opens one. Homelab first check.',
    ],
    options: [
      ['-t', 'tcp only (most services)'],
      ['-u', 'udp only'],
      ['-n', 'show raw numbers (the island always shows numbers)'],
      ['-p', 'show which process owns the port'],
    ],
    examples: [
      ['ss -tln', 'which doors are open right now?'],
      ['ss -tlnp | grep 22', 'is the ssh server listening?'],
    ],
    note: 'Modern replacement for netstat.',
  },
  ufw: {
    name: 'ufw — the uncomplicated firewall',
    synopsis: 'sudo ufw status | enable | allow SPEC | deny SPEC',
    description: [
      'A firewall decides which network doors stay open. ufw is Ubuntu\'s',
      'friendly wrapper: default deny incoming, then allow exactly what you need.',
    ],
    options: [
      ['status', 'is it on, and which rules exist?'],
      ['enable', 'turn the firewall on (asks about ssh — answer y)'],
      ['allow 22/tcp', 'open the ssh door'],
      ['allow OpenSSH', 'same thing, by app profile'],
      ['deny 23/tcp', 'close a door explicitly'],
      ['deny from IP', 'ban one address entirely'],
      ['delete allow 22/tcp', 'remove a rule again'],
    ],
    examples: [
      ['sudo ufw enable', 'lock the doors, then open only what you need'],
      ['sudo ufw allow 22/tcp', 'keep ssh reachable while the firewall is on'],
    ],
    note: 'Almost everything needs sudo — the firewall belongs to the whole machine.',
  },
  ssh: {
    name: 'ssh — log in to another machine (secure shell)',
    synopsis: 'ssh USER@HOST [COMMAND]',
    description: [
      'ssh opens a shell on a far machine, encrypted end to end.',
      'The island simulates one-shot commands: ssh USER@HOST COMMAND runs',
      'COMMAND over there; a real ssh session drops you into a full shell —',
      'exit brings you home.',
    ],
    options: [['-L PORT:host:port', 'dig a tunnel: make a far port appear as localhost:PORT']],
    examples: [
      ['ssh tako@homelab hostname', 'ask the far machine its name'],
      ['ssh tako@homelab', 'connect (see the welcome banner)'],
      ['ssh lab hostname', 'nickname from your ~/.ssh/config address book'],
      ['ssh -L 8080:localhost:80 tako@homelab', 'tunnel: curl localhost:8080 reaches homelab\'s web'],
    ],
    note: '~/.ssh/config is your address book: Host lab / HostName 10.0.0.7 / User tako — then just `ssh lab`. Simulated on the island: the far machine answers a few honest commands.',
  },
  scp: {
    name: 'scp — copy files over ssh',
    synopsis: 'scp FILE USER@HOST:DEST   |   scp USER@HOST:FILE DEST',
    description: [
      'Copies files to or from a remote machine through the ssh tunnel.',
      'The colon (:) is how you say "this side is over there".',
    ],
    examples: [
      ['scp notes.txt tako@homelab:~/', 'send a file to the far machine'],
      ['scp tako@homelab:~/notes.txt .', 'fetch a file back'],
    ],
  },
  'ssh-keygen': {
    name: 'ssh-keygen — create your ssh identity',
    synopsis: 'ssh-keygen -t ed25519',
    description: [
      'Makes a key PAIR: a private key (never share, never copy) and a public',
      'key (the lock — paste it on servers you trust). Together they log you in',
      'without passwords.',
    ],
    options: [
      ['-t ed25519', 'the modern key type (rsa is the older classic)'],
      ['-R HOST', 'forget a server\'s old key — the fix for the "REMOTE HOST IDENTIFICATION HAS CHANGED" warning'],
    ],
    examples: [
      ['ssh-keygen -t ed25519', 'make your pair'],
      ['cat ~/.ssh/id_ed25519.pub', 'show the public (shareable) half'],
      ['ssh-keygen -R homelab', 'the server rebuilt — forget its stale key'],
    ],
    note: 'The private file is chmod 600 automatically — ssh refuses loose keys.',
  },
  'ssh-copy-id': {
    name: 'ssh-copy-id — install your public key on a server',
    synopsis: 'ssh-copy-id USER@HOST',
    description: [
      'Appends your public key to the far machine\'s ~/.ssh/authorized_keys.',
      'One command, and passwordless ssh login works.',
    ],
    examples: [
      ['ssh-copy-id tako@homelab', 'then ssh tako@homelab — no password'],
    ],
  },
  hostnamectl: {
    name: 'hostnamectl — show or set this machine\'s name',
    synopsis: 'hostnamectl   |   sudo hostnamectl set-hostname NAME',
    description: [
      'Every machine has a name; on a homelab you name your boxes',
      '(homelab, dock, backup…). Setting it writes /etc/hostname.',
    ],
    examples: [
      ['hostnamectl', 'see the current name and system facts'],
      ['sudo hostnamectl set-hostname homelab', 'rename this machine'],
    ],
    note: 'Changing needs sudo — the name is system-wide. New shells pick it up.',
  },
  dig: {
    name: 'dig — query DNS records directly',
    synopsis: 'dig NAME [TYPE]',
    description: [
      'Asks a DNS server for a specific record type: A (the address),',
      'CNAME (an alias to another name), MX (where mail goes), and more.',
      'dig talks to DNS ONLY — names you added to /etc/hosts are invisible to it.',
    ],
    examples: [
      ['dig takoshell.io', 'the A record — the address'],
      ['dig www.takoshell.io', 'usually a CNAME alias'],
      ['dig takoshell.io MX', 'where that domain\'s mail is delivered'],
    ],
    note: 'The ANSWER SECTION is the part you read. cat /etc/resolv.conf shows WHICH server answers you.',
  },
  traceroute: {
    name: 'traceroute — the road a packet takes',
    synopsis: 'traceroute HOST',
    description: [
      'Lists every hop (router) between you and a destination, with the time',
      'each hop took. Hop 1 is always your own router — the gateway.',
      'THE tool for answering "where does it break?".',
    ],
    examples: [
      ['traceroute homelab', 'the local trip: router, relay, destination'],
      ['traceroute takoshell.io', 'a longer road, same first hop'],
    ],
    note: 'Lines with *** are routers that decline to answer — quiet, not broken.',
  },
  rsync: {
    name: 'rsync — copy files, sending only what changed',
    synopsis: 'rsync FILE USER@HOST:DEST   |   rsync USER@HOST:FILE DEST',
    description: [
      'The backup barge: compares source and destination and transfers only',
      'the differences. A second run of the same backup sends almost nothing —',
      'which is why nightly rsync jobs are the homelab standard.',
    ],
    examples: [
      ['rsync loot.txt tako@homelab:~/', 'ship it'],
      ['rsync loot.txt tako@homelab:~/', 'again: "nothing new — contents match"'],
    ],
    note: 'Works with ssh aliases too (rsync file lab:~/ once your ~/.ssh/config has the entry).',
  },
  systemctl: {
    name: 'systemctl — control system services',
    synopsis: 'systemctl status UNIT | start | stop | restart | enable | disable UNIT',
    description: [
      'Services (web servers, ssh, the fail2ban guard dog) run under systemd.',
      'systemctl is how you ask if they are alive — and start, stop or restart them.',
      'enable/disable decide whether a service starts on boot.',
    ],
    examples: [
      ['systemctl status nginx', 'green "active (running)" = alive'],
      ['sudo systemctl restart nginx', 'the classic fix after changing a config'],
      ['sudo systemctl enable fail2ban', 'wake it on every boot too'],
    ],
    note: 'status/is-active need no sudo; starting and stopping do.',
  },
  uptime: {
    name: 'uptime — how long up + how busy',
    synopsis: 'uptime',
    description: [
      'Shows how long the machine has been running and the LOAD AVERAGE:',
      'three numbers = queued work over 1, 5 and 15 minutes. Near or below the',
      'CPU core count is healthy; climbing numbers mean the box is drowning.',
    ],
    examples: [['uptime', 'the pulse check you run first on a weird-feeling box']],
  },
  free: {
    name: 'free — how much memory is left',
    synopsis: 'free -h',
    description: [
      'Shows memory use in human sizes. The column that matters is available:',
      'what programs can still claim. Near-zero available = swapping = crawling.',
    ],
    examples: [['free -h', 'the lungs of the vitals trio (uptime, free, df)'],
    ],
  },
  crontab: {
    name: 'crontab — your scheduled jobs',
    synopsis: 'crontab -l | crontab - | crontab FILE',
    description: [
      'cron runs commands on a schedule. Each line: five time fields then the',
      'command — "0 3 * * * /home/tako/backup.sh" = 3:00 AM, every day.',
      'Fields: minute hour day-of-month month day-of-week (* = any).',
    ],
    options: [
      ['-l', 'list your current schedule'],
      ['-', 'install from stdin (echo "0 3 * * * cmd" | crontab -)'],
      ['-e', 'edit in an editor (on the island: crontab FILE instead)'],
    ],
    examples: [
      ['crontab -l', 'read the schedule back — always'],
      ['echo "0 3 * * * /home/tako/backup.sh" | crontab -', 'nightly backup at 3'],
    ],
  },
  'fail2ban-client': {
    name: 'fail2ban-client — talk to the guard dog',
    synopsis: 'fail2ban-client status [sshd]',
    description: [
      'fail2ban watches your logs and bans addresses after repeated failures.',
      'The client shows its ledger: failures counted, addresses banned.',
      'Needs fail2ban installed (sudo apt install fail2ban) and root.',
    ],
    examples: [
      ['sudo fail2ban-client status sshd', 'who is in the kennel right now?'],
    ],
  },
  netplan: {
    name: 'netplan — apply the network configuration',
    synopsis: 'sudo netplan apply',
    description: [
      'Static IPs live in /etc/netplan/*.yaml files (addresses, gateway, DNS).',
      'netplan apply pushes those files into the live network config.',
      'This is how a homelab server stops borrowing whatever address DHCP offers.',
    ],
    examples: [
      ['sudo netplan apply', 'apply what you wrote in /etc/netplan/'],
    ],
  },
  tee: {
    name: 'tee — write stdin to a file AND print it',
    synopsis: 'CMD | tee [-a] FILE',
    description: [
      'Named after a plumber\'s T-junction: data flows through, one stream to',
      'the screen, one into the file. THE idiom: echo "text" | sudo tee -a /etc/hosts',
      '— because plain sudo echo "..." >> file does NOT elevate the redirect.',
    ],
    options: [['-a', 'append instead of overwrite']],
    examples: [
      ['echo "10.0.0.21 dock" | sudo tee -a /etc/hosts', 'add a hosts line as root'],
    ],
  },
  git: {
    name: 'git — the time machine for your files',
    synopsis: 'git <subcommand> [args]',
    description: [
      'git records snapshots (commits) of a folder so you can look back,',
      'branch into parallel timelines, merge them, and never lose work again.',
      'The island supports: init status add commit log diff show branch',
      'switch checkout merge restore reset revert reflog tag stash rm mv',
      'remote push fetch pull clone config.',
    ],
    examples: [
      ['git init', 'start tracking this folder'],
      ['git add notes.txt', 'stage a file for the next commit'],
      ['git commit -m "add notes"', 'record the staged snapshot'],
      ['git log --oneline', 'history, one line per commit'],
      ['git switch -c feature', 'branch into a parallel timeline'],
      ['git merge feature', 'join that timeline back in'],
      ['git push origin main', 'send your work to github'],
    ],
    note: 'A commit WITHOUT -m would open an editor on a real machine; this island keeps it to -m.',
  },
  gh: {
    name: 'gh — the official GitHub CLI',
    synopsis: 'gh <subcommand> [args]',
    description: [
      'Talks to github.com from the terminal: sign in, create repositories,',
      'open and merge pull requests — no browser needed.',
    ],
    examples: [
      ['gh auth login', 'sign in (the island skips the browser dance)'],
      ['gh repo create reef-recipes', 'create a repository under your account'],
      ['gh pr create --title "Add rigging" --body "it holds"', 'open a pull request'],
      ['gh pr list', 'show open pull requests'],
      ['gh pr merge 1', 'merge pull request #1'],
    ],
    note: 'On the island github.com is a friendly simulator: same commands, same flow, zero sign-up.',
  },
}
