// ---------------------------------------------------------------------------
// glossary.ts — the explanation layer. DESIGN.md Law 4: "every term gets one
// plain line where it first appears." Each entry is ONE friendly line by
// default; `more` holds the structured depth (tapped on request, never
// front-loaded). parseTerms() finds these terms inside plain step strings, so
// one entry lights up everywhere the term appears — no per-mission authoring.
// ---------------------------------------------------------------------------

export interface GlossaryTerm {
  /** unique id — what ALIASES point at and testids use */
  id: string
  /** card title, e.g. 'chmod' or 'permission numbers' */
  label: string
  /** THE plain-English line (Law 4). One sentence, no walls. */
  one: string
  /** one mini example line, shown as a chip */
  example?: string
  /** 'tell me more' bullets — the full breakdown, on request only */
  more?: string[]
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    id: 'chmod',
    label: 'chmod — change mode',
    one: 'chmod sets WHO can read, write, or run a file: change mode.',
    example: 'chmod 600 secret.txt → only you can read and write it',
    more: [
      'The number is three digits: one for the OWNER, one for the GROUP, one for EVERYONE ELSE.',
      'Each digit is a sum: 4 = read (r), 2 = write (w), 1 = execute (x).',
      'So 6 = 4+2 = read+write (rw-), and 7 = 4+2+1 = full access (rwx).',
      'Common on real servers: 600 private files, 644 regular files, 755 scripts and folders, 777 party mode (avoid).',
    ],
  },
  {
    id: 'modes',
    label: 'permission numbers (600 · 644 · 755 · 777)',
    one: 'A permission number: digit one for the OWNER, digit two for the GROUP, digit three for EVERYONE ELSE.',
    example: '600 → rw- --- --- → you read+write, nobody else',
    more: [
      'Digit math: 4 = read (r), 2 = write (w), 1 = execute (x) — add them up.',
      '6 = read+write (rw-), 5 = read+execute (r-x), 7 = everything (rwx), 0 = nothing (---).',
      'ls -l shows the same idea as nine signs: rwx r-x --- — three signs per crowd.',
      'Real-world defaults: private keys 600, normal files 644, scripts/folders 755.',
    ],
  },
  {
    id: 'longformat',
    label: '-l — long format',
    one: '-l makes ls print the DETAILS of each file instead of just the name.',
    example: '-rw------- 1 tako tako 43 Dec 20 22:57 secret.txt',
    more: [
      'One line, left to right: permission signs, hard-link count, owner, group, size in bytes, last-modified date, name.',
      'The first sign is the type: - a regular file, d a directory.',
      'The nine permission signs are three trios: owner, group, others.',
    ],
  },
  {
    id: 'dotfiles',
    label: '-a — all (hidden files)',
    one: '-a makes ls show hidden files too — the ones whose names start with a dot.',
    example: 'ls -a → .  ..  .hidden_treasure  notes.txt',
    more: [
      'Dot-files are usually config or state: .bashrc, .gitignore, .ssh.',
      '. is the current folder, .. is the parent — they are always "there".',
    ],
  },
  {
    id: 'pipe',
    label: '| — the pipe',
    one: 'The pipe feeds one command’s output straight into the next command’s input.',
    example: 'sort log.txt | uniq | wc -l',
    more: [
      'Read it left to right: "…then hand THAT to the next tool".',
      'Chain as many as you like — small tools stacked into one machine.',
      'Classic combo: ps aux | grep nginx finds one process in a crowd.',
    ],
  },
  {
    id: 'redirect',
    label: '> and >> — redirect',
    one: '> writes a command’s output INTO a file (replaces it); >> appends to the end instead.',
    example: 'sort log.txt | uniq | wc -l > count.txt',
    more: [
      '> overwrites without asking — aim it at good files carefully.',
      '>> grows the file: echo "done" >> checklist.txt.',
      'Nothing on screen after >? That is the point — the output went into the file.',
    ],
  },
  {
    id: 'tilde',
    label: '~ — your home',
    one: '~ is shorthand for your home directory (/home/tako).',
    example: 'cat ~/log.txt = cat /home/tako/log.txt',
    more: ['It works mid-path too: ~/Documents/notes.txt.', 'cd with no destination also jumps home.'],
  },
  {
    id: 'dotslash',
    label: './ — right here',
    one: './ means "right here": ./name.sh runs the script that lives in THIS folder.',
    example: 'chmod +x greet.sh && ./greet.sh',
    more: [
      'The shell does not search the current folder for programs — ./ points at "this one, here".',
      'In paths, ./ just means the current directory: ./notes/todo.txt.',
    ],
  },
  {
    id: 'exitcode',
    label: '$? — the exit code',
    one: '$? holds the LAST command’s exit code: 0 = success, anything else = it failed somehow.',
    example: 'ls /nope; echo $? → 2',
    more: ['0 is the Unix thumbs-up; other numbers name the failure (2, 127 = not found…).', 'Scripts read it to decide what happens next.'],
  },
  {
    id: 'andthen',
    label: '&& — only if it worked',
    one: '&& runs the next command ONLY if the previous one succeeded.',
    example: 'mkdir dojo && cd dojo',
    more: ['A failed first half stops the chain — that is the safety feature.', 'Its opposite, ||, runs only when the first command FAILS.'],
  },
  {
    id: 'sudo',
    label: 'sudo — superuser do',
    one: 'sudo runs ONE command with admin (root) powers.',
    example: 'sudo apt install cowsay',
    more: [
      'Your account is in the sudo group (id shows it) — that membership IS the permission.',
      'Power comes with aim: sudo rm can delete anything, so read before Enter.',
    ],
  },
  {
    id: 'grep',
    label: 'grep — search text',
    one: 'grep prints only the lines that match what you are looking for.',
    example: 'grep ERROR app.log',
    more: ['-i ignores case, -n numbers the lines, -c just counts matches.', 'It shines mid-pipe: ps aux | grep nginx.'],
  },
  {
    id: 'ps',
    label: 'ps — process list',
    one: 'ps lists running programs; ps aux shows EVERYONE’S, with CPU, memory and PIDs.',
    example: 'ps aux | grep nginx',
    more: ['PID = process id — you need it to kill anything.', 'For the live, breathing view use top (q quits).'],
  },
  {
    id: 'kill',
    label: 'kill — end a process',
    one: 'kill ends a process by its PID — it sends a signal, not a punch.',
    example: 'kill 666',
    more: ['Default is a polite "please stop" (SIGTERM); kill -9 forces (SIGKILL).', 'Your own background jobs take %1-style numbers: kill %1.'],
  },
  {
    id: 'apt',
    label: 'apt — package manager',
    one: 'apt installs, updates and removes software from trusted archives.',
    example: 'sudo apt install cowsay',
    more: ['apt update refreshes the catalog first; apt upgrade upgrades what you already have.', 'Browsing: apt search cowsay.'],
  },
  {
    id: 'nano',
    label: 'nano — the gentle editor',
    one: 'nano is the friendly terminal editor: type, Ctrl+O saves, Ctrl+X exits.',
    example: 'nano todo.txt',
    more: ['Shortcuts sit at the bottom of the screen — the ^ means Ctrl.', 'Ctrl+K cuts the whole line under the cursor; Ctrl+U pastes it back.'],
  },
  {
    id: 'vim',
    label: 'vim — the modal one',
    one: 'vim is the editor on every server: it opens in NORMAL mode, i starts typing, Esc stops, :wq saves and quits.',
    example: 'vim haiku.txt → i → type → Esc → :wq',
    more: [':wq = write + quit; :q! = bail out without saving.', 'Feeling lost? Esc is the panic button — everything resets from NORMAL.'],
  },
  {
    id: 'curl',
    label: 'curl — fetch a URL',
    one: 'curl fetches a URL and prints the response right in the terminal.',
    example: 'curl http://takoshell.io',
    more: ['-O saves the body to a file; -I shows only the headers.', 'wget is its download-focused sibling.'],
  },
  {
    id: 'man',
    label: 'man — the manual',
    one: 'man opens a command’s manual page — the built-in encyclopedia.',
    example: 'man ls',
    more: ['Arrows scroll, q quits.', 'Almost everything has a page — man chmod explains the numbers too.'],
  },
  {
    id: 'echo',
    label: 'echo — print',
    one: 'echo prints text back out — the hello-world of the shell.',
    example: 'echo $HOME',
    more: ['$VARIABLE names are replaced by their value first.', 'Piping echo into files is how scripts write one-liners.'],
  },
]

// ---------------------------------------------------------------------------
// aliases — the literal tokens the matcher recognizes inside step strings.
// Guards are applied in parseTerms (see tokenGuard) so '600' never fires
// inside '1004' and '|' never fires inside '||'.
// ---------------------------------------------------------------------------

export const ALIASES: Record<string, string> = {
  chmod: 'chmod',
  '600': 'modes',
  '644': 'modes',
  '755': 'modes',
  '777': 'modes',
  '-rw-------': 'modes',
  '-rw-r--r--': 'modes',
  rwx: 'modes',
  '-l': 'longformat',
  '-a': 'dotfiles',
  '|': 'pipe',
  '>': 'redirect',
  '>>': 'redirect',
  '~': 'tilde',
  './': 'dotslash',
  '$?': 'exitcode',
  '&&': 'andthen',
  sudo: 'sudo',
  grep: 'grep',
  ps: 'ps',
  kill: 'kill',
  apt: 'apt',
  nano: 'nano',
  vim: 'vim',
  curl: 'curl',
  man: 'man',
  echo: 'echo',
}

export interface TermHit {
  t: string
  /** the literal text that matched (rendered as-is, so the sentence stays intact) */
  lit: string
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

interface Guard {
  /** char classes the NEIGHBORING char must NOT be (string edges always pass) */
  pre: RegExp | null
  post: RegExp | null
}

/** boundary rule per token shape — symbol tokens get hand-picked guards so
 * `600` never fires inside `1004`, `|` never inside `||`, `>` never inside `->` */
function tokenGuard(lit: string): Guard {
  if (/^\d+$/.test(lit)) return { pre: /[0-9]/, post: /[0-9]/ }
  if (lit === './') return { pre: /[a-zA-Z0-9.]/, post: null }
  if (lit === '~') return { pre: /[a-zA-Z0-9~]/, post: null }
  if (lit === '$?') return { pre: /[a-zA-Z0-9$]/, post: null }
  if (lit === '&&') return { pre: /[a-zA-Z0-9&]/, post: /[&]/ }
  if (lit === '|') return { pre: /[a-zA-Z0-9>|]/, post: /[|>]/ }
  if (lit === '>' || lit === '>>') return { pre: /[a-zA-Z0-9>|.-]/, post: /[>]/ }
  if (lit === '-rw-------' || lit === '-rw-r--r--') return { pre: /[a-zA-Z0-9-]/, post: /[a-zA-Z0-9]/ }
  if (/^-/.test(lit)) return { pre: /[a-zA-Z0-9-]/, post: /[a-zA-Z0-9]/ }
  return { pre: /[a-zA-Z0-9]/, post: /[a-zA-Z0-9]/ } // plain words
}

function boundOk(guard: Guard, prev: string, next: string): boolean {
  if (guard.pre && prev !== '' && guard.pre.test(prev)) return false
  if (guard.post && next !== '' && guard.post.test(next)) return false
  return true
}

export interface AliasRule {
  lit: string
  id: string
  guard: Guard
}

/** longest-first so `>>` beats `>` and `-rw-------` beats shorter perms */
const RULES: AliasRule[] = Object.entries(ALIASES)
  .map(([lit, id]) => ({ lit, id, guard: tokenGuard(lit) }))
  .sort((a, b) => b.lit.length - a.lit.length)

const COMBINED = new RegExp(RULES.map((r) => escapeRe(r.lit)).join('|'), 'gi')

/** Split a plain string into segments: plain text (string) and term hits
 * ({t, lit}). Pure and side-effect free so it is unit-testable. */
export function parseTerms(text: string): Array<string | TermHit> {
  if (!text) return []
  const out: Array<string | TermHit> = []
  let last = 0
  COMBINED.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = COMBINED.exec(text))) {
    const lit = m[0]
    const rule = RULES.find((r) => r.lit.toLowerCase() === lit.toLowerCase())
    if (!rule) continue
    const prev = m.index > 0 ? text[m.index - 1] : ''
    const next = m.index + lit.length < text.length ? text[m.index + lit.length] : ''
    if (!boundOk(rule.guard, prev, next)) continue
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push({ t: rule.id, lit })
    last = m.index + lit.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** id → term lookup for the renderer */
export const GLOSSARY_INDEX: Record<string, GlossaryTerm> = Object.fromEntries(GLOSSARY.map((g) => [g.id, g]))
