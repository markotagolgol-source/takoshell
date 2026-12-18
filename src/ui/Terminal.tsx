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
    interactive.onModeChange = (m) => onModeChange?.(m)
    onReady?.({ focus: () => term.focus() })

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
      window.removeEventListener('resize', onResize)
      ro.disconnect()
      divRef.current?.removeEventListener('click', click)
      term.dispose()
    }
  }, [interactive])

  return <div className="terminal-pane" ref={divRef} data-testid="terminal" />
}
