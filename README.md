# TakoShell 🐙

**Learn Linux by doing it** — a free, hands-on, game-like Linux adventure that
runs entirely in your browser. You are **Tako**, a curious octopus washed
ashore on Shell Island: type real commands in a safe sandboxed terminal, beat
missions, earn XP, keep a streak. No account, no install, no paywall.

**▶ Play now: [markotagolgol-source.github.io/takoshell](https://markotagolgol-source.github.io/takoshell/)** —
works on Windows, macOS, Linux, and phones. Nothing to install; the whole Linux
is simulated in the page.

> ### 🚧 Bear with me — TakoShell is a work in progress
>
> This island is hand-made and young: it's **buggy**, it's **not perfect**, and not
> everything is in yet — some missions, prompts and polish are still missing (you'll
> spot 🌫️ *coming soon* nodes on the map). If something feels off or breaks, that's
> the project, not you. Bear with me — it grows one commit at a time. 🙂

> Status: **three courses shipped** — 24 chapters, 102 missions, all playable:
>
> 🐧 **Linux Basics** (8 chapters, 35 missions): First Contact → Files & Finds → Pipes & Greps →
> Editors Guild (nano & vim) → Who Goes There (permissions) → Process Hunt →
> Packets & Packages (apt, curl) → ScriptCraft (final boss).
>
> 🌐 **Networking & Security Basics** (8 chapters, 33 missions): Charted Waters (ip, DNS,
> /etc/hosts) → Deeper Waters (subnets, traceroute, dig, static IPs) →
> The Remote Rope (ssh, keys, scp) → The Long Rope (ssh config, rsync, tunnels,
> host-key warnings) → Guarding the Reef (ss, ufw, auth logs) → Night Watch
> (fail2ban, rate limiting, updates, vitals) → First Services (nginx, cron
> backups, TLS/padlock) → Tako's Homelab (capstone boss).
>
> 🌿 **Git & GitHub** (8 chapters, 34 missions): The Ledger (init, add, commit,
> log, diff, .gitignore) → Looking Closely (show, restore, mv/rm, catching a
> midnight edit) → Parallel Timelines (branches, merges, hotfixes) → The
> Conflict (create, resolve, abort) → Undo & Rescue (amend, reset, reflog
> lifelines) → Remotes & GitHub (gh auth, first push, clone, fetch/pull,
> surviving a rejected push) → Working With Others (feature branch → pull
> request → merge) → Ship the Lighthouse (capstone boss: the whole release
> dance, tag included).
>
> The courses are independent: pick any of the three from the left sidebar and
> the map focuses that course's chapters only (click the card again or
> **Show all courses** to see everything). Chapters unlock in sequence within a
> course, and each course teaches every tool it uses — no cross-course prerequisites.
> github.com on the island is a friendly simulator: the commands and flow are
> the real ones (gh auth login, push, pull requests), nobody needs a password,
> and nothing leaves your browser.

## Run it

```bash
npm install
npm run dev          # → http://localhost:5173
```

Production build (static files, serve anywhere):

```bash
npm run build        # outputs dist/
npm run preview      # serve dist locally to sanity-check
```

Tests:

```bash
npm test             # 339 tests (engine: parser, fs, pipes, permissions, scripts,
                     # netsec commands, git + the simulated github, course reset +
                     # full-arc robot playing all 102 missions and every practice set)
```

## What to click (first 60 seconds)

1. Open http://localhost:5173 → **Start the adventure** (no signup — there is none).
2. On the island map click **Hello, Shell**.
3. Type `whoami`, press Enter. You're learning. The quest log on the left
   checks steps off as you go; if stuck, **Ask the Sensei** (nudges, never spoilers).

Useful keys in the terminal: **Tab** completes, **↑/↓** history,
**Ctrl+C** cancels a line, **Ctrl+L** clears, `help` lists commands,
`man <command>` explains one, `↺ Reset sandbox` un-breaks everything.

## Where things live

```
src/engine/     the virtual Linux: fs.ts (VFS+permissions), parse.ts (shell grammar),
                shell.ts (executor+expansion), commands.ts (80+ commands),
                commands-extra.ts (ch2–7 set: find/sed/ps/apt/ping/curl/wget),
                commands-netsec.ts (course 2: ip/nslookup/dig/traceroute/ss/ufw/
                ssh/scp/rsync/systemctl/crontab/fail2ban + tunnels & host keys),
                interactive.ts (prompt/editing/completion/pager), manpages.ts, basefs.ts
src/game/       save.ts (localStorage persistence), progression.ts (XP/levels/badges),
                checker.ts (mission win-checks), GameContext.tsx (state + rewards)
src/content/    types.ts (content format — pure data), ch01..ch12.ts (chapters),
                registry.ts (CHAPTERS play order + COURSES map grouping), practice.ts
src/ui/         Intro / Map / Mission screens, Terminal (xterm), overlays, settings
tests/          engine behavior tests + the full-arc robot
docs/           DESIGN.md (curriculum + mechanics), evidence/
```

**Adding missions = adding data in `src/content/`** — the engine never hardcodes
mission ids. Content authoring rules live at the top of `src/content/types.ts`.

## How your progress is stored

Everything (XP, streak, badges, mission progress, and a snapshot of your sandbox)
lives in your browser's localStorage under `takoshell.save.v1` — auto-saved after
every command. No account: same device + same browser = just come back and press
**Continue your journey**.

Moving to a new device or browser? **⚙️ Settings → ⬇ Download save**, then
**⬆ Load from file** over there (copy/paste works too). Three things wipe a save:
Incognito/private mode, clearing site data, and switching browsers without
exporting — grab the file first if you care.

Want to replay just one course? Every course card has a **↺ Reset course**
button (two-step confirm): the course's missions go back to zero, the XP those
missions granted is handed back so you can re-earn it, and the other courses,
your badges, and your streak all stay.

## License

AGPL-3.0 — chosen on purpose: anyone may use, learn from, fork, and improve
TakoShell, but any modified version (including one hosted on the web) must
share its source under the same license. **Players are completely unaffected** —
playing costs nothing and always will. Contributors agree their improvements
ship under AGPL-3.0 too. (Relicensed from MIT in Dec 2026.)

## Engineering notes

- Stack: TypeScript + React + Vite, xterm.js as the terminal view; the Linux
  itself is a purpose-built in-browser VM (`src/engine/`) — see DESIGN.md §6 for
  the safety/persistence/upgrade-seam rationale.
- The dev server exposes `window.__shellfu.feed(text)` for E2E automation; it is
  statically stripped from production builds.
- Course 2's network is simulated, honestly: `/etc/hosts` + a tiny DNS zone
  (with real record types for `dig`), one neighbor server (`homelab`, 10.0.0.7)
  that answers ssh one-shots, a stateful ufw (allow/deny/limit/from),
  systemd-style services (`ss` only shows :22 once openssh-server is installed;
  `curl localhost` only answers once nginx is running), ssh tunnels
  (`-L` + `curl localhost:PORT`), real host-key verification with
  known_hosts (including the rebuilt-server warning), and stateful
  crontab/fail2ban/netplan.
- Known non-goals in the slice: nano/vim (chapter 4), apt/network sim (chapter 7),
  process table beyond sleep/jobs (chapter 6); course 2 keeps ssh to one-shot
  commands (no interactive remote shell), no IPv6 rules, no certbot/Let's Encrypt
  automation (the padlock mission teaches the concept).
