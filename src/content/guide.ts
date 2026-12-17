// ---------------------------------------------------------------------------
// guide.ts — small authoring helpers for guided steps. Content-side only;
// keeps chapter files readable and guarantees the hint ladder default.
// ---------------------------------------------------------------------------

import { Check, HintLadder, Step } from './types'

export interface GStepOpts {
  id: string
  text: string
  cmd: string
  teach: string
  expect?: string
  note?: string
  check: Check
  hints?: HintLadder
}

/** A teach-first guided step: shows the command, explains it, expects output. */
export const g = (o: GStepOpts): Step => ({
  id: o.id,
  text: o.text,
  command: o.cmd,
  teach: o.teach,
  expect: o.expect,
  note: o.note,
  check: o.check,
  hints:
    o.hints ?? {
      idea: 'Type the command shown in the box, exactly as written.',
      tool: `The command is: ${o.cmd.split(' ')[0]}`,
      example: `Type: ${o.cmd}   then press Enter`,
      solution: o.cmd,
    },
})

export const all = (...checks: Check[]): Check => ({ kind: 'allOf', checks })
