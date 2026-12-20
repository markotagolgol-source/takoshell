import { useRef, useState } from 'react'
import { useGame } from '../game/GameContext'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { exportSave, importSave, wipeAll } = useGame()
  const [importText, setImportText] = useState('')
  const [importMsg, setImportMsg] = useState<string | null>(null)
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [copied, setCopied] = useState(false)
  const exportRef = useRef<HTMLTextAreaElement>(null)

  return (
    <div className="overlay" onClick={onClose}>
      <div className="overlay-card settings-card" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>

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
            <button
              className="btn btn-ghost btn-small"
              onClick={() => {
                const ok = importSave(importText)
                setImportMsg(ok ? 'Restored ✓' : 'That does not look like a TakoShell save.')
                if (ok) setTimeout(onClose, 800)
              }}
            >
              Import save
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
