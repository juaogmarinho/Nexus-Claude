import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ChevronDown, Menu, Moon, PanelLeft, Search, Sun, X } from 'lucide-react'
import { groups } from './nav'
import { checkSavedAccess, migrateLegacyData, store, type Settings, type Rec } from './db'
import { Dashboard } from './dashboard'
import { Config, Soon } from './pages'
import { GaragePremium as Garage } from './garage-premium'
import { PersonalFinance } from './finance-personal'
import { Library } from './library'
import { kinds, allKeys, lists } from './db'
import { Tasks, CalendarPage, Knowledge, QuickNotes, Analytics } from './modules'
import { CoursesPremium as Courses } from './courses-premium'
import { GoalsPremium as Goals } from './goals-premium'
import { NetworkAccess } from './network-access'
import Aurora from './components/Aurora'
import './index.css'

const Page = ({ children }: { children: React.ReactNode }) => <div key={useLocation().pathname} className="page mx-auto max-w-6xl">{children}</div>
const read = () => { try { return localStorage.getItem('nexus-mini') === '1' } catch { return false } }

function App() {
  const [mini, setMini] = useState(read)
  const shrink = () => { setMini(!mini); try { localStorage.setItem('nexus-mini', mini ? '0' : '1') } catch { /* sem armazenamento */ } }
  const [s, setS] = useState<Settings>()
  const [accessReady, setAccessReady] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [accessError, setAccessError] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [menu, setMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{ key: string; rec: Rec }[]>([])

  useEffect(() => {
    let active = true
    checkSavedAccess().then(value => {
      if (active) { setAuthorized(value); setAccessError(''); setAccessReady(true) }
    }).catch(e => {
      if (active) { setAccessError(e instanceof Error ? e.message : 'Servidor local indisponível.'); setAccessReady(true) }
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    const expire = () => { setAuthorized(false); setS(undefined); setError(''); setAccessError('A chave foi recusada. Conecte novamente.') }
    window.addEventListener('nexus-access-expired', expire)
    return () => window.removeEventListener('nexus-access-expired', expire)
  }, [])
  useEffect(() => {
    if (!authorized) return
    let active = true
    migrateLegacyData().then(() => store.load()).then(value => {
      if (active) { setS(value); setError('') }
    }).catch(e => {
      if (active) setError(`Não foi possível carregar o banco local: ${e instanceof Error ? e.message : 'erro desconhecido'}`)
    })
    return () => { active = false }
  }, [authorized])
  useEffect(() => {
    if (!s) return
    const resolveDark = () => s.theme === 'dark' || s.theme === 'amoled' || (s.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    const apply = () => {
      const dark = resolveDark()
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.classList.toggle('light', !dark)
      document.documentElement.dataset.theme = s.theme
      if (s.theme === 'amoled') document.documentElement.dataset.amoled = 'true'
      else document.documentElement.dataset.amoled = 'false'
      document.documentElement.dataset.density = s.density
      document.documentElement.dataset.highContrast = String(s.highContrast)
      document.documentElement.dataset.reducedMotion = String(s.reducedMotion)
      document.documentElement.dataset.largerText = String(s.largerText)
      document.documentElement.style.setProperty('--radius', `${Math.max(8, Math.min(28, s.radius))}px`)
      const accents: Record<string,string> = { violet:'#8b5cf6', blue:'#3b82f6', green:'#22c55e', red:'#ef4444', orange:'#f97316', pink:'#ec4899', cyan:'#06b6d4', yellow:'#eab308' }
      document.documentElement.style.setProperty('--accent-hex', s.accent === 'custom' ? s.customColor : accents[s.accent])
      const hex = s.accent === 'custom' ? s.customColor : accents[s.accent]
      const rgb = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
      if (rgb) document.documentElement.style.setProperty('--brand', `${parseInt(rgb[1],16)} ${parseInt(rgb[2],16)} ${parseInt(rgb[3],16)}`)
      document.documentElement.style.removeProperty('font-size')
      const safeScale = Math.max(90, Math.min(115, s.fontScale)) / 100
document.documentElement.style.setProperty('--nexus-font-scale', String(s.largerText ? Math.min(1.15, safeScale * 1.08) : safeScale))
      try { localStorage.setItem('nexus-settings-preboot', JSON.stringify(s)) } catch {}
    }
    apply()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener?.('change', apply)
    return () => media.removeEventListener?.('change', apply)
  }, [s])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 3000); return () => clearTimeout(t) }, [msg])
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    if (!searchOpen) return
    Promise.all(allKeys.map(key => lists.load(key).then(records => records.map(rec => ({ key, rec }))))).then(groups => setSearchResults(groups.flat())).catch(() => setSearchResults([]))
  }, [searchOpen])

  if (!accessReady) return <div aria-label="Carregando" className="m-6 h-40 animate-pulse rounded-xl bg-panel" />
  if (!authorized) return <NetworkAccess error={accessError} onUnlock={() => { setAccessError(''); setAuthorized(true) }} />
  if (error) return <p role="alert" className="p-6">{error}</p>
  if (!s) return <div aria-label="Carregando" className="m-6 h-40 animate-pulse rounded-xl bg-panel" />

  const update = async (next: Settings, ok?: string) => {
    try { await store.save(next); setS(next); if (ok) setMsg(ok) }
    catch { setMsg('Falha ao salvar. Tente de novo.') }
  }
  const toggle = (t: string) => update({ ...s, collapsed: s.collapsed.includes(t) ? s.collapsed.filter(x => x !== t) : [...s.collapsed, t] })

  return (
    <HashRouter>
      <div className="relative min-h-screen overflow-x-hidden md:flex">
        <Aurora className="pointer-events-none fixed inset-x-0 top-0 z-0 h-64 opacity-30" colorStops={["#1e1b4b", "#7c3aed", "#c4b5fd"]} amplitude={0.45} blend={0.35} speed={0.35} opacity={0.16} mouseInteraction={false} />
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-panel/90 px-4 backdrop-blur-xl md:hidden">
          <strong className="flex items-center gap-2 tracking-[.16em]"><span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-violet-400 to-violet-700 text-xs text-white shadow-lg shadow-violet-900/20">N</span>NEXUS</strong>
          <button className="btn" aria-label="Abrir menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu size={18} /></button>
        </header>
        {menu && <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setMenu(false)} />}
        <aside className={`sidebar-scroll fixed inset-y-0 left-0 z-40 w-[248px] shrink-0 overflow-y-auto border-r border-line bg-panel p-3 shadow-2xl shadow-black/10 transition-[width,transform] duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${menu ? '' : '-translate-x-full'} ${mini ? 'md:w-[72px]' : 'md:w-[248px]'}`}>
          <div className={`mb-6 flex h-10 items-center gap-2 px-1 ${mini ? 'md:flex-col md:h-auto md:gap-2' : ''}`}>
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-violet-300/20 bg-gradient-to-br from-violet-400 via-violet-600 to-violet-900 text-[15px] font-bold text-white shadow-lg shadow-violet-950/20">N</span>
            <div className={`mr-auto ${mini ? 'md:hidden' : ''}`}><strong className="block text-sm tracking-[.18em]">NEXUS</strong><span className="block text-[10px] text-muted">Personal Hub</span></div>
            <button className="btn !p-2" title="Buscar (Ctrl+K)" aria-label="Busca global" onClick={() => setSearchOpen(true)}><Search size={15}/></button>
            <button className="btn !p-2" aria-label="Alternar tema" title="Alternar tema" onClick={() => update({...s,theme:s.theme==='light'?'dark':'light',accent:s.accent}, s.theme==='light'?'Tema escuro aplicado':'Tema claro aplicado')}>{s.theme==='light'?<Moon size={15}/>:<Sun size={15}/>}</button>
            <button className="btn !hidden !p-2 md:!inline-flex" aria-label="Recolher ou expandir menu" aria-pressed={mini} onClick={shrink}><PanelLeft size={15} /></button>
          </div>
          {groups.map(g => {
            const closed = !mini && s.collapsed.includes(g.title)
            return <nav key={g.title} aria-label={g.title} className="mb-3">
              <button className={`mb-1 flex w-full justify-between px-2 py-2 text-[10px] font-semibold uppercase tracking-[.12em] text-muted hover:text-ink ${mini ? 'md:hidden' : ''}`} aria-expanded={!closed} onClick={() => toggle(g.title)}>
                {g.title}<ChevronDown size={14} className={closed ? '-rotate-90' : ''} />
              </button>
              {!closed && g.items.map(({ path, label, icon: Icon }) => (
                <NavLink key={path} to={path} end title={label} aria-label={label} onClick={() => setMenu(false)}
                  className={({ isActive }) => `relative mb-0.5 flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition ${mini ? 'md:justify-center' : ''} ${isActive ? 'border border-violet-500/10 bg-violet-500/10 font-medium text-brand before:absolute before:-left-[13px] before:h-5 before:w-[2px] before:rounded-full before:bg-violet-400' : 'text-muted hover:bg-line/45 hover:text-ink'}`}>
                  <Icon size={17} className="shrink-0" /><span className={mini ? 'md:hidden' : ''}>{label}</span>
                </NavLink>
              ))}
            </nav>
          })}
          <NavLink to="/configuracoes" onClick={() => setMenu(false)} className={`mt-4 flex items-center gap-3 border-t border-line px-1 pt-3 ${mini ? 'md:justify-center' : ''}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-400/90 to-violet-800 text-xs font-bold text-white">{(s.name.trim()[0] || 'U').toUpperCase()}</span>
            <span className={`min-w-0 ${mini ? 'md:hidden' : ''}`}><b className="block truncate text-sm">{s.name || 'Meu perfil'}</b><small className="block text-[11px] text-muted">Configurações</small></span>
          </NavLink>
        </aside>
        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 md:px-8 md:pb-8 md:pt-7 xl:px-10">
          <Page><Routes>
            <Route path="/" element={<Dashboard name={s.name} />} />
            <Route path="/configuracoes" element={<Config s={s} update={update} />} />
            <Route path="/tarefas" element={<Tasks />} /><Route path="/metas" element={<Goals />} /><Route path="/calendario" element={<CalendarPage />} />
            <Route path="/estudos" element={<Navigate to="/cursos" replace />} />
            <Route path="/cursos" element={<Courses />} /><Route path="/knowledge" element={<Knowledge />} /><Route path="/notas" element={<QuickNotes />} />
            <Route path="/estatisticas" element={<Analytics />} />
            {groups.flatMap(g => g.items).filter(x => x.phase && ![2,3,4,5,6].includes(x.phase)).map(x => <Route key={x.path} path={x.path} element={<Soon item={x} />} />)}
            {kinds.map(k => <Route key={k} path={`/${k}`} element={<Library key={k} kind={k} />} />)}
            <Route path="/garagem" element={<Garage key="g" initial="manut" />} />
            <Route path="/financas-pessoais" element={<PersonalFinance />} />
            <Route path="/financas-moto" element={<PersonalFinance />} />
            <Route path="*" element={<p>Página não encontrada. Escolha uma seção no menu.</p>} />
          </Routes></Page>
        </main>
        <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-line bg-panel/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
          {groups.flatMap(g => g.items).filter(x => ['/', '/livros', '/mangas', '/animes', '/garagem', '/configuracoes'].includes(x.path)).map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end className={({ isActive }) => `flex flex-col items-center gap-1 py-2 text-[11px] ${isActive ? 'text-brand' : 'text-muted'}`}>
              <Icon size={22} />{path === '/configuracoes' ? 'Ajustes' : path === '/garagem' ? 'Garagem' : label}
            </NavLink>
          ))}
        </nav>
        {searchOpen && <div className="modal !items-start pt-20" onMouseDown={() => setSearchOpen(false)}>
          <div role="dialog" aria-modal="true" className="sheet !max-w-xl !rounded-2xl !p-3" onMouseDown={e => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-line px-2 pb-3"><Search size={18} className="text-muted" /><input autoFocus className="min-w-0 flex-1 bg-transparent py-2 outline-none" placeholder="Buscar em todos os módulos…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /><button className="btn !p-2" aria-label="Fechar busca" onClick={() => setSearchOpen(false)}><X size={16}/></button></div>
            <div className="max-h-96 overflow-y-auto p-2">
              {searchResults.filter(({ rec }) => `${rec.titulo || rec.nome || rec.modelo || rec.apelido || rec.conteudo || ''} ${rec.tags || rec.genero || ''}`.toLowerCase().includes(searchQuery.toLowerCase())).slice(0,20).map(({ key, rec }) => {
                const route = kinds.includes(key as typeof kinds[number]) ? `/${key}` : key === 'motos' || key === 'manut' || key === 'pecas' || key === 'abast' || key === 'gastos' ? '/garagem' : key === 'tarefas' ? '/tarefas' : key === 'metas' ? '/metas' : key === 'eventos' ? '/calendario' : key === 'cursos' || key === 'sessoes-estudo' ? '/cursos' : key === 'knowledge' ? '/knowledge' : '/notas'
                return <button key={`${key}-${rec.id}`} className="row" onClick={() => { setSearchOpen(false); window.location.hash = `#${route}` }}><span><b className="block">{rec.titulo || rec.nome || rec.modelo || rec.apelido || rec.tipo || 'Registro'}</b><small className="text-muted">{key}</small></span></button>
              })}
              {searchQuery && searchResults.filter(({ rec }) => `${rec.titulo || rec.nome || rec.modelo || rec.apelido || rec.conteudo || ''}`.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && <p className="p-6 text-center text-muted">Nenhum resultado.</p>}
              {!searchQuery && <p className="p-4 text-center text-xs text-muted">Digite para buscar livros, motos, tarefas e outros registros.</p>}
            </div>
          </div>
        </div>}
        <div role="status" aria-live="polite" className="fixed bottom-20 right-4 z-[70] md:bottom-5">{msg && <p className="rounded-xl border border-violet-500/25 bg-panel px-4 py-3 text-sm shadow-2xl shadow-violet-950/20 backdrop-blur-xl">{msg}</p>}</div>
      </div>
    </HashRouter>
  )
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
