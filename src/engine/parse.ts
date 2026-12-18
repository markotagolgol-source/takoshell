// ---------------------------------------------------------------------------
// parse.ts — a bash-flavored shell grammar: subset chosen for the curriculum.
// Supports: simple commands, args, quotes ('"', ''), backslash escapes,
// $VAR ${VAR} $? $$, $(cmd), globs (expanded at exec), pipes |, redirects
// > >> < 2> 2>>, ; && ||, background &, and the keywords if/then/elif/else/fi,
// for/in/do/done, while. Divergence from bash: no word-splitting on unquoted
// expansions (a deliberate simplification that never bites beginners here).
// ---------------------------------------------------------------------------

export class ParseSyntaxError extends Error {}
export class ParseIncompleteError extends Error {}

export type Part =
  | { t: 'lit'; v: string }
  | { t: 'var'; name: string; def?: string }
  | { t: 'cmd'; ast: AstNode }
  | { t: 'arith'; expr: string }

export interface Word {
  parts: Part[]
  /** every character was inside quotes → no glob expansion */
  quotedAll: boolean
  /** at least one quote was used → survives as empty arg if result is '' */
  hadQuotes: boolean
}

export interface Redirect {
  fd: number // 0 = stdin (<), 1 = stdout (> >>), 2 = stderr (2> 2>>)
  op: '>' | '>>' | '<'
  target: Word
}

export interface SimpleCmd {
  type: 'simple'
  assigns: { name: string; value: Word }[]
  words: Word[]
  redirects: Redirect[]
  bg: boolean
}

export interface IfCmd {
  type: 'if'
  cond: AstNode
  then: AstNode
  elifs: { cond: AstNode; then: AstNode }[]
  elseAst: AstNode | null
}

export interface ForCmd {
  type: 'for'
  varName: string
  items: Word[]
  body: AstNode
}

export interface WhileCmd {
  type: 'while'
  cond: AstNode
  body: AstNode
}

export interface PipelineCmd {
  type: 'pipeline'
  cmds: (SimpleCmd | IfCmd | ForCmd | WhileCmd)[]
}

export interface AndOrCmd {
  type: 'andor'
  op: '&&' | '||'
  left: AstNode
  right: AstNode
}

export interface ListNode {
  type: 'list'
  items: AstNode[] // each item may carry its own bg flag inside a wrapper
}

export type AstNode =
  | SimpleCmd
  | IfCmd
  | ForCmd
  | WhileCmd
  | PipelineCmd
  | AndOrCmd
  | ListNode
  | { type: 'bg'; inner: AstNode }

// ---- lexer ----------------------------------------------------------------

type Tok =
  | { t: 'word'; word: Word }
  | { t: 'op'; v: '|' | ';' | '&&' | '||' | '&' | '>' | '>>' | '<' | '2>' | '2>>' | '\n' }
  | { t: 'eof' }

function isVarStart(ch: string): boolean {
  return /[A-Za-z_?#$!0-9@*]/.test(ch)
}

export function tokenize(src: string): Tok[] {
  const toks: Tok[] = []
  let i = 0

  const pushWord = (word: Word) => {
    if (word.parts.length > 0 || word.hadQuotes) toks.push({ t: 'word', word })
  }

  while (i < src.length) {
    const ch = src[i]

    if (ch === ' ' || ch === '\t') {
      i++
      continue
    }

    if (ch === '\n') {
      toks.push({ t: 'op', v: '\n' })
      i++
      continue
    }

    if (ch === '|') {
      if (src[i + 1] === '|') {
        toks.push({ t: 'op', v: '||' })
        i += 2
      } else {
        toks.push({ t: 'op', v: '|' })
        i++
      }
      continue
    }
    if (ch === '&') {
      if (src[i + 1] === '&') {
        toks.push({ t: 'op', v: '&&' })
        i += 2
      } else {
        toks.push({ t: 'op', v: '&' })
        i++
      }
      continue
    }
    if (ch === ';') {
      toks.push({ t: 'op', v: ';' })
      i++
      continue
    }
    if (ch === '2' && src[i + 1] === '>') {
      i++ // consume '2'; `2>` / `2>>` redirect stderr
      if (src[i + 1] === '>') {
        toks.push({ t: 'op', v: '2>>' })
        i += 2
      } else {
        toks.push({ t: 'op', v: '2>' })
        i++
      }
      continue
    }
    if (ch === '>') {
      if (src[i + 1] === '>') {
        toks.push({ t: 'op', v: '>>' })
        i += 2
      } else {
        toks.push({ t: 'op', v: '>' })
        i++
      }
      continue
    }
    if (ch === '<') {
      toks.push({ t: 'op', v: '<' })
      i++
      continue
    }

    // word
    const word: Word = { parts: [], quotedAll: true, hadQuotes: false }
    let anyUnquoted = false
    let lit = ''
    const flushLit = () => {
      if (lit) {
        word.parts.push({ t: 'lit', v: lit })
        lit = ''
      }
    }
    while (i < src.length) {
      const c = src[i]
      if (c === ' ' || c === '\t' || c === '\n' || '|;&<>'.includes(c)) break
      if (c === "'") {
        flushLit()
        word.hadQuotes = true
        const close = src.indexOf("'", i + 1)
        if (close === -1) throw new ParseIncompleteError('unterminated single quote')
        const v = src.slice(i + 1, close)
        if (v) word.parts.push({ t: 'lit', v })
        i = close + 1
      } else if (c === '"') {
        flushLit()
        word.hadQuotes = true
        i++
        let buf = ''
        while (i < src.length && src[i] !== '"') {
          const d = src[i]
          if (d === '\\' && '"\\$`'.includes(src[i + 1] ?? '')) {
            buf += src[i + 1]
            i += 2
          } else if (d === '$') {
            if (buf) {
              word.parts.push({ t: 'lit', v: buf })
              buf = ''
            }
            const { part, next } = readVar(src, i)
            word.parts.push(part)
            anyUnquoted = true
            i = next
          } else {
            buf += d
            i++
          }
        }
        if (i >= src.length) throw new ParseIncompleteError('unterminated double quote')
        i++ // closing "
        if (buf) word.parts.push({ t: 'lit', v: buf })
      } else if (c === '\\') {
        if (i + 1 >= src.length) throw new ParseIncompleteError('trailing backslash')
        if (src[i + 1] === '\n') {
          i += 2 // line continuation
          continue
        }
        lit += src[i + 1]
        anyUnquoted = true
        i += 2
      } else if (c === '$') {
        flushLit()
        anyUnquoted = true
        const { part, next } = readVar(src, i)
        word.parts.push(part)
        i = next
      } else {
        lit += c
        anyUnquoted = true
        i++
      }
    }
    flushLit()
    word.quotedAll = !anyUnquoted
    pushWord(word)
  }

  toks.push({ t: 'eof' })
  return toks
}

function readVar(src: string, i: number): { part: Part; next: number } {
  // src[i] === '$'
  const c = src[i + 1]
  if (c === undefined) return { part: { t: 'lit', v: '$' }, next: i + 1 }
  if (c === '(') {
    // arithmetic $(( … )) vs command substitution $( … )
    if (src[i + 2] === '(') {
      let depth = 2
      let j = i + 3
      while (j < src.length) {
        if (src[j] === '(') depth++
        else if (src[j] === ')') {
          depth--
          if (depth === 0) {
            j++
            break
          }
        }
        j++
      }
      if (depth > 0) throw new ParseIncompleteError('unterminated $((')
      const inner = src.slice(i + 3, j - 2)
      return { part: { t: 'arith', expr: inner }, next: j }
    }
    // command substitution — find matching paren (counts nested)
    let depth = 1
    let j = i + 2
    while (j < src.length && depth > 0) {
      if (src[j] === '(') depth++
      else if (src[j] === ')') depth--
      j++
    }
    if (depth > 0) throw new ParseIncompleteError('unterminated $(')
    const inner = src.slice(i + 2, j - 1)
    return { part: { t: 'cmd', ast: parse(inner) }, next: j }
  }
  if (c === '{') {
    const close = src.indexOf('}', i + 2)
    if (close === -1) throw new ParseIncompleteError('unterminated ${')
    const content = src.slice(i + 2, close)
    const defIdx = content.indexOf(':-')
    if (defIdx >= 0) {
      return {
        part: { t: 'var', name: content.slice(0, defIdx), def: content.slice(defIdx + 2) },
        next: close + 1,
      }
    }
    return { part: { t: 'var', name: content }, next: close + 1 }
  }
  if (/[?#$!@*0-9]/.test(c)) return { part: { t: 'var', name: c }, next: i + 2 }
  let j = i + 1
  while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++
  const name = src.slice(i + 1, j)
  if (!name) return { part: { t: 'lit', v: '$' }, next: i + 1 }
  return { part: { t: 'var', name }, next: j }
}

// ---- parser ---------------------------------------------------------------

const KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'fi', 'for', 'while', 'do', 'done', 'in'])

class Parser {
  toks: Tok[]
  pos = 0

  constructor(toks: Tok[]) {
    this.toks = toks
  }

  peek(): Tok {
    return this.toks[this.pos]
  }

  next(): Tok {
    return this.toks[this.pos++]
  }

  /** Word token's literal text if it is a plain unquoted all-literal word. */
  bareWord(tok: Tok): string | null {
    if (tok.t !== 'word') return null
    const w = tok.word
    if (w.parts.length === 0) return ''
    if (w.parts.every((p) => p.t === 'lit')) return w.parts.map((p) => (p as { v: string }).v).join('')
    return null
  }

  keywordAtCommandPos(): string | null {
    const tok = this.peek()
    const b = this.bareWord(tok)
    if (b !== null && KEYWORDS.has(b)) return b
    return null
  }

  expectKeyword(kw: string): void {
    const tok = this.next()
    const b = this.bareWord(tok)
    if (b !== kw) {
      if (tok.t === 'eof') throw new ParseIncompleteError(`expected '${kw}'`)
      throw new ParseSyntaxError(`expected '${kw}'`)
    }
  }

  /** Skip separators (newlines and ;) between list elements. */
  skipSeps() {
    for (;;) {
      const t = this.peek()
      if (t.t === 'op' && (t.v === '\n' || t.v === ';')) this.next()
      else break
    }
  }

  atSep(): boolean {
    const t = this.peek()
    return t.t === 'op' && (t.v === '\n' || t.v === ';')
  }

  parseList(stop?: Set<string>): AstNode {
    const items: AstNode[] = []
    this.skipSeps()
    for (;;) {
      if (this.peek().t === 'eof') break
      const kw = this.keywordAtCommandPos()
      if (stop && kw && stop.has(kw)) break
      // a terminator keyword where no block is open = bash syntax error
      if (kw && ['fi', 'then', 'done', 'else', 'elif'].includes(kw)) {
        throw new ParseSyntaxError(`syntax error near unexpected token '${kw}'`)
      }
      if (this.peek().t === 'op' && (this.peek() as any).v === ';') {
        this.next()
        continue
      }
      items.push(this.parseAndOr())
      const t = this.peek()
      if (t.t === 'op' && (t.v === '\n' || t.v === ';')) {
        this.next()
        this.skipSeps()
        continue
      }
      if (this.peek().t === 'eof') break
      if (stop && this.keywordAtCommandPos() && stop.has(this.keywordAtCommandPos()!)) break
      const bad = this.peek()
      if (bad.t === 'op')
        throw new ParseSyntaxError(`syntax error near unexpected token '${bad.v}'`)
      if (this.peek().t === 'word') {
        const b = this.bareWord(this.peek())
        if (b && KEYWORDS.has(b))
          throw new ParseSyntaxError(`syntax error near unexpected token '${b}'`)
        throw new ParseSyntaxError(`syntax error near '${b ?? 'token'}'`)
      }
      break
    }
    if (items.length === 0) {
      if (this.peek().t === 'eof') throw new ParseIncompleteError('empty input')
    }
    return items.length === 1 ? items[0] : { type: 'list', items }
  }

  parseAndOr(): AstNode {
    let left = this.parsePipeline()
    for (;;) {
      const t = this.peek()
      if (t.t === 'op' && (t.v === '&&' || t.v === '||')) {
        this.next()
        this.skipSeps() // `cmd &&\n cmd2` is legal bash
        const right = this.parsePipeline()
        left = { type: 'andor', op: t.v as '&&' | '||', left, right }
      } else break
    }
    return left
  }

  parsePipeline(): AstNode {
    const first = this.parseCommand()
    const cmds: (SimpleCmd | IfCmd | ForCmd | WhileCmd)[] = []
    const firstCmd = first as SimpleCmd | IfCmd | ForCmd | WhileCmd
    cmds.push(firstCmd)
    while (this.peek().t === 'op' && (this.peek() as any).v === '|') {
      this.next()
      this.skipSeps()
      cmds.push(this.parseCommand() as SimpleCmd | IfCmd | ForCmd | WhileCmd)
    }
    if (cmds.length === 1) return first
    return { type: 'pipeline', cmds }
  }

  parseCommand(): SimpleCmd | IfCmd | ForCmd | WhileCmd {
    const kw = this.keywordAtCommandPos()
    if (kw === 'if') return this.parseIf()
    if (kw === 'for') return this.parseFor()
    if (kw === 'while') return this.parseWhile()

    const assigns: { name: string; value: Word }[] = []
    const words: Word[] = []
    const redirects: Redirect[] = []
    let bg = false

    for (;;) {
      const t = this.peek()
      if (t.t === 'eof') break
      if (t.t === 'op') {
        const v = t.v
        if (v === '>') {
          this.next()
          redirects.push({ fd: 1, op: '>', target: this.expectWord('redirect target') })
          continue
        }
        if (v === '>>') {
          this.next()
          redirects.push({ fd: 1, op: '>>', target: this.expectWord('redirect target') })
          continue
        }
        if (v === '<') {
          this.next()
          redirects.push({ fd: 0, op: '<', target: this.expectWord('redirect target') })
          continue
        }
        if (v === '2>') {
          this.next()
          redirects.push({ fd: 2, op: '>', target: this.expectWord('redirect target') })
          continue
        }
        if (v === '2>>') {
          this.next()
          redirects.push({ fd: 2, op: '>>', target: this.expectWord('redirect target') })
          continue
        }
        if (v === '&') {
          this.next()
          bg = true
          break
        }
        break // '|' ';' '&&' '||' '\n' end the command
      }
      // word
      const w = (this.next() as { t: 'word'; word: Word }).word
      // assignment detection: NAME=... (works with expansions too, e.g. X=$(cmd))
      if (words.length === 0) {
        const p0 = w.parts[0]
        if (p0 && p0.t === 'lit') {
          const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(p0.v)
          if (m) {
            assigns.push({
              name: m[1],
              value: {
                parts: [{ t: 'lit', v: m[2] }, ...w.parts.slice(1)],
                quotedAll: w.quotedAll,
                hadQuotes: w.hadQuotes,
              },
            })
            continue
          }
        }
      }
      words.push(w)
    }
    void redirects
    if (words.length === 0 && assigns.length === 0 && redirects.length === 0 && !bg) {
      throw new ParseSyntaxError('expected a command')
    }
    return { type: 'simple', assigns, words, redirects, bg }
  }

  expectWord(what: string): Word {
    const t = this.next()
    if (t.t === 'word') return t.word
    if (t.t === 'eof') throw new ParseIncompleteError(`expected ${what}`)
    throw new ParseSyntaxError(`expected ${what}`)
  }

  /** Parse a sub-list terminated by one of the stop keywords (consumes the stop word). */
  parseBody(stop: string): AstNode {
    const node = this.parseList(new Set([stop]))
    if (this.atSep()) this.next()
    this.expectKeyword(stop)
    return node
  }

  parseIf(): IfCmd {
    this.expectKeyword('if')
    const cond = this.parseList(new Set(['then']))
    if (this.atSep()) this.next()
    this.expectKeyword('then')
    const then = this.parseList(new Set(['elif', 'else', 'fi']))
    const elifs: { cond: AstNode; then: AstNode }[] = []
    let elseAst: AstNode | null = null

    for (;;) {
      const kw = this.keywordAtCommandPos()
      if (kw === 'elif') {
        this.next()
        const c = this.parseList(new Set(['then']))
        if (this.atSep()) this.next()
        this.expectKeyword('then')
        const b = this.parseList(new Set(['elif', 'else', 'fi']))
        elifs.push({ cond: c, then: b })
        continue
      }
      if (kw === 'else') {
        this.next()
        elseAst = this.parseList(new Set(['fi']))
        break
      }
      break
    }
    this.expectKeyword('fi')
    return { type: 'if', cond, then, elifs, elseAst }
  }

  parseFor(): ForCmd {
    this.expectKeyword('for')
    const nameTok = this.next()
    const name = this.bareWord(nameTok)
    if (!name || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))
      throw nameTok.t === 'eof'
        ? new ParseIncompleteError('expected variable name')
        : new ParseSyntaxError('expected variable name')
    this.skipSeps()
    const kw = this.bareWord(this.peek())
    let items: Word[] = []
    if (kw === 'in') {
      this.next()
      for (;;) {
        const t = this.peek()
        if (t.t === 'word') items.push((this.next() as any).word)
        else break
      }
      if (this.atSep()) this.next()
    }
    this.expectKeyword('do')
    const body = this.parseList(new Set(['done']))
    this.expectKeyword('done')
    return { type: 'for', varName: name, items, body }
  }

  parseWhile(): WhileCmd {
    this.expectKeyword('while')
    const cond = this.parseList(new Set(['do']))
    if (this.atSep()) this.next()
    this.expectKeyword('do')
    const body = this.parseList(new Set(['done']))
    this.expectKeyword('done')
    return { type: 'while', cond, body }
  }
}

/** Parse shell source. Throws ParseIncompleteError (need PS2) or ParseSyntaxError. */
export function parse(src: string): AstNode {
  const toks = tokenize(src)
  const p = new Parser(toks)
  const node = p.parseList()
  if (p.peek().t !== 'eof') {
    const t = p.peek()
    if (t.t === 'op')
      throw new ParseSyntaxError(`syntax error near unexpected token '${t.v}'`)
    throw new ParseSyntaxError(`syntax error near '${(t as any).word?.parts?.[0]?.v ?? 'token'}'`)
  }
  return node
}
