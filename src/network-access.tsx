import { useState } from 'react'
import { verifyAccessKey } from './db'

export function NetworkAccess({ error, onUnlock }: { error: string; onUnlock: () => void }) {
  const [key, setKey] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await verifyAccessKey(key.trim())
      onUnlock()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Não foi possível conectar ao servidor.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="grid min-h-screen place-items-center p-4">
    <section className="card w-full max-w-md space-y-4">
      <div>
        <p className="eyebrow">NEXUS · Rede local</p>
        <h1 className="title mt-2">Conectar ao banco</h1>
        <p className="mt-2 text-sm text-muted">Digite a chave exibida no terminal do computador que está hospedando o NEXUS.</p>
      </div>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block text-sm">Chave de acesso
          <input className="field mt-1" type="password" autoComplete="current-password" required value={key} onChange={e => setKey(e.target.value)} />
        </label>
        <button className="btn-main w-full" disabled={busy}>{busy ? 'Conectando...' : 'Conectar'}</button>
      </form>
      {(error || message) && <p role="alert" className="text-sm text-red-500">{message || error}</p>}
    </section>
  </main>
}
