import { useRef, useState } from 'react'
import { useGame } from '../game/GameContext'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { exportSave, importSave, wipeAll } = useGame()
  const [importText, setImportText] = useState('')
  const [importMsg, setImportMsg] = useState<string | null>(null)
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [copied, setCopied] = useState(false)
  const exportRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const downloadSave = () => {
    // a real file — the "move machines" handshake: download here, Load it there
    const blob = new Blob([exportSave()], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'takoshell-save.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  const loadFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const ok = importSave(String(reader.result ?? ''))
      setImportMsg(ok ? 'Restored ✓' : 'That does not look like a TakoShell save.')
      if (ok) setTimeout(onClose, 800)
    }
    reader.readAsText(file)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="overlay-card settings-card" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>

        <section className="dim progress-note">
          <h3>Your progress</h3>
          <p>
            <b>Auto-saved after every command</b> — on this device, in this browser. Close the tab,
            come back tomorrow: <b>Continue your journey</b> is waiting. No account needed.
          </p>
          <p>
            New device or browser? <b>Download your save</b> here, open TakoShell there, and use
            <b> Load from file</b>. Watch out for the three wipe-outs: <b>Incognito mode</b> (nothing
            persists), <b>clearing site data</b>, and switching browsers without exporting.
          </p>
        </section>

        <section>
          <h3>Save file</h3>
          <p className="dim">
            Your progress lives in this browser. Export it as a file to move machines or keep a
            backup — no account, no cloud, no lock-in.
          </p>
          <textarea
            ref={exportRef}
            readOnly
            value={exportSave()}
            rows={6}
            spellCheck={false}
            data-testid="export-save"
          />
          <div className="settings-row">
            <button className="btn btn-ghost btn-small" onClick={downloadSave}>
              ⬇ Download save
            </button>
            <button
              className="btn btn-ghost btn-small"
              onClick={() => {
                void navigator.clipboard?.writeText(exportRef.current?.value ?? '')
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? 'Copied ✓' : 'Copy save'}
            </button>
          </div>
          <textarea
            placeholder="Paste a save file here to restore it…"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={4}
            spellCheck={false}
          />
          <div className="settings-row">
            <button className="btn btn-ghost btn-small" onClick={() => fileRef.current?.click()}>
              ⬆ Load from file
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.json,application/json,text/plain"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) loadFile(f)
                e.target.value = ''
              }}
            />
            <button
              className="btn btn-ghost btn-small"
              onClick={() => {
                const ok = importSave(importText)
                setImportMsg(ok ? 'Restored ✓' : 'That does not look like a TakoShell save.')
                if (ok) setTimeout(onClose, 800)
              }}
            >
              Import pasted text
            </button>
            {importMsg && <span className="dim">{importMsg}</span>}
          </div>
        </section>

        <section>
          <h3>Danger zone</h3>
          {!confirmWipe ? (
            <button className="btn btn-ghost btn-small danger" onClick={() => setConfirmWipe(true)}>
              Erase all progress
            </button>
          ) : (
            <div className="sensei-confirm">
              <span>Erase everything and start over? The island forgets. Completely.</span>
              <div>
                <button
                  className="btn btn-small danger"
                  onClick={() => {
                    wipeAll()
                    onClose()
                  }}
                >
                  Yes, erase it all
                </button>
                <button className="btn btn-ghost btn-small" onClick={() => setConfirmWipe(false)}>
                  Keep my progress
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="dim about">
          <p>
            TakoShell · a free, hands-on Linux adventure. Everything runs in your browser in a
            simulated island — nothing you type can ever harm your real machine.
          </p>
        </section>

        <div className="settings-close">
          <button className="btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
