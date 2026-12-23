import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bike, BookOpen, CheckSquare, GraduationCap, Library, Target, Tv, Wallet, ArrowUpRight, TrendingUp, Clock3 } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader, StatCard, EmptyState } from './ui'
import { allKeys, lists, type Rec } from './db'

const n = (v?: string) => Number(v) || 0

export function Dashboard({ name }: { name: string }) {
  const [d, setD] = useState<Record<string, Rec[]>>()
  const [error, setError] = useState(false)
  useEffect(() => { Promise.all(allKeys.map(k => lists.load(k))).then(v => setD(Object.fromEntries(allKeys.map((k, i) => [k, v[i]])))).catch(() => setError(true)) }, [])
  if (error) return <p role="alert">Não foi possível carregar o painel. Recarregue a página.</p>
  if (!d) return <div aria-label="Carregando" className="h-40 animate-pulse rounded-2xl bg-panel" />

  const now = new Date()
  const hello = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite'
  const month = now.toLocaleDateString('sv').slice(0, 7)
  const used = new Set(d.manut.map(r => r.peca))
  const inMonth = (r: Rec) => r.data?.startsWith(month)
  const spend = d.manut.filter(inMonth).reduce((a, r) => a + n(r.mao) + n(r.valorPecas), 0)
    + d.abast.filter(inMonth).reduce((a, r) => a + n(r.litros) * n(r.preco), 0)
    + d.pecas.filter(r => inMonth(r) && r.status !== 'Desejada' && !used.has(r.id)).reduce((a, r) => a + n(r.preco), 0)
    + d.gastos.filter(inMonth).reduce((a, r) => a + n(r.valor), 0)
  const current = [...d.livros, ...d.mangas, ...d.animes].filter(r => r.status === 'Lendo' || r.status === 'Assistindo')
  const stats = [
    ['/livros', 'Livros', String(d.livros.length), BookOpen], ['/mangas', 'Mangás', String(d.mangas.length), Library],
    ['/animes', 'Animes', String(d.animes.length), Tv], ['/financas-pessoais', 'Finanças no mês', spend.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), Wallet],
  ] as const

  const tasks = d.tarefas || []
  const goals = d.metas || []
  const courses = d.cursos || []
  const pendingTasks = tasks.filter(r => r.status !== 'Concluída')
  const completedTasks = tasks.filter(r => r.status === 'Concluída')
  const activeCourses = courses.filter(r => r.status === 'Em andamento')
  const spendHistory = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1)
    const key = date.toLocaleDateString('sv').slice(0, 7)
    const value = d.manut.filter(r => r.data?.startsWith(key)).reduce((sum, r) => sum + n(r.mao) + n(r.valorPecas), 0)
      + d.abast.filter(r => r.data?.startsWith(key)).reduce((sum, r) => sum + n(r.litros) * n(r.preco), 0)
      + d.pecas.filter(r => r.data?.startsWith(key) && r.status !== 'Desejada' && !used.has(r.id)).reduce((sum, r) => sum + n(r.preco), 0)
      + d.gastos.filter(r => r.data?.startsWith(key)).reduce((sum, r) => sum + n(r.valor), 0)
    return { month: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), value }
  })
  const previousMonth = spendHistory.length > 1 ? spendHistory[spendHistory.length - 2].value : 0
  const variation = previousMonth ? ((spend - previousMonth) / previousMonth) * 100 : 0

  return <div>
    <PageHeader eyebrow="Central de controle" title={`${hello}${name ? `, ${name}` : ''}`} subtitle={now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} actions={<Link to="/tarefas" className="btn-main"><CheckSquare size={16}/>Nova tarefa</Link>} />

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(([to, label, value, Icon]) => {
        const brl = value.startsWith('R$')
        return <StatCard key={to} to={to} icon={Icon} label={label} value={value} count={brl ? undefined : Number(value)} />
      })}
    </div>

    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,.75fr)]">
      <section className="card min-h-72">
        <div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Progresso</p><h2 className="mt-1 font-semibold">Em andamento</h2></div><Link to="/livros" className="btn !min-h-9 !px-3">Ver biblioteca<ArrowUpRight size={14}/></Link></div>
        {!current.length && <EmptyState icon={BookOpen} title="Nada em andamento" description="Comece a ler um livro, mangá ou anime para acompanhar o progresso aqui." />}
        <div className="space-y-4">
          {current.slice(0,5).map(r => {
            const done=n(r.lidas||r.lidos||r.vistos),total=n(r.paginas||r.capitulos||r.episodios)
            return <div key={r.id}><div className="mb-2 flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate font-medium">{r.titulo}</p><p className="text-xs text-muted">{r.status}</p></div><span className="shrink-0 text-xs text-muted">{done} / {total || '?'}</span></div><progress className="h-1.5 w-full" value={done} max={total||1}/></div>
          })}
        </div>
      </section>

      <section className="card">
        <div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Resumo</p><h2 className="mt-1 font-semibold">Produtividade</h2></div><Target size={18} className="text-brand"/></div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-line bg-bg p-3"><p className="text-2xl font-semibold">{pendingTasks.length}</p><p className="text-xs text-muted">pendentes</p></div>
          <div className="rounded-xl border border-line bg-bg p-3"><p className="text-2xl font-semibold">{completedTasks.length}</p><p className="text-xs text-muted">concluídas</p></div>
        </div>
        <div className="mt-4 space-y-3">
          {pendingTasks.slice(0,3).map(r => <Link key={r.id} to="/tarefas" className="flex items-center gap-3 rounded-xl py-1.5"><span className="h-2 w-2 shrink-0 rounded-full bg-violet-400"/><span className="min-w-0 flex-1 truncate text-sm">{r.titulo}</span><span className="text-xs text-muted">{r.prazo ? r.prazo.split('-').reverse().join('/') : 'Sem prazo'}</span></Link>)}
          {!pendingTasks.length && <p className="py-6 text-center text-sm text-muted">Nenhuma tarefa pendente.</p>}
        </div>
      </section>
    </div>

    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,.75fr)]">
      <section className="card min-h-72">
        <div className="mb-3 flex items-start justify-between gap-3"><div><p className="eyebrow">Moto</p><h2 className="mt-1 font-semibold">Gastos dos últimos meses</h2></div><div className={`badge ${variation <= 0 ? 'badge-success' : 'badge-warning'}`}><TrendingUp size={12}/>{Math.abs(variation).toFixed(0)}% vs. mês anterior</div></div>
        {spendHistory.every(r => r.value === 0) ? <EmptyState icon={Wallet} title="Sem movimentações financeiras" description="Cadastre abastecimentos, manutenções ou despesas para visualizar a evolução." /> : <div className="h-56"><ResponsiveContainer width="100%" height="100%"><AreaChart data={spendHistory} margin={{ top: 10, right: 4, bottom: 0, left: -20 }}><defs><linearGradient id="spend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.34}/><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} stroke="rgb(var(--line))" strokeOpacity={0.55}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(1)}k` : String(v)}/><Tooltip formatter={(value) => [n(String(value)).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}), 'Gastos']} contentStyle={{ background:'rgb(var(--panel-raised))', border:'1px solid rgb(var(--line))', borderRadius:'12px', fontSize:'12px' }}/><Area type="monotone" dataKey="value" stroke="#a78bfa" strokeWidth={2} fill="url(#spend)" activeDot={{ r: 4, fill:'#a78bfa', stroke:'rgb(var(--bg))', strokeWidth:2 }}/></AreaChart></ResponsiveContainer></div>}
      </section>
      <section className="card"><div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Visão geral</p><h2 className="mt-1 font-semibold">Seu mês</h2></div><Clock3 size={18} className="text-brand"/></div><div className="space-y-2"><div className="summary-row"><span>Tarefas concluídas</span><b>{completedTasks.length}</b></div><div className="summary-row"><span>Metas ativas</span><b>{goals.length}</b></div><div className="summary-row"><span>Cursos em andamento</span><b>{activeCourses.length}</b></div><div className="summary-row"><span>Itens em progresso</span><b>{current.length}</b></div></div></section>
    </div>

    <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <section className="card"><div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Metas</p><h2 className="mt-1 font-semibold">Objetivos ativos</h2></div><Target size={18} className="text-brand"/></div>{goals.slice(0,3).map(r=>{const pct=Math.min(100,n(r.atual)/Math.max(1,n(r.alvo))*100);return <div key={r.id} className="mb-3"><div className="mb-1.5 flex justify-between text-sm"><span className="truncate pr-2">{r.titulo}</span><span className="text-muted">{pct.toFixed(0)}%</span></div><progress className="h-1.5 w-full" value={pct} max={100}/></div>})}{!goals.length&&<p className="text-sm text-muted">Nenhuma meta cadastrada.</p>}</section>
      <section className="card"><div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Conhecimento</p><h2 className="mt-1 font-semibold">Estudos</h2></div><GraduationCap size={18} className="text-brand"/></div>{activeCourses.slice(0,3).map(r=><div key={r.id} className="mb-3"><div className="mb-1.5 flex justify-between text-sm"><span className="truncate pr-2">{r.titulo}</span><span className="text-muted">{r.progresso||0}%</span></div><progress className="h-1.5 w-full" value={n(r.progresso)} max={100}/></div>)}{!activeCourses.length&&<p className="text-sm text-muted">Nenhum curso em andamento.</p>}</section>
      <section className="card"><div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Garagem</p><h2 className="mt-1 font-semibold">Veículos</h2></div><Bike size={18} className="text-brand"/></div>{d.motos.length?<div className="space-y-2">{d.motos.map(m=><Link key={m.id} to="/garagem" className="flex items-center justify-between rounded-xl border border-line bg-bg px-3 py-3"><span className="font-medium">{m.apelido||m.modelo}</span><span className="text-sm text-muted">{n(m.km).toLocaleString('pt-BR')} km</span></Link>)}</div>:<Link to="/garagem" className="btn w-full">Cadastrar motocicleta</Link>}</section>
    </div>
  </div>
}
