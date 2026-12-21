# TakoShell — Design Doc (Milestone 1, awaiting Marko's approval)

**One line:** a free, browser-based Linux adventure where you learn by typing real
commands in a safe sandbox terminal — guided missions, puzzles, scenarios, and a
playground, wrapped in game mechanics from minute one.

This is the doc to approve **before** I mass-produce mission content (Milestone 3+).
Read time: ~5 minutes. Everything below is already prototyped in the vertical slice
except where marked *to build*.

---

## 1 · What learners actually praised and hated (research, Dec 2026)

Grounded in community threads and the products themselves:

| Source | Loved | Hated → our answer |
|---|---|---|
| OverTheWire Bandit | self-discovery, "beating" levels | getting stuck with no safety net → **hint ladder** (never a dead end, never an instant spoiler) |
| Killercoda | free, hands-on scenarios | not guided enough; sessions expire → **guided-by-default + progress that never expires** |
| LabEx | "loads you into a VM and you actually do it" | paywall for the good stuff → **free, local, no account** |
| Linux Journey | short, friendly tone | passive: read then quiz, no terminal → **terminal in the first 60 seconds, always** |
| cmdchallenge | instant feedback loop | no guidance when stuck → **Sensei ladder + guided arc** |
| boot.dev | game-like curriculum, anti-tutorial-hell thesis | — → **XP, streaks, map, badges from v1** |

**Design law extracted:** doing beats reading; tiny steps; instant feedback;
self-discovery with a safety net; playful tone, zero condescension.

## 2 · The laws of fun (enforced on every mission, no exceptions)

0. **TEACH FIRST — never make a beginner guess.** *(added after Marko's first
   playtest, Dec 2026)* Guided missions show the exact command as a chip, explain
   in one plain line what it does and why a real person uses it, and only then
   ask the learner to type it. Riddles and "figure out the tool" games belong to
   puzzle and scenario missions — never to lesson one, never to guided steps.
1. **Type a real command within the first minute** of any lesson.
2. **No paragraph longer than 2–3 lines** before hands-on doing.
3. **Instant feedback on every command** — real shell output is the feedback.
4. **Every term gets one plain line** where it first appears.
5. **The hint ladder — never a dead end, never an instant spoiler:**
   nudge 1 points at the *idea* → nudge 2 names the *tool* → nudge 3 shows an
   *example* → full solution only on explicit request (with a gentle confirm:
   "the treasure is sweeter if you dig").
6. Jokes allowed, condescension banned. The penguin is your sensei, not your judge.

## 3 · Curriculum arc — 8 chapters, ~35 missions (depth over breadth)

| # | Chapter | You will be able to… | Mission types |
|---|---|---|---|
| 1 | 🌊 **First Contact** | run commands, move around, read files, use help/man/Tab/history | guided → 1 puzzle + playground |
| 2 | 🗂️ **Files & Finds** | create/copy/move/delete, globs, find things anywhere | guided → puzzle |
| 3 | 🐉 **Pipes & Greps** | pipes, redirects, grep/sort/uniq/cut — "interrogate a log file" | guided → scenario teaser |
| 4 | ✒️ **The Editors Guild** | nano basics, vim survival (i, Esc, :wq — and the exit-vim badge) | guided → puzzle |
| 5 | 🛡️ **Who Goes There** | read `ls -l`, chmod/chown, sudo, fix broken permissions | guided → scenario |
| 6 | 🎯 **Process Hunt** | ps/top/kill/jobs/& , kill a runaway process | guided → scenario |
| 7 | 📦 **Packets & Packages** | apt (simulated repo), curl/wget (simulated web), meet cowsay | guided → puzzle |
| 8 | 📜 **ScriptCraft** | variables, if/for, `$(( ))`, `$( )` — final boss: **write the script that saves the server** | puzzle → scenario boss |

Mission 1 — *Hello, Shell* — is built and playable (the vertical slice).
Chapter 1 continues with: Tab Slalom, The Manual, Lost & Found (puzzle),
The Sandbox (playground). Later chapters are fogged on the map.

## 3b · Course 2 — 🌐 Networking & Security Basics (shipped Dec 2026)

The map has a **left course sidebar**: each course (*Linux Basics* ch 1–8,
*Networking & Security Basics* ch 9–12) lives there as a card with its progress
bar and an action — **▶ Start course**, **▶ Continue: <mission>**, or
✅ complete. Clicking a card scrolls to its chapters; the chapters themselves
stay on the right in play order.

**The courses are independent.** Both are open from the very first step — a
learner can start with networking, skip Linux Basics entirely, and never hit a
gate. Unlock logic is per-course (first chapter of a course always open;
later chapters need their in-course predecessor). Because they don't share
assumptions, course 2 re-teaches anything it uses in one plain line at first
use — sudo and the tee idiom in its second mission, pipes/grep/wc where the
logs appear, apt in the homelab chapter — so it stands completely alone. The
username stays `tako`; the graduation promise: **after course 2 you can set up
your own homelab.**

| # | Chapter | You will be able to… | Mission types |
|---|---|---|---|
| 9 | 🗺️ **Charted Waters** | `ip a` / `ip route`, DNS + `/etc/hosts` (the `sudo tee -a` idiom), ping your own names | guided → puzzle + playground |
| 🧮 **Deeper Waters** | private ranges + the /24 neighborhood (`ip -br`), `traceroute` + `ping -c`, `dig` record types (A/CNAME/MX) + `/etc/resolv.conf`, static IPs via netplan | guided ×3 → puzzle |
| 10 | 🪢 **The Remote Rope** | ssh one-shot commands, key pairs (`ssh-keygen`, `ssh-copy-id`), scp both directions | guided ×3 → puzzle |
| ⚓ **The Long Rope** | `~/.ssh/config` aliases, `rsync` dedup backups, ssh tunnels (`-L` + `curl localhost:PORT`), the host-key-changed warning and `ssh-keygen -R` | guided ×3 → scenario |
| 11 | 🛡️ **Guarding the Reef** | `ss -tln` (which doors are open), ufw (status/enable/allow/deny/from), read auth.log like an incident | guided ×3 → scenario |
| 🌙 **Night Watch** | fail2ban (the auto-banning guard dog), `ufw limit` rate limiting, `apt upgrade` patching, the three vitals (`uptime`/`free -h`/`df -h`) | guided ×4 |
| 🕸️ **First Services** | install + verify nginx, edit `/var/www/html` and see it live, cron backups (`crontab`), what the padlock (TLS) means, ship-it scenario | guided ×4 → scenario |
| 12 | 🏝️ **Tako's Homelab** | `hostnamectl` rename, install + expose openssh-server, capstone boss: the five-check homelab checklist (awards 🏠 Homelab Ready) | guided ×2 → scenario boss + playground |

(Play order follows this table — each intro chapter is followed by its depth
chapter, and the capstone stays last. Chapter ids are opaque; the map shows
titles in this order.)

New simulated engine surface (`commands-netsec.ts`, same honesty rules as ch7):
`ip` (incl. `-br`), `nslookup`, `dig` (real A/CNAME/MX records), `traceroute`,
`tee`, `hostnamectl`, `ss`, `ufw` (stateful: enabled + allow/deny/limit/from
rules), `ssh` (one-shot commands, `~/.ssh/config` aliases, `-L` tunnels,
host-key verification via known_hosts), `scp`, `rsync` (dedup awareness),
`ssh-keygen` (fake key pair + `-R`), `ssh-copy-id`, `systemctl` (service
state), `crontab` (stateful), `fail2ban-client` (bans derived from the seeded
log), `netplan apply`, `uptime`, `free`. `curl`/`wget` now serve localhost
(only when nginx runs, or through a tunnel) and https. `ping` resolves
`/etc/hosts` and IP literals, with `-c`; the prompt reflects `hostnamectl`
renames live (`tako@homelab`). New win-check kinds: `fwEnabled`, `fwRule`,
`hostnameIs`, `serviceActive`, `cronHas`; new badge `homelab-ready`; levels 8–9
(🏠 Homelab Hero, 🗼 Lighthouse Keeper) cap the XP ladder.

## 4 · Mission types (one example each)

- **Guided** — follow the quest log, one step at a time, instant checkmarks.
  *Example: Mission 1's "make a directory called dojo" → green check the moment
  the directory exists (any correct path counts — `mkdir dojo`, `mkdir ./dojo`,
  `mkdir /home/tako/dojo` all pass; checks read sandbox state, not strings).*
- **Puzzle** — a goal, no steps. *Example: " somewhere on this island hides a file
  containing today's password; find it and print its contents." Hints ladder applies.*
- **Scenario** — a story with a broken machine. *Example: "the island's lighthouse
  service crashed because a log filled the disk — find the giant file and remove
  it, then confirm the service can write again."* (SadServers energy, beginner-sized.)
- **Playground** — free terminal + suggested experiment quests for small XP.
  *Example: "make the shell say something with 4 different commands."*

Mix shifts guided-heavy early → puzzle/scenario-heavy later.

## 5 · Fun mechanics (all in v1, not bolted on later)

- **XP + Tako growth stages**: 🥚 Egg → 🐣 Hatchling → 🫧 Drifter → 🐙 Inkling →
  🐙 Emperor Tako → 🌟 Shell Sage → 🏆 Tako Incarnate (level-up celebration included).
- **Daily streak flame 🔥** — come back tomorrow, keep the fire.
- **Badges** (6 at slice: First Contact, Ask the Sensei, Tab Slasher, Man Page Monk,
  Untouchable = flawless run, On Fire = 3-day streak) + badge shelf on the map.
- **Island map with fog** — later chapters visible but locked; each finished mission
  lights the trail.
- **Easter eggs** for the curious (hidden dotfiles on the beach; more: `sl`, cowsay
  in chapter 7, "I exited vim" badge in chapter 4).
- **Boot sequence + MOTD** — every mission feels like logging into a real little machine.
- No punishment loops: hints cost nothing but pride-free progress; replaying a
  finished mission grants no double XP (all glory, though).

## 6 · The sandbox (sacred) — approach & why

**A tiny honest Linux, written in TypeScript, running entirely in the browser.**

- Real shell grammar: pipes, redirects (`> >> < 2>`), globs, quotes, `$VAR`,
  `$(cmd)`, `$((math))`, `&&`/`||`/`;`, `&` jobs, if/for/while — plus 45+
  commands (`ls -la`, `cat`, `grep -inr`, `chmod 755`, `man`, …) with **honest
  bash-style error messages**. Scripts written in-mission run for real in the VM.
- A real permission model (user/group/other, rwx, root bypass via `sudo`) —
  `/root` is genuinely off-limits for tako, and that's a lesson, not a fake wall.
- **Safety by construction:** the VM is plain data in your tab. Nothing a learner
  types can touch the host, the network, or anyone else. `rm -rf /` is defanged
  with a friendly message; reset is one click and instant.
- **What's simulated, honestly:** apt talks to a fake repo, the network is a fake
  internet, the kernel story is fiction. Everything the curriculum teaches about
  *behavior* (flags, exit codes, permissions, pipes) is real in the VM.
- **Persistence:** after every command the sandbox is snapshotted (JSON) alongside
  progress → close the tab mid-mission, come back exactly where you were. Local
  storage only, export/import save file included — no account, no vendor lock.
- **Upgrade seam:** the engine speaks to a `LinuxHost`-shaped API (fs + shell
  session). If we ever want a *real* kernel (WASM Linux), missions and game
  layers don't change — only the host implementation does. Not built, just kept possible.

## 7 · Content / engine split (so Linux isn't the last subject)

Missions, chapters, hints, and win-checks are **pure data** (`src/content/`) with a
documented shape (`content/types.ts`). The engine never imports mission ids; the
game layer never hardcodes chapter names. A future subject = a new content pack
(+ maybe new host capabilities), not a rewrite.

## 8 · Money & keys

No paywalls, no accounts, no third-party APIs, no keys — ever, for the core
learning experience. The app runs offline after first load.

## 9 · Milestones & what I need from you

- [x] **M1 — this doc** → **your approval** (or edits: arc order, chapter scope, tone, name)
- [x] **M2 — vertical slice** (Mission 1 end-to-end) → **your playtest**
- [ ] **M3 — full Chapter 1** (5 missions, polished) — starts only after you've played M2
- [ ] **M4 — chapters 2–8**, chapter by chapter, you play each

**Open questions for you (answer in one line each):**
1. Name "TakoShell" — keep, or rename? (tagline: "Learn Linux by doing it")
2. Arc order OK? (e.g. swap Editors Guild before Pipes & Greps if you prefer)
3. Tone: currently playful-with-a-sensei-penguin. More game-y? More serious?
