import { useEffect, useState } from 'react'
import { Check, Monitor, Moon, Palette, RotateCcw, Sun } from 'lucide-react'
import { type Item } from './nav'
import { parseBackup, parseLibrary, lists, allKeys, type Settings } from './db'

const Title = ({ children }: { children: React.ReactNode }) => <h1 className="title mb-6">{children}</h1>
export const Soon = ({ item }: { item: Item }) => <>
  <Title>{item.label}</Title>
  <p className="text-muted">Este módulo ainda não foi implementado. Previsto para a Fase {item.phase}.</p>
</>

export function Config({ s, update }: { s: Settings; update: (n: Settings, ok?: string) => Promise<void> }) {
  const [name, setName] = useState(s.name)
  const [error, setError] = useState('')

  const baixar = (nome: string, texto: string, tipo: string) => {
    const url = URL.createObjectURL(new Blob([texto], { type: tipo }))
    const a = document.createElement('a'); a.href = url; a.download = nome; a.click()
    URL.revokeObjectURL(url)
  }
  const exportarTexto = async (formato: 'csv' | 'md') => {
    try {
      const chaves = formato === 'md' ? ['notas', 'knowledge'] : allKeys
      const linhas: Record<string, string>[] = []
      for (const k of chaves) for (const r of await lists.load(k)) linhas.push({ colecao: k, ...r })
      if (!linhas.length) return setError('Não há registros para exportar.')
      if (formato === 'md') return baixar('nexus-notas.md', linhas.map(({ id, colecao, titulo, nome, ...r }) =>
        `# ${titulo || nome || colecao}\n\n${Object.entries(r).filter(([, v]) => v).map(([c, v]) => `**${c}:** ${v}`).join('\n\n')}`).join('\n\n---\n\n'), 'text/markdown')
      const colunas = [...new Set(linhas.flatMap(Object.keys))]
      // O apóstrofo impede que a planilha execute o texto como fórmula.
      const celula = (v = '') => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`
      baixar('nexus-registros.csv', '\ufeff' + [colunas, ...linhas.map(l => colunas.map(c => l[c]))].map(l => l.map(v => celula(v)).join(';')).join('\r\n'), 'text/csv')
    } catch { setError('Não foi possível exportar.') }
  }
  const exportar = async () => {
    let library: Record<string, unknown> = {}
    try { for (const k of allKeys) library[k] = await lists.load(k) }
    catch { return setError('Não foi possível ler a biblioteca para o backup.') }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'nexus', version: 2, settings: s, library }, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'nexus-backup.json'; a.click()
    URL.revokeObjectURL(url)
  }
  const importar = async (file?: File) => {
    if (!file) return
    try {
      const text = await file.text()
      const next = parseBackup(text)
      const lib = parseLibrary(text)
      if (!confirm('Substituir as configurações e a biblioteca pelas do backup?')) return
      for (const k of allKeys) { const l = lib[k]; if (l) await lists.save(k, l) }
      await update(next, 'Backup importado'); setName(next.name); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao importar.') }
  }

  const [draft,setDraft]=useState(s)
  useEffect(()=>setDraft(s),[s])
  const accentOptions:[Settings['accent'],string][]=[['violet','#8b5cf6'],['blue','#3b82f6'],['green','#22c55e'],['red','#ef4444'],['orange','#f97316'],['pink','#ec4899'],['cyan','#06b6d4'],['yellow','#eab308']]
  const applyAppearance=()=>update(draft,'Aparência aplicada')
  const discardAppearance=()=>setDraft(s)
  const restoreAppearance=()=>setDraft({...draft,theme:'light',accent:'violet',customColor:'#8b5cf6',density:'balanced',radius:16,fontScale:100,reducedMotion:false,highContrast:false,largerText:false,sidebarWidth:248})

  return <div className="space-y-5">
    <Title>Configurações</Title>
    <form className="card space-y-3" onSubmit={e => { e.preventDefault(); if (!name.trim()) return setError('Informe seu nome.'); setError(''); update({ ...s, name: name.trim() }, 'Perfil salvo') }}>
      <label className="block text-sm">Nome (obrigatório)
        <input className="field mt-1" value={name} maxLength={60} onChange={e => setName(e.target.value)} />
      </label>
      <button className="btn-main">Salvar perfil</button>
    </form>
    <section className="card max-w-5xl">
      <div className="mb-5 flex items-center justify-between"><div><p className="eyebrow">Aparência</p><h2 className="mt-1 text-xl font-semibold">Personalização e Aparência</h2></div><Palette size={20} className="text-brand"/></div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div><p className="mb-3 text-sm font-medium">Tema</p><div className="grid grid-cols-2 gap-2">{(['dark','light','amoled','auto'] as Settings['theme'][]).map(theme=>{const icon=theme==='light'?Sun:theme==='auto'?Monitor:Moon;const Icon=icon;const labels={dark:'Escuro',light:'Claro',amoled:'AMOLED',auto:'Automático'};return <button key={theme} type="button" className={`flex items-center gap-3 rounded-xl border p-3 text-left ${draft.theme===theme?'border-brand bg-brand/10 text-brand':'border-line bg-bg text-muted'}`} onClick={()=>setDraft({...draft,theme})}><Icon size={17}/><span className="text-sm font-medium">{labels[theme]}</span>{draft.theme===theme&&<Check size={14} className="ml-auto"/>}</button>})}</div></div>
        <div><p className="mb-3 text-sm font-medium">Cor principal</p><div className="flex flex-wrap gap-2">{accentOptions.map(([accent,color])=><button key={accent} type="button" aria-label={`Cor ${accent}`} className="grid h-9 w-9 place-items-center rounded-full border-2" style={{background:color,borderColor:draft.accent===accent?'rgb(var(--ink))':'transparent'}} onClick={()=>setDraft({...draft,accent})}>{draft.accent===accent&&<Check size={14} className="text-white"/>}</button>)}<label className="grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full border border-line"><input type="color" aria-label="Cor personalizada" className="h-12 w-12 border-0" value={draft.customColor} onChange={e=>setDraft({...draft,accent:'custom',customColor:e.target.value})}/></label></div></div>
        <div><p className="mb-3 text-sm font-medium">Densidade</p><div className="flex gap-2">{(['compact','balanced','spacious'] as Settings['density'][]).map(v=><button key={v} type="button" className={`btn flex-1 ${draft.density===v?'!border-brand !bg-brand/10 text-brand':''}`} onClick={()=>setDraft({...draft,density:v})}>{v==='compact'?'Compacto':v==='balanced'?'Equilibrado':'Espaçoso'}</button>)}</div></div>
        <div><p className="mb-3 text-sm font-medium">Raio das bordas</p><input type="range" min="8" max="28" value={draft.radius} onChange={e=>setDraft({...draft,radius:Number(e.target.value)})} className="w-full accent-brand"/></div>
        <div><p className="mb-3 text-sm font-medium">Tamanho da fonte</p><input type="range" min="90" max="115" step="5" value={draft.fontScale} onChange={e=>setDraft({...draft,fontScale:Number(e.target.value)})} className="w-full accent-brand"/><p className="mt-1 text-xs text-muted">{draft.fontScale}%</p></div>
        <div><p className="mb-3 text-sm font-medium">Acessibilidade</p><div className="space-y-2">{([['highContrast','Alto contraste'],['reducedMotion','Reduzir animações'],['largerText','Fonte maior']] as const).map(([key,label])=><label key={key} className="flex items-center justify-between rounded-xl border border-line bg-bg px-3 py-2 text-sm"><span>{label}</span><input type="checkbox" checked={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.checked})}/></label>)}</div></div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4"><button type="button" className="btn-main" onClick={applyAppearance}>Aplicar alterações</button><button type="button" className="btn" onClick={discardAppearance}>Descartar</button><button type="button" className="btn" onClick={restoreAppearance}><RotateCcw size={15}/>Restaurar padrão</button>{JSON.stringify(draft)!==JSON.stringify(s)&&<span className="ml-auto self-center text-xs text-amber-400">Alterações não salvas</span>}</div>
    </section>
    <div className="card max-w-5xl flex flex-wrap gap-2">
      <button className="btn" onClick={exportar}>Exportar backup</button>
      <button className="btn" onClick={() => exportarTexto('csv')}>Exportar CSV</button>
      <button className="btn" onClick={() => exportarTexto('md')}>Exportar notas (Markdown)</button>
      <label className="btn cursor-pointer focus-within:border-brand">Importar backup
        <input type="file" accept=".json" className="sr-only" onChange={e => { importar(e.target.files?.[0]); e.target.value = '' }} />
      </label>
    </div>
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
  </div>
}
