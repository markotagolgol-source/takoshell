// ---------------------------------------------------------------------------
// ch04.ts — Chapter 4: The Editors Guild (3 missions)
// ---------------------------------------------------------------------------

import { Chapter } from './types'
import { all, g } from './guide'

const CHAPTER_4: Chapter = {
  id: 'ch4',
  title: 'The Editors Guild',
  emoji: '✒️',
  blurb: 'nano for the merciful, vim for the legendary (and how to exit it).',
  missions: [
    {
      id: 'ch4.m1',
      chapterId: 'ch4',
      type: 'guided',
      title: 'nano First Draft',
      emoji: '📝',
      xp: 65,
      briefing: [
        'Config files do not edit themselves. nano is the gentle editor: it is already open-feeling, and its shortcuts are printed at the bottom of the screen. The ^ symbol means Ctrl.',
        'Cheat sheet: arrows move · Ctrl+O then Enter saves · Ctrl+X exits · Ctrl+K cuts the current line.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Open (and create) your todo file. Type:',
          cmd: 'nano todo.txt',
          teach:
            'nano FILE opens the file for editing — if it does not exist, nano creates it when you save. You are now INSIDE the editor: notice the shortcut list at the bottom of the screen.',
          expect: 'a full-screen editor titled "GNU nano (TakoShell edition) — todo.txt"',
          note: 'This is a real editor view now — the mission checklist is still on the left.',
          check: { kind: 'cmdRan', pattern: '^nano\\s+todo\\.txt\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Type this line, then save and exit:  Ctrl+O, Enter, Ctrl+X',
          cmd: 'learn the shell (type this inside nano)',
          teach:
            'Ctrl+O = Write Out (save), then Enter confirms the filename. Ctrl+X exits. If nano asks "Save modified buffer?", Y means yes, N means no. That is 95% of nano.',
          expect: 'back at the shell prompt — todo.txt now contains your line',
          note: 'In real nano the shortcut list says ^O and ^X — the ^ means Ctrl.',
          check: all(
            { kind: 'fileExists', path: '/home/tako/todo.txt' },
            { kind: 'fileContains', path: '/home/tako/todo.txt', pattern: 'learn the shell' },
          ),
        }),
        g({
          id: 's3',
          text: 'Prove the file is really there. Type:',
          cmd: 'cat todo.txt',
          teach:
            'The sysadmin reflex: after editing a file, LOOK at it. Trust nothing, verify everything. cat is your quickest proof.',
          expect: 'learn the shell',
          check: all(
            { kind: 'cmdRan', pattern: '^cat\\s+todo\\.txt\\s*$' },
            { kind: 'outputMatches', pattern: 'learn the shell' },
          ),
        }),
      ],
    },
    {
      id: 'ch4.m2',
      chapterId: 'ch4',
      type: 'guided',
      title: 'vim Survival',
      emoji: '🗡️',
      xp: 75,
      briefing: [
        'vim is on every server on Earth. It is modal: NORMAL mode is for commands, INSERT mode (press i) is for typing. Generations have panicked here — with this mission you will not.',
        'Your escape route, memorize it: i to type · Esc to stop · :wq to save & quit · :q! to bail out without saving.',
      ],
      steps: [
        g({
          id: 's1',
          text: 'Open the haiku file. Type:',
          cmd: 'vim haiku.txt',
          teach:
            'vim FILE opens in NORMAL mode. You CANNOT type yet — vim thinks you want commands. The bottom bar shows -- NORMAL -- and the survival hints.',
          expect: 'a full-screen editor with line numbers and -- NORMAL -- at the bottom',
          check: { kind: 'cmdRan', pattern: '^vim\\s+haiku\\.txt\\s*$' },
        }),
        g({
          id: 's2',
          text: 'Inside vim: press i, type a haiku line (any words), then Esc, then :wq and Enter.',
          cmd: 'i + type + Esc + :wq (do this inside vim)',
          teach:
            'i switches to INSERT (-- INSERT -- appears). Type freely. Esc returns to NORMAL. :wq opens the command line: w = write (save), q = quit. You have now survived vim — badge-worthy.',
          expect: 'back at the shell prompt — haiku.txt contains your line',
          note: 'If anything ever feels wrong in vim: Esc, then :q! and Enter. You are free.',
          check: all(
            { kind: 'fileExists', path: '/home/tako/haiku.txt' },
            { kind: 'fileContains', path: '/home/tako/haiku.txt', pattern: '\\S' },
          ),
        }),
        g({
          id: 's3',
          text: 'Admire your haiku from the outside. Type:',
          cmd: 'cat haiku.txt',
          teach:
            'Editors save to plain files — nothing magic inside. cat reads it like any other file. This is why vim skills transfer to every server you will ever touch.',
          expect: 'your haiku line',
          check: { kind: 'cmdRan', pattern: '^cat\\s+haiku\\.txt\\s*$' },
        }),
      ],
    },
    {
      id: 'ch4.m3',
      chapterId: 'ch4',
      type: 'puzzle',
      title: 'Emergency Exit',
      emoji: '🚪',
      xp: 90,
      story: [
        'An intern "temporarily" used big_config.txt as a scratchpad. The island config is now garbage with ONE real setting buried inside: keep-me.',
        'The website will not start until the file contains the real setting and none of the garbage.',
      ],
      briefing: [
        'YOUR GOAL: ~/big_config.txt must contain "keep-me" and none of the "garbage" lines.',
        'Use nano: Ctrl+K cuts (deletes) the whole line under the cursor — that is the fast way to strip garbage lines.',
      ],
      seed: {
        'big_config.txt': [
          'garbage: asdasd',
          'keep-me',
          'garbage: todo fix later',
          'garbage: 192.168.0.1',
          'garbage: wubwubwub',
        ].join('\n'),
      },
      goal: {
        text: 'big_config.txt keeps "keep-me" and loses every "garbage" line.',
        check: all(
          { kind: 'fileContains', path: '/home/tako/big_config.txt', pattern: 'keep-me' },
          { kind: 'fileNotContains', path: '/home/tako/big_config.txt', pattern: 'garbage' },
        ),
        hints: {
          idea: 'nano big_config.txt — put the cursor on a garbage line and cut it.',
          tool: 'Ctrl+K cuts the current line; repeat on each garbage line; then Ctrl+O, Enter, Ctrl+X.',
          example: 'nano big_config.txt → Ctrl+K ×4 → Ctrl+O, Enter → Ctrl+X → cat big_config.txt',
          solution: 'nano big_config.txt (Ctrl+K the garbage lines), save, exit. Or: sed -i "/garbage/d" big_config.txt',
        },
      },
    },
  ],
}

export { CHAPTER_4 }
