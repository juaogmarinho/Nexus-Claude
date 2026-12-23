import { useEffect, useState } from 'react'
import { Bike as BikeIcon, Gauge, Pencil, Plus, Trash2, Wallet, Fuel, Wrench } from 'lucide-react'
import { lists, type Rec } from './db'
import { EmptyState, PageHeader, StatCard, Tabs } from './ui'

type Field = [key: string, label: string, type?: 'number' | 'date' | 'url' | 'area' | string[], required?: boolean]
type Key = 'motos' | 'manut' | 'pecas' | 'abast' | 'gastos'
const keys: Key[] = ['motos', 'manut', 'pecas', 'abast', 'gastos']
const forms: Record<Key, Field[]> = {
  motos: [['fabricante', 'Fabricante', undefined, true], ['modelo', 'Modelo', undefined, true], ['apelido', 'Apelido'], ['ano', 'Ano', 'number'], ['cor', 'Cor'], ['foto', 'Foto (link)', 'url'], ['km', 'Quilometragem atual', 'number', true], ['aquisicao', 'Data de aquisição', 'date'], ['valor', 'Valor de aquisição (R$)', 'number'], ['obs', 'Observações', 'area']],
  manut: [['tipo', 'Tipo', ['Troca de óleo', 'Filtro de ar', 'Kit relação', 'Pneus', 'Freios', 'Suspensão', 'Bateria', 'Revisão geral', 'Outros'], true], ['data', 'Data', 'date', true], ['km', 'Quilometragem', 'number', true], ['oficina', 'Oficina'], ['mao', 'Mão de obra (R$)', 'number'], ['valorPecas', 'Peças (R$)', 'number'], ['intKm', 'Repetir a cada (km)', 'number'], ['intMeses', 'Repetir a cada (meses)', 'number'], ['proxKm', 'Ou próxima em (km)', 'number'], ['proxData', 'Ou próxima em (data)', 'date'], ['desc', 'Descrição e observações', 'area']],
  pecas: [['nome', 'Nome', undefined, true], ['fabricante', 'Fabricante'], ['codigo', 'Código'], ['categoria', 'Categoria'], ['status', 'Status', ['Desejada', 'Comprada', 'Em estoque', 'Instalada', 'Substituída'], true], ['preco', 'Preço (R$)', 'number'], ['data', 'Data da compra', 'date'], ['loja', 'Loja'], ['garantia', 'Garantia até', 'date']],
  abast: [['data', 'Data', 'date', true], ['km', 'Quilometragem', 'number', true], ['litros', 'Litros', 'number', true], ['preco', 'Valor por litro (R$)', 'number', true], ['combustivel', 'Combustível', ['Gasolina comum', 'Gasolina aditivada', 'Etanol']], ['tanque', 'Encheu o tanque?', ['Sim', 'Não'], true], ['posto', 'Posto']],
  gastos: [['categoria', 'Categoria', ['Acessórios', 'Seguro', 'Documentação', 'Outros'], true], ['data', 'Data', 'date', true], ['valor', 'Valor (R$)', 'number', true], ['desc', 'Descrição']],
}
const tabs: [string, string][] = [['resumo', 'Finanças'], ['manut', 'Manutenções'], ['pecas', 'Peças'], ['abast', 'Abastecer'], ['gastos', 'Outros gastos']]
const n = (v?: string) => Number(v) || 0
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const day = (d?: string) => d ? d.split('-').reverse().join('/') : 'sem data'
const addMonths = (d: string, m: number) => { const x = new Date(`${d}T12:00`); x.setMonth(x.getMonth() + m); return x.toLocaleDateString('sv') }

export function Garage({ initial }: { initial: string }) {
  const [data, setData] = useState<Record<Key, Rec[]>>()
  const [motoId, setMotoId] = useState('')
  const [tab, setTab] = useState(initial)
  const [edit, setEdit] = useState<{ key: Key; rec: Rec }>()
  const [error, setError] = useState('')

  useEffect(() => { Promise.all(keys.map(k => lists.load(k))).then(v => setData(Object.fromEntries(keys.map((k, i) => [k, v[i]])) as Record<Key, Rec[]>)).catch(() => setError('Não foi possível carregar a garagem.')) }, [])
  if (!data) return error ? <p role="alert">{error}</p> : <div aria-label="Carregando" className="h-40 animate-pulse rounded-xl bg-panel" />

  const save = async (next: Partial<Record<Key, Rec[]>>) => {
    try {
      for (const k of keys) { const v = next[k]; if (v) await lists.save(k, v) }
      setData({ ...data, ...next }); setError(''); return true
    } catch { setError('Falha ao salvar. Tente de novo.'); return false }
  }
  const moto = data.motos.find(m => m.id === motoId) ?? data.motos[0]
  const of = (k: Key) => data[k].filter(r => r.moto === moto?.id)
  const open = (key: Key, rec: Rec = {}) => { setError(''); setEdit({ key, rec }) }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { key, rec } = edit!
    if (forms[key].some(([k, , , req]) => req && !rec[k]?.trim())) return setError('Preencha os campos obrigatórios.')
    const id = rec.id ?? crypto.randomUUID()
    const full: Rec = { ...rec, id, ...(key !== 'motos' ? { moto: moto.id } : {}) }
    const next: Partial<Record<Key, Rec[]>> = { [key]: rec.id ? data[key].map(r => r.id === id ? full : r) : [...data[key], full] }
    if (key !== 'motos' && n(full.km) > n(moto.km)) next.motos = data.motos.map(m => m.id === moto.id ? { ...m, km: full.km } : m)
    if (await save(next)) { setEdit(undefined); if (key === 'motos') setMotoId(id) }
  }
  const remove = async (key: Key, rec: Rec) => {
    if (!confirm(key === 'motos' ? 'Excluir a moto e todo o histórico dela?' : 'Excluir este registro?')) return
    await save(key === 'motos' ? Object.fromEntries(keys.map(k => [k, data[k].filter(r => r.id !== rec.id && r.moto !== rec.id)])) : { [key]: data[key].filter(r => r.id !== rec.id) })
  }
  const alert = error && <p role="alert" className="my-2 text-sm text-red-500">{error}</p>

  if (edit) return <div className="modal"><form onSubmit={submit} className="sheet grid gap-3 sm:grid-cols-2">
    <h1 className="title sm:col-span-2">{edit.rec.id ? 'Editar' : 'Adicionar'}</h1>
    {[...forms[edit.key], ...(edit.key === 'manut' ? [['peca', 'Peça do inventário usada', undefined, false] as Field] : [])].map(([k, label, type, req]) => {
      const p = { className: 'field mt-1', value: edit.rec[k] ?? '', required: req, onChange: (e: { target: { value: string } }) => setEdit({ ...edit, rec: { ...edit.rec, [k]: e.target.value } }) }
      return <label key={k} className={`text-sm ${type === 'area' ? 'sm:col-span-2' : ''}`}>{label}{req && ' *'}
        {k === 'peca' ? <select {...p}><option value="">Nenhuma</option>{of('pecas').map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
          : Array.isArray(type) ? <select {...p}><option value="">Selecione</option>{type.map(o => <option key={o}>{o}</option>)}</select>
          : type === 'area' ? <textarea rows={3} {...p} />
          : <input type={type ?? 'text'} min={type === 'number' ? 0 : undefined} step={type === 'number' ? 'any' : undefined} {...p} />}
      </label>
    })}
    {edit.key === 'manut' && <p className="text-xs text-muted sm:col-span-2">Os intervalos são definidos por você e não são recomendação oficial do fabricante. Se usar uma peça do inventário, inclua o preço dela em “Peças (R$)”.</p>}
    <div className="sm:col-span-2">{alert}<button className="btn-main mr-2">Salvar</button><button type="button" className="btn" onClick={() => { setEdit(undefined); setError('') }}>Cancelar</button></div>
  </form></div>

  if (!moto) return <><PageHeader eyebrow="Pessoal" title="Minha Garagem" subtitle="Gerencie veículos, manutenção e custos"/><EmptyState icon={BikeIcon} title="Nenhuma motocicleta cadastrada" description="Cadastre um veículo para iniciar o histórico de manutenção e despesas." action={<button className="btn-main" onClick={() => open('motos', { fabricante: 'Yamaha', modelo: 'Crosser 150' })}><Plus size={16}/>Cadastrar Crosser 150</button>}/>{alert}</>

  // Peça ligada a uma manutenção não conta de novo; peça apenas desejada não é gasto.
  const used = new Set(of('manut').map(r => r.peca))
  const spent = [
    ...of('manut').map(r => ({ data: r.data, cat: 'Manutenção', v: n(r.mao) + n(r.valorPecas) })),
    ...of('abast').map(r => ({ data: r.data, cat: 'Combustível', v: n(r.litros) * n(r.preco) })),
    ...of('pecas').filter(r => r.status !== 'Desejada' && !used.has(r.id)).map(r => ({ data: r.data, cat: 'Peças', v: n(r.preco) })),
    ...of('gastos').map(r => ({ data: r.data, cat: r.categoria, v: n(r.valor) })),
  ]
  const group = (f: (x: typeof spent[number]) => string) => spent.reduce<Record<string, number>>((a, x) => ({ ...a, [f(x)]: (a[f(x)] ?? 0) + x.v }), {})
  const today = new Date().toLocaleDateString('sv')
  const sum = (prefix: string) => spent.filter(x => x.data?.startsWith(prefix)).reduce((a, x) => a + x.v, 0)

  const fills = [...of('abast')].sort((a, b) => n(a.km) - n(b.km))
  let last = -1, litres = 0, dist = 0, used_l = 0
  for (const f of fills) {
    litres += n(f.litros)
    if (f.tanque !== 'Sim') continue
    if (last >= 0 && n(f.km) > last) { dist += n(f.km) - last; used_l += litres }
    last = n(f.km); litres = 0
  }
  const kms = [...of('manut'), ...fills].map(r => n(r.km))
  const run = kms.length ? n(moto.km) - Math.min(...kms) : 0

  const latest = Object.values(Object.fromEntries([...of('manut')].sort((a, b) => a.data.localeCompare(b.data)).map(r => [r.tipo, r])))
  const due = latest.map(r => {
    const km = n(r.proxKm) || (n(r.intKm) ? n(r.km) + n(r.intKm) : 0)
    const date = r.proxData || (n(r.intMeses) ? addMonths(r.data, n(r.intMeses)) : '')
    const late = (km > 0 && n(moto.km) >= km) || (!!date && today >= date)
    return { tipo: r.tipo, km, date, late }
  }).filter(d => d.km || d.date)

  const bars = (title: string, obj: Record<string, number>) => <section className="card">
    <h2 className="mb-2 font-semibold">{title}</h2>
    {!Object.keys(obj).length && <p className="text-sm text-muted">Sem gastos registrados.</p>}
    {Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([k, v]) => <div key={k} className="mb-2 text-sm">
      <div className="flex justify-between"><span>{k}</span><span>{brl(v)}</span></div>
      <progress className="block h-1.5 w-full accent-brand" value={v} max={Math.max(...Object.values(obj)) || 1} />
    </div>)}
  </section>
  const describe = (k: Key, r: Rec) => k === 'manut' ? [r.tipo, `${day(r.data)}, ${r.km} km, ${brl(n(r.mao) + n(r.valorPecas))}`]
    : k === 'pecas' ? [r.nome, `${r.status}, ${brl(n(r.preco))}`]
    : k === 'abast' ? [`${r.litros} L, ${brl(n(r.litros) * n(r.preco))}`, `${day(r.data)}, ${r.km} km`]
    : [r.categoria, `${day(r.data)}, ${brl(n(r.valor))}${r.desc ? `, ${r.desc}` : ''}`]
  const stat = (label: string, value: string) => <div className="card"><p className="text-xs text-muted">{label}</p><p className="text-xl font-bold">{value}</p></div>

  return <div className="space-y-4">
    <PageHeader eyebrow="Pessoal" title={moto.apelido || `${moto.fabricante} ${moto.modelo}`} subtitle={`${moto.fabricante} ${moto.modelo}${moto.ano ? ` · ${moto.ano}` : ''}`} actions={<>
      <select aria-label="Moto" className="field !w-auto" value={moto.id} onChange={e => setMotoId(e.target.value)}>{data.motos.map(m => <option key={m.id} value={m.id}>{m.apelido || `${m.fabricante} ${m.modelo}`}</option>)}</select>
      <button className="btn !px-3" aria-label="Editar moto" onClick={() => open('motos', moto)}><Pencil size={16}/></button>
      <button className="btn !px-3" aria-label="Adicionar moto" onClick={() => open('motos')}><Plus size={16}/></button>
      <button className="btn !px-3 text-red-500" aria-label="Excluir moto" onClick={() => remove('motos', moto)}><Trash2 size={16}/></button>
    </>} />
    {moto.foto ? <div className="relative h-52 overflow-hidden rounded-3xl border border-line sm:h-64"><img src={moto.foto} alt={moto.modelo} className="h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"/><div className="absolute bottom-5 left-5 text-white"><p className="text-xs text-white/70">Quilometragem atual</p><p className="mt-1 text-3xl font-semibold">{n(moto.km).toLocaleString('pt-BR')} km</p></div></div> : <div className="flex h-44 items-center justify-center rounded-3xl border border-dashed border-line bg-panel text-muted"><div className="text-center"><BikeIcon className="mx-auto mb-2 text-brand" size={28}/><p className="text-sm">Adicione uma foto do veículo</p></div></div>}
    {alert}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <StatCard icon={Gauge} label="Quilometragem" value={`${n(moto.km).toLocaleString('pt-BR')} km`}/>
      <StatCard icon={Wallet} label="Gasto no mês" value={brl(sum(today.slice(0,7)))} tone="amber"/>
      <StatCard icon={Wallet} label="Gasto no ano" value={brl(sum(today.slice(0,4)))} tone="blue"/>
      <StatCard icon={Fuel} label="Consumo médio" value={used_l ? `${(dist/used_l).toFixed(1)} km/L` : 'Sem dados'} tone="green"/>
      <StatCard icon={Wrench} label="Custo por km" value={run>0?brl(spent.reduce((a,x)=>a+x.v,0)/run):'Sem dados'} tone="brand"/>
    </div>
    {due.map(d => <p key={d.tipo} className={`rounded-xl border p-3 text-sm ${d.late ? 'border-red-500 text-red-500' : 'border-line'}`}>
      {d.tipo}: {d.late ? 'vencida' : 'prevista'}{d.km ? ` aos ${d.km.toLocaleString('pt-BR')} km` : ''}{d.date ? ` ${d.km ? 'ou ' : ''}em ${day(d.date)}` : ''}
    </p>)}
    <Tabs items={tabs} value={tab} onChange={setTab}/>
    {tab === 'resumo' ? <div className="grid gap-3 lg:grid-cols-2">{bars('Por categoria', group(x => x.cat))}{bars('Por mês (últimos 12 com gastos)', group(x => x.data?.slice(0, 7) || 'Sem data'))}</div> : <>
      <button className="btn-main" onClick={() => open(tab as Key, tab === 'pecas' ? {} : { data: today })}><Plus size={16} />Adicionar</button>
      {!of(tab as Key).length && <p className="text-muted">Nenhum registro ainda.</p>}
      {[...of(tab as Key)].sort((a, b) => (b.data ?? '').localeCompare(a.data ?? '')).map(r => { const [title, sub] = describe(tab as Key, r); return <article key={r.id} className="card lift flex items-center gap-3">
        <div className="min-w-0 flex-1"><h3 className="font-semibold">{title}</h3><p className="text-sm text-muted">{sub}</p></div>
        <button aria-label={`Editar ${title}`} onClick={() => open(tab as Key, r)}><Pencil size={16} /></button>
        <button aria-label={`Excluir ${title}`} onClick={() => remove(tab as Key, r)}><Trash2 size={16} /></button>
      </article> })}
    </>}
  </div>
}
