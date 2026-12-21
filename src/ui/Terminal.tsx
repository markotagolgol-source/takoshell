import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { InteractiveShell, ModeInfo } from '../engine/interactive'

export function TerminalPane({
  interactive,
  onModeChange,
  onReady,
}: {
  interactive: InteractiveShell
  onModeChange?: (m: ModeInfo) => void
  onReady?: (api: { focus: () => void }) => void
}) {
  const divRef = useRef<HTMLDivElement>(null)
  const modeRef = useRef<ModeInfo>({ kind: 'shell' })

  useEffect(() => {
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 15,
      fontFamily:
        '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      theme: {
        background: '#0b0e18',
        foreground: '#d8e0f0',
        cursor: '#ffb454',
        cursorAccent: '#0b0e18',
        selectionBackground: '#2b3a5c',
        black: '#0b0e18',
        red: '#ff6b6b',
        green: '#57d98a',
        yellow: '#ffd166',
        blue: '#6ea8fe',
        magenta: '#c792ea',
        cyan: '#4cd7d0',
        white: '#d8e0f0',
        brightBlack: '#5b6480',
      },
      scrollback: 3000,
      // command output uses bare \n (like real programs piping to a tty);
      // xterm needs \r\n to return the cursor to column 0
      convertEol: true,
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(divRef.current!)
    try {
      fit.fit()
    } catch {
      /* pane not laid out yet; ResizeObserver will fix */
    }
    interactive.setTermSize(term.cols, term.rows)
    interactive.attach((s) => term.write(s))

    // Dev-only automation hook: feeds the SAME input pipeline xterm's onData
    // uses, so end-to-end tests drive the real session. Statically stripped
    // from production builds (import.meta.env.DEV is a build-time constant).
    if (import.meta.env.DEV) {
      ;(window as unknown as Record<string, unknown>).__shellfu = {
        feed: (t: string) => interactive.feed(t),
      }
    }
    interactive.onModeChange = (m) => {
      modeRef.current = m
      onModeChange?.(m)
      // the mode banner mounts/unmounts and reshapes the pane — refit a frame
      // later so term.rows tracks the new height (stale rows overflow the pane
      // and the wrap's overflow:hidden clips nano's bottom status line)
      requestAnimationFrame(() => onResize())
    }
    // late font load changes the cell height mid-session — refit once settled
    document.fonts?.ready?.then(() => onResize()).catch(() => {})
    onReady?.({ focus: () => term.focus() })

    // While a full-screen mode (manual/editor/top) is open, keystrokes ANYWHERE
    // on the page go to it — so 'q' always works, even if focus was lost to a
    // button or panel. In shell mode we do nothing (normal focus rules apply).
    const rawKeyHandler = (e: KeyboardEvent) => {
      if (modeRef.current.kind === 'shell') return
      const el = document.activeElement as HTMLElement | null
      if (el && el.classList && el.classList.contains('xterm-helper-textarea')) return
      let data: string | null = null
      if (e.key === 'Escape') data = '\x1b'
      else if (e.key === 'Enter') data = '\r'
      else if (e.key === 'Backspace') data = '\x7f'
      else if (e.key === 'ArrowUp') data = '\x1b[A'
      else if (e.key === 'ArrowDown') data = '\x1b[B'
      else if (e.key === 'ArrowRight') data = '\x1b[C'
      else if (e.key === 'ArrowLeft') data = '\x1b[D'
      else if (e.ctrlKey && e.key.toLowerCase() === 'c') data = '\x03'
      else if (e.ctrlKey && e.key.toLowerCase() === 'l') data = '\x0c'
      else if (e.ctrlKey && e.key.toLowerCase() === 'k') data = '\x0b'
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) data = e.key
      if (data !== null) {
        e.preventDefault()
        interactive.feed(data)
      }
    }
    document.addEventListener('keydown', rawKeyHandler, true)

    const dataSub = term.onData((d) => interactive.feed(d))
    const onResize = () => {
      try {
        fit.fit()
      } catch {
        /* ignore */
      }
      interactive.setTermSize(term.cols, term.rows)
    }
    window.addEventListener('resize', onResize)
    const ro = new ResizeObserver(onResize)
    ro.observe(divRef.current!)
    const click = () => term.focus()
    divRef.current!.addEventListener('click', click)
    term.focus()

    return () => {
      dataSub.dispose()
      document.removeEventListener('keydown', rawKeyHandler, true)
      window.removeEventListener('resize', onResize)
      ro.disconnect()
      divRef.current?.removeEventListener('click', click)
      term.dispose()
    }
  }, [interactive])

  return <div className="terminal-pane" ref={divRef} data-testid="terminal" />
}
