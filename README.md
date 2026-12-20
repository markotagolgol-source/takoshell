# TakoShell 🐙

**Learn Linux by doing it** — a free, hands-on, game-like Linux adventure that
runs entirely in your browser. You are **Tako**, a curious octopus washed
ashore on Shell Island: type real commands in a safe sandboxed terminal, beat
missions, earn XP, keep a streak. No account, no install, no paywall.

> Status: **full arc shipped** — all 8 chapters (35 missions) playable:
> First Contact → Files & Finds → Pipes & Greps → Editors Guild (nano & vim) →
> Who Goes There (permissions) → Process Hunt → Packets & Packages (apt,
> network) → ScriptCraft (final boss). Chapters unlock in sequence.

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
npm test             # 77 tests (engine: parser, fs, pipes, permissions, scripts + full-arc)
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
                shell.ts (executor+expansion), commands.ts (45+ commands),
                interactive.ts (prompt/editing/completion/pager), manpages.ts, basefs.ts
src/game/       save.ts (localStorage persistence), progression.ts (XP/levels/badges),
                checker.ts (mission win-checks), GameContext.tsx (state + rewards)
src/content/    types.ts (content format — pure data), ch01.ts (Chapter 1), registry.ts
src/ui/         Intro / Map / Mission screens, Terminal (xterm), overlays, settings
tests/          engine behavior tests
docs/           DESIGN.md (curriculum + mechanics, awaiting approval), evidence/
```

**Adding missions = adding data in `src/content/`** — the engine never hardcodes
mission ids. Content authoring rules live at the top of `src/content/types.ts`.

## How your progress is stored

Everything (XP, streak, badges, mission progress, and a snapshot of your sandbox)
lives in your browser's localStorage under `takoshell.save.v1`. Settings ⚙️ → export
it as text, import it on another machine. Clearing browser data clears the save
(export first if you care).

## Engineering notes

- Stack: TypeScript + React + Vite, xterm.js as the terminal view; the Linux
  itself is a purpose-built in-browser VM (`src/engine/`) — see DESIGN.md §6 for
  the safety/persistence/upgrade-seam rationale.
- The dev server exposes `window.__shellfu.feed(text)` for E2E automation; it is
  statically stripped from production builds.
- Known non-goals in the slice: nano/vim (chapter 4), apt/network sim (chapter 7),
  process table beyond sleep/jobs (chapter 6).
