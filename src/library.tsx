import { useEffect, useState } from 'react'
import { ArrowUpDown, Bookmark, BookOpen, Check, ChevronLeft, Filter, Grid3X3, List, MoreHorizontal, Pencil, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import { lists, type Kind, type Rec } from './db'
import { EmptyState, PageHeader, Tabs } from './ui'
import SpotlightCard from './components/SpotlightCard'

type Field = [key: string, label: string, type?: 'number' | 'date' | 'url' | 'area' | string[]]
interface Config { title: string; noun: string; fields: Field[]; bars: [done: string, total: string, label: string][]; step?: [string, string] }
const nota: Field = ['nota', 'Nota', ['1', '2', '3', '4', '5']]

const configs: Record<Kind, Config> = {
  livros: { title: 'Livros', noun: 'livro', bars: [['lidas', 'paginas', 'páginas']], fields: [
    ['titulo', 'Título'], ['autor', 'Autor'], ['editora', 'Editora'], ['capa', 'Capa (link)', 'url'], ['genero', 'Gênero'],
    ['status', 'Status', ['Quero ler', 'Lendo', 'Pausado', 'Concluído', 'Abandonado']], ['formato', 'Formato', ['Físico', 'Digital', 'Audiobook']],
    ['paginas', 'Número de páginas', 'number'], ['lidas', 'Páginas lidas', 'number'], ['inicio', 'Início', 'date'], ['fim', 'Conclusão', 'date'], nota, ['notas', 'Anotações', 'area']] },
  mangas: { title: 'Mangás', noun: 'mangá', step: ['lidos', 'capítulo'], bars: [['lidos', 'capitulos', 'capítulos lidos'], ['adquiridos', 'volumes', 'volumes na coleção']], fields: [
    ['titulo', 'Nome'], ['autor', 'Mangaká'], ['capa', 'Capa (link)', 'url'], ['genero', 'Gênero'],
    ['status', 'Status de leitura', ['Quero ler', 'Lendo', 'Pausado', 'Concluído', 'Abandonado']], ['publicacao', 'Publicação', ['Em andamento', 'Finalizado', 'Hiato']],
    ['capitulos', 'Total de capítulos', 'number'], ['lidos', 'Capítulos lidos', 'number'], ['volumes', 'Total de volumes', 'number'], ['adquiridos', 'Volumes que tenho', 'number'],
    ['pago', 'Total pago (R$)', 'number'], nota, ['notas', 'Observações', 'area']] },
  animes: { title: 'Animes', noun: 'anime', step: ['vistos', 'episódio'], bars: [['vistos', 'episodios', 'episódios']], fields: [
    ['titulo', 'Nome'], ['capa', 'Capa (link)', 'url'], ['genero', 'Gênero'], ['estudio', 'Estúdio'],
    ['status', 'Status', ['Planejo assistir', 'Assistindo', 'Em espera', 'Concluído', 'Abandonado']], ['plataforma', 'Plataforma'],
    ['ano', 'Ano', 'number'], ['temporadas', 'Temporadas', 'number'], ['duracao', 'Duração por episódio'], ['episodios', 'Total de episódios', 'number'], ['vistos', 'Episódios assistidos', 'number'], nota, ['notas', 'Sinopse e notas', 'area']] },
}

export function Library({ kind }: { kind: Kind }) {
  const c = configs[kind]
  const [items, setItems] = useState<Rec[]>()
  const [form, setForm] = useState<Rec>()
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('titulo')
  const [wish, setWish] = useState(false)
  const [openId, setOpenId] = useState('')
  const [menuId, setMenuId] = useState('')
  const [genre, setGenre] = useState('')
  const [quick, setQuick] = useState('Todos')
  const [viewMode, setViewMode] = useState<'grid'|'list'>('grid')
  const statuses = c.fields.find(f => f[0] === 'status')![2] as string[]

  useEffect(() => { lists.load(kind).then(setItems).catch(() => setError('Não foi possível carregar. Recarregue a página.')) }, [kind])

  const persist = async (next: Rec[]) => {
    try { await lists.save(kind, next); setItems(next); setError(''); return true }
    catch { setError('Falha ao salvar. Tente de novo.'); return false }
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form || !items) return
    const titulo = form.titulo?.trim()
    if (!titulo) return setError('Informe o nome.')
    if (items.some(r => r.id !== form.id && r.titulo.toLowerCase() === titulo.toLowerCase() && (r.autor ?? '') === (form.autor ?? '')))
      return setError('Já existe um registro com esse nome.')
    for (const [done, total, label] of c.bars)
      if (form[total] && +(form[done] || 0) > +form[total]) return setError(`O progresso de ${label} passa do total.`)
    const rec: Rec = { ...form, titulo }
    if (await persist(form.id ? items.map(r => r.id === rec.id ? rec : r) : [...items, { ...rec, id: crypto.randomUUID() }])) setForm(undefined)
  }

  if (!items) return error ? <p role="alert">{error}</p> : <div aria-label="Carregando" className="h-40 animate-pulse rounded-xl bg-panel" />

  const wishStatus = statuses[0]
  const genreOptions = [...new Set(items.map(r => r.genero).filter(Boolean))].sort()
  const shown = items
    .filter(r => (r.status === wishStatus) === wish)
    .filter(r => !status || r.status === status)
    .filter(r => !genre || r.genero === genre)
    .filter(r => quick === 'Todos' || (quick === 'Quero consumir' ? r.status === wishStatus : quick === 'Em andamento' ? (r.status === 'Lendo' || r.status === 'Assistindo') : r.status === quick || (quick === 'Concluídos' && r.status === 'Concluído') || (quick === 'Pausados' && r.status === 'Pausado') || (quick === 'Abandonados' && r.status === 'Abandonado')))
    .filter(r => `${r.titulo} ${r.autor ?? ''} ${r.estudio ?? ''} ${r.genero ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === 'nota' ? +(b.nota || 0) - +(a.nota || 0) : sort === 'novo' ? (b.inicio || b.id).localeCompare(a.inicio || a.id) : a.titulo.localeCompare(b.titulo))

  const patch = (r: Rec, v: Rec) => persist(items.map(x => x.id === r.id ? { ...x, ...v } : x))
  const finish = (r: Rec) => {
    const [done, total] = c.bars[0]
    return patch(r, { status: 'Concluído', ...(r[total] ? { [done]: r[total] } : {}) })
  }
  const toggleWish = (r: Rec) => patch(r, { status: r.status === wishStatus ? '' : wishStatus })
  const remove = (r: Rec) => { if (confirm(`Excluir "${r.titulo}"?`)) { persist(items.filter(x => x.id !== r.id)); setOpenId(''); setMenuId('') } }
  const edit = (r: Rec) => { setError(''); setForm(r) }

  const cover = (r: Rec, size: string) => r.capa
    ? <img src={r.capa} alt="" className={`${size} shrink-0 rounded-lg object-cover shadow-xl shadow-black/40`} />
    : <span aria-hidden className={`${size} grid shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet-500/25 to-panel text-3xl font-bold text-ink border border-line shadow-xl shadow-black/10`}>{r.titulo[0]}</span>
  const tags = (r: Rec) => <div className="mt-2 flex flex-wrap gap-2">
    {[[r.genero, 'bg-purple-600'], [r.formato || r.plataforma || r.publicacao, 'bg-emerald-700'], [r.ano, 'bg-amber-600']].map(([v, color]) =>
      v && <span key={color} className={`rounded-full px-3 py-0.5 text-xs font-semibold text-ink ${color}`}>{v}</span>)}
  </div>
  const alert = error && <p role="alert" className="mb-3 text-sm text-red-500">{error}</p>

  if (form) return <div className="modal"><div role="dialog" aria-modal="true" className="sheet !max-w-3xl !p-0">
    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-5 py-4 backdrop-blur-xl sm:px-6">
      <div><p className="eyebrow">Biblioteca</p><h1 className="mt-1 text-xl font-semibold">{form.id ? 'Editar' : 'Adicionar'} {c.noun}</h1></div>
      <button type="button" aria-label="Fechar formulário" className="btn !h-9 !w-9 !p-0" onClick={() => { setForm(undefined); setError('') }}><X size={16}/></button>
    </div>
    {alert}
    <form onSubmit={submit} className="p-5 sm:p-6">
      <div className="mb-6 grid gap-5 sm:grid-cols-[180px_1fr]">
        <div>
          <div className="aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-panel">
            {form.capa ? <img src={form.capa} alt="Prévia da capa" className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-violet-500/20 to-panel text-5xl font-bold text-brand">{form.titulo?.[0]?.toUpperCase() || 'N'}</div>}
          </div>
          <label className="btn mt-3 w-full cursor-pointer !text-xs"><Upload size={14}/>Enviar capa<input type="file" accept="image/*" className="sr-only" onChange={async e => { const file=e.target.files?.[0]; if(!file)return; if(file.size>4_000_000)return setError('A imagem deve ter menos de 4 MB.'); const reader=new FileReader(); reader.onload=()=>setForm({...form,capa:String(reader.result)}); reader.readAsDataURL(file) }}/></label>
        </div>
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {c.fields.filter(([k])=>['titulo','autor','estudio','genero','status','nota'].includes(k)).map(([k,label,type])=>{
            const props={className:'field mt-1',value:form[k]??'',onChange:(e:{target:{value:string}})=>setForm({...form,[k]:e.target.value})}
            return <label key={k} className={`text-sm ${k==='titulo'||k==='genero'?'sm:col-span-2':''}`}>{label}{k==='titulo'?' (obrigatório)':''}{Array.isArray(type)?<select {...props}><option value="">Sem definir</option>{type.map(o=><option key={o}>{o}</option>)}</select>:<input type={type==='url'?'text':type??'text'} min={type==='number'?0:undefined}{...props}/>}</label>
          })}
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section><p className="eyebrow mb-3">Progresso e publicação</p><div className="grid gap-3 sm:grid-cols-2">
          {c.fields.filter(([k])=>!['titulo','autor','estudio','genero','status','nota','capa','notas'].includes(k)&&k!=='formato'&&k!=='publicacao'&&k!=='plataforma'&&k!=='ano'&&k!=='pago').map(([k,label,type])=>{
            const props={className:'field mt-1',value:form[k]??'',onChange:(e:{target:{value:string}})=>setForm({...form,[k]:e.target.value})}
            return <label key={k} className="text-sm">{label}{Array.isArray(type)?<select {...props}><option value="">Sem definir</option>{type.map(o=><option key={o}>{o}</option>)}</select>:<input type={type==='url'?'text':type??'text'} min={type==='number'?0:undefined}{...props}/>}</label>
          })}
        </div></section>
        <section><p className="eyebrow mb-3">Detalhes</p><div className="grid gap-3">
          {c.fields.filter(([k])=>['formato','publicacao','plataforma','ano','pago'].includes(k)).map(([k,label,type])=>{const props={className:'field mt-1',value:form[k]??'',onChange:(e:{target:{value:string}})=>setForm({...form,[k]:e.target.value})};return <label key={k} className="text-sm">{label}{Array.isArray(type)?<select {...props}><option value="">Sem definir</option>{type.map(o=><option key={o}>{o}</option>)}</select>:<input type={type==='url'?'text':type??'text'} min={type==='number'?0:undefined} {...props}/>}</label>})}
          {c.fields.filter(([k])=>k==='notas').map(([k,label])=><label key={k} className="text-sm">{label}<textarea rows={5} className="field mt-1 resize-none" value={form[k]??''} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}
        </div></section>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4"><button type="button" className="btn" onClick={() => { setForm(undefined); setError('') }}>Cancelar</button><button className="btn-main">Salvar {c.noun}</button></div>
    </form>
  </div></div>

  const r = items.find(x => x.id === openId)
  if (r) return <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:.24}} className="relative isolate overflow-hidden rounded-[28px] border border-line bg-panel text-ink">
    {r.capa && <img src={r.capa} alt="" aria-hidden className="absolute inset-x-0 top-0 -z-10 h-72 w-full object-cover opacity-10 blur-xl" />}
    <div className="absolute inset-x-0 top-0 -z-[5] h-72 bg-gradient-to-b from-violet-500/10 via-panel/80 to-panel" />
    <header className="flex items-center gap-2 border-b border-line px-5 py-4"><button className="mr-auto flex items-center gap-1 text-sm font-medium text-muted hover:text-ink" onClick={() => setOpenId('')}><ChevronLeft size={18}/>{c.title}</button><button className="btn !border-line !bg-panel !text-ink" aria-label="Lista de desejos" aria-pressed={r.status === wishStatus} onClick={() => toggleWish(r)}><Bookmark size={15} fill={r.status === wishStatus ? 'currentColor' : 'none'} /></button><button className="btn !border-line !bg-panel !text-ink" aria-label="Editar" onClick={() => edit(r)}><Pencil size={15}/></button><button className="btn !border-red-400/20 !bg-red-500/5 !text-red-400" aria-label="Excluir" onClick={() => remove(r)}><Trash2 size={15}/></button></header>
    {alert}
    <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[220px_1fr]">
      <div>{cover(r, 'aspect-[2/3] w-full rounded-2xl')}</div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><span className="badge">{r.status || 'Sem status'}</span>{r.genero&&<span className="rounded-md border border-line bg-panel px-2 py-1 text-[11px] font-medium text-muted">{r.genero}</span>}</div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{r.titulo}</h1>
        {(r.autor || r.estudio) && <p className="mt-1 text-base text-muted">{r.autor || r.estudio}</p>}
        <div className="mt-5 flex items-center gap-1 text-amber-400"><span className="mr-2 text-2xl font-semibold text-ink">{r.nota || '–'}</span>{[1,2,3,4,5].map(n=><button key={n} aria-label={`Nota ${n}`} onClick={()=>patch(r,{nota:String(n)})}><Star size={19} fill={n<=+(r.nota||0)?'currentColor':'none'}/></button>)}</div>
        {c.bars.map(([done,total,label])=><div key={done} className="mt-5"><div className="mb-2 flex justify-between text-sm"><span className="text-muted">{label}</span><b>{r[done]||0} / {r[total]||'?'}</b></div><progress className="h-2 w-full" value={+(r[done]||0)} max={+(r[total]||0)||1}/></div>)}
        <div className="mt-6 flex flex-wrap gap-2"><button aria-label="Marcar como concluído" onClick={()=>finish(r)} className="btn-main"><Check size={16}/>Marcar concluído</button>{c.step&&<button className="btn !border-violet-400/20 !bg-violet-500/10 !text-violet-300" disabled={!!r[c.bars[0][1]]&&+(r[c.step[0]]||0)>=+r[c.bars[0][1]]} onClick={()=>patch(r,{[c.step![0]]:String(+(r[c.step![0]]||0)+1)})}>+1 {c.step[1]}</button>}</div>
      </div>
    </div>
    <div className="grid gap-5 border-t border-line p-5 sm:grid-cols-2 sm:p-8"><section><p className="eyebrow mb-2">Sinopse e notas</p><p className="whitespace-pre-wrap text-sm leading-6 text-muted">{r.notas || 'Nenhuma anotação cadastrada.'}</p></section><section><p className="eyebrow mb-3">Informações</p><div className="grid grid-cols-2 gap-2">{[["Início",r.inicio],["Conclusão",r.fim],["Formato",r.formato],["Plataforma",r.plataforma],["Ano",r.ano],["Publicação",r.publicacao]].filter(([,v])=>v).map(([k,v])=><div key={k} className="rounded-xl border border-white/5 bg-bg p-3"><p className="text-[10px] uppercase tracking-wider text-muted">{k}</p><p className="mt-1 text-sm text-ink">{v}</p></div>)}</div></section></div>
  </motion.div>

  const m = items.find(x => x.id === menuId)
  const total = items.length
  const completed = items.filter(r => r.status === 'Concluído').length
  const active = items.filter(r => r.status === 'Lendo' || r.status === 'Assistindo').length
  const desired = items.filter(r => r.status === wishStatus).length
  const quickFilters = ['Todos','Quero consumir','Em andamento','Concluídos','Pausados','Abandonados']
  return <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{duration:.22}}>
    <div className="mb-5 flex flex-wrap gap-2 rounded-2xl border border-line bg-panel p-1.5">
      <NavLink to="/livros" className={({isActive})=>`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive?'bg-violet-500/15 text-violet-300':'text-muted hover:text-ink'}`}><BookOpen size={16}/>Livros</NavLink>
      <NavLink to="/mangas" className={({isActive})=>`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive?'bg-violet-500/15 text-violet-300':'text-muted hover:text-ink'}`}><Bookmark size={16}/>Mangás</NavLink>
      <NavLink to="/animes" className={({isActive})=>`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive?'bg-violet-500/15 text-violet-300':'text-muted hover:text-ink'}`}><Star size={16}/>Animes</NavLink>
    </div>
    <PageHeader eyebrow="Biblioteca pessoal" title={c.title} subtitle="Sua coleção organizada em um só lugar" actions={<button className="btn-main" onClick={() => { setError(''); setForm({ status: wish ? wishStatus : statuses[1] }) }}><Plus size={16}/>Adicionar {c.noun}</button>} />
    <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[['Total',total,'text-ink'],['Concluídos',completed,'text-emerald-400'],['Em andamento',active,'text-violet-300'],['Desejados',desired,'text-amber-300']].map(([label,value,color])=><div key={String(label)} className="rounded-2xl border border-line bg-panel px-3 py-3 sm:px-4"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted">{label}</p><p className={`mt-1 text-2xl font-semibold ${color}`}>{value}</p></div>)}
    </div>
    <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
      {quickFilters.map(v=><button key={v} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${quick===v?'border-violet-400/30 bg-violet-500/15 text-violet-300':'border-line bg-panel text-muted hover:text-ink'}`} onClick={()=>{setQuick(v);setWish(v==='Quero consumir');setStatus('')}}>{v}</button>)}
    </div>
    <div className="mb-5 grid gap-2 md:grid-cols-[minmax(220px,1fr)_170px_170px_auto_auto]">
      <label className="field flex min-w-0 items-center gap-2"><Search size={16} className="shrink-0 text-muted" /><input className="min-w-0 flex-1 bg-transparent outline-none" aria-label="Buscar" placeholder="Título, autor, gênero ou estúdio" value={q} onChange={e => setQ(e.target.value)} /></label>
      {!wish && <select aria-label="Filtrar por status" className="field" value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos os status</option>{statuses.filter(o=>o!==wishStatus).map(o => <option key={o}>{o}</option>)}</select>}
      <select aria-label="Filtrar por gênero" className="field" value={genre} onChange={e=>setGenre(e.target.value)}><option value="">Todos os gêneros</option>{genreOptions.map(g=><option key={g}>{g}</option>)}</select>
      <select aria-label="Ordenação" className="field" value={sort} onChange={e=>setSort(e.target.value)}><option value="titulo">A a Z</option><option value="nota">Avaliação</option><option value="novo">Mais recente</option></select>
      <div className="flex overflow-hidden rounded-xl border border-line bg-panel"><button aria-label="Visualização em grade" className={`grid h-[42px] w-10 place-items-center ${viewMode==='grid'?'bg-violet-500/15 text-violet-300':'text-muted'}`} onClick={()=>setViewMode('grid')}><Grid3X3 size={16}/></button><button aria-label="Visualização em lista" className={`grid h-[42px] w-10 place-items-center ${viewMode==='list'?'bg-violet-500/15 text-violet-300':'text-muted'}`} onClick={()=>setViewMode('list')}><List size={16}/></button></div>
    </div>
    {alert}
    {!shown.length && <EmptyState icon={wish?Bookmark:BookOpen} title={q||status?'Nenhum resultado':'Sua biblioteca está vazia'} description={q||status?'Tente alterar os filtros ou o termo pesquisado':`Adicione seu primeiro ${c.noun} para começar.`} />}
    <div className={viewMode==='grid'?'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6':'space-y-2'}>
      {shown.map(r => viewMode === 'grid' ? <SpotlightCard key={r.id} theme={document.documentElement.classList.contains('dark')?'dark':'light'} spotlightColor="rgba(167,139,250,0.9)" intensity={0.13} spotlightSize={180} className="!relative !rounded-2xl !border !border-line/80 !p-2.5 !shadow-none lift">
        <button className="block w-full text-left" onClick={() => { setError(''); setOpenId(r.id) }}>
          {cover(r, 'aspect-[2/3] w-full rounded-xl')}
          <div className="px-1 pb-1 pt-3"><span className="block truncate text-sm font-semibold">{r.titulo}</span><span className="mt-0.5 block truncate text-xs text-muted">{r.autor || r.estudio || '\u00a0'}</span>{r.status && <span className="badge mt-2 max-w-full truncate">{r.status}</span>}{c.bars.map(([done,total,label])=><progress key={done} aria-label={label} className="mt-3 block h-1 w-full" value={+(r[done]||0)} max={+(r[total]||0)||1}/> )}</div>
        </button>
        <button aria-label={`Ações de ${r.titulo}`} className="on-photo absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-panel/95 text-ink backdrop-blur-md transition hover:bg-panel" onClick={() => setMenuId(r.id)}><MoreHorizontal size={16}/></button>
      </SpotlightCard> : <article key={r.id} className="card flex items-center gap-3 !p-2.5">
        <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={()=>{setError('');setOpenId(r.id)}}>{cover(r,'h-20 w-14 rounded-lg')}<div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{r.titulo}</h3><p className="truncate text-xs text-muted">{r.autor||r.estudio||r.genero||'Sem informações'}</p><div className="mt-2 max-w-sm">{c.bars.map(([done,total,label])=><progress key={done} aria-label={label} className="block h-1 w-full" value={+(r[done]||0)} max={+(r[total]||0)||1}/>)}</div></div></button><span className="badge hidden sm:inline-flex">{r.status}</span><button aria-label={`Ações de ${r.titulo}`} className="btn !h-9 !w-9 !p-0" onClick={()=>setMenuId(r.id)}><MoreHorizontal size={16}/></button>
      </article>)}
    </div>
    {m && <div className="fixed inset-0 z-30 grid place-items-end bg-black/50 p-4 backdrop-blur-md sm:place-items-center" onClick={() => setMenuId('')}>
      <div role="dialog" aria-label={m.titulo} className="w-full max-w-sm divide-y divide-line overflow-hidden rounded-2xl bg-panel">
        <p className="p-3 text-center text-sm text-muted">{m.titulo}</p>
        <button className="row" onClick={() => finish(m)}>Marcar como concluído<Check /></button>
        <button className="row" onClick={() => toggleWish(m)}>{m.status === wishStatus ? 'Tirar dos desejos' : 'Adicionar aos desejos'}<Bookmark /></button>
        <button className="row text-red-500" onClick={() => remove(m)}>Excluir<Trash2 /></button>
      </div>
    </div>}
  </motion.div>
}
