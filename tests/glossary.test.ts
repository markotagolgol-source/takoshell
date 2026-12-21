// ---------------------------------------------------------------------------
// glossary.test.ts — the explanation layer: parseTerms finds the right terms
// in plain step strings WITHOUT false positives (the dangerous part), and the
// glossary data itself stays lawful (one line per term, aliases resolve).
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import { ALIASES, GLOSSARY, GLOSSARY_INDEX, parseTerms, TermHit } from '../src/content/glossary'

const hits = (text: string): TermHit[] => parseTerms(text).filter((p): p is TermHit => typeof p !== 'string')
const ids = (text: string): string[] => hits(text).map((h) => h.t)

describe('parseTerms finds the right terms', () => {
  it('the user-reported trio: chmod, 600, -l', () => {
    expect(ids('Lock your secret to yourself. chmod 600 secret.txt')).toEqual(['chmod', 'modes'])
    expect(ids('ls -l secret.txt and read the sign')).toEqual(['longformat'])
  })

  it('symbols: pipe, redirect, tilde, dotslash, $?, &&', () => {
    expect(ids('sort log.txt | uniq | wc -l > count.txt')).toEqual(['pipe', 'pipe', 'longformat', 'redirect'])
    expect(ids('cat ~/log.txt')).toEqual(['tilde'])
    expect(ids('+x greet.sh && ./greet.sh')).toEqual(['andthen', 'dotslash'])
    expect(ids('ls /nope; echo $?')).toEqual(['echo', 'exitcode'])
    expect(ids('echo "done" >> checklist.txt')).toEqual(['echo', 'redirect'])
  })

  it('600 never fires inside longer numbers (1004, 1600)', () => {
    expect(ids('groups=1000(tako),1004(sudo)')).toEqual(['sudo']) // no 'modes' inside 1000/1004
    expect(ids('room 1600')).toEqual([])
  })

  it('word boundaries: man inside many, ps inside caps do not match', () => {
    expect(ids('many many moons, a hardcore capstan')).toEqual([])
    expect(ids('the manual of the man')).toEqual(['man'])
  })

  it('symbols do not fire inside merged operators (-> , 2>, ||)', () => {
    expect(ids('a -> b')).toEqual([])
    expect(ids('cmd 2> err.txt')).toEqual([])
    // 'echo' is a real word in this sentence — but no redirect may fire on ||
    expect(ids('true || echo fallback')).toEqual(['echo'])
  })

  it('the permission string and rwx map to modes', () => {
    expect(ids('-rw------- 1 tako tako 43 Dec 20 22:57 secret.txt')).toEqual(['modes'])
    expect(ids('rwx r-x ---')).toEqual(['modes'])
  })

  it('plain text passes through untouched, fragments preserved exactly', () => {
    const text = 'Type the command shown in the box, exactly as written.'
    expect(parseTerms(text)).toEqual([text])
    const mixed = 'sort log.txt | uniq | wc -l > count.txt'
    const joined = parseTerms(mixed)
      .map((p) => (typeof p === 'string' ? p : p.lit))
      .join('')
    expect(joined).toBe(mixed)
  })
})

describe('glossary data is lawful', () => {
  it('every term has ONE plain line, tight and spoiler-free', () => {
    for (const g of GLOSSARY) {
      expect(g.one.length, `${g.id} one-liner too long`).toBeGreaterThan(10)
      expect(g.one.length, `${g.id} one-liner is a wall of text`).toBeLessThanOrEqual(220)
      if (g.more) {
        for (const line of g.more) expect(line.length, `${g.id} bullet too long`).toBeLessThanOrEqual(200)
      }
    }
  })

  it('ids are unique and every alias resolves to a real term', () => {
    const set = new Set(GLOSSARY.map((g) => g.id))
    expect(set.size).toBe(GLOSSARY.length)
    for (const target of Object.values(ALIASES)) expect(set.has(target), `alias → ${target}`).toBe(true)
  })

  it('the learner-reported confusions are all covered', () => {
    expect(GLOSSARY_INDEX.chmod).toBeDefined()
    expect(ALIASES['600']).toBe('modes')
    expect(ALIASES['-l']).toBe('longformat')
    expect(ALIASES['|']).toBe('pipe')
  })

  it('the matcher survives symbol soup without throwing', () => {
    expect(() => parseTerms('| > >> ~ ./ $? && 600 -l -a chmod')).not.toThrow()
    expect(ids('| > >> ~ ./ $? && 600 -l -a chmod')).toContain('pipe')
  })
})
