import type { LucideIcon } from 'lucide-react'
import SpotlightCard from './components/SpotlightCard'
import CountUp from './components/CountUp'
import BlurText from './components/BlurText'

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: React.ReactNode }) {
  return <header className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
      <h1 className="page-title"><BlurText text={title} animateBy="words" direction="top" delay={35} stepDuration={0.55} blur={7} distance={18} trigger="load" className="inline-block" /></h1>
      {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </header>
}

export function StatCard({ icon: Icon, label, value, detail, to, tone = 'brand', count, prefix = '', decimals = 0 }: { icon: LucideIcon; label: string; value: string; detail?: string; to?: string; tone?: 'brand' | 'blue' | 'green' | 'amber'; count?: number; prefix?: string; decimals?: number }) {
  const colors = { brand: 'text-violet-400 bg-violet-500/10', blue: 'text-sky-400 bg-sky-500/10', green: 'text-emerald-400 bg-emerald-500/10', amber: 'text-amber-400 bg-amber-500/10' }
  const content = <>
    <div className="mb-5 flex items-start justify-between gap-3"><span className={`grid h-9 w-9 place-items-center rounded-xl ${colors[tone]}`}><Icon size={17}/></span>{detail && <span className="badge">{detail}</span>}</div>
    <p className="text-[26px] font-semibold tracking-tight">{count !== undefined ? <CountUp to={count} from={0} duration={0.9} easing="easeOut" trigger="view" separator="." prefix={prefix} decimals={decimals} className="tabular-nums" /> : value}</p>
    <p className="mt-1 text-xs font-medium text-muted">{label}</p>
  </>
  const cardClass = '!rounded-2xl !border-line/80 !p-4 !shadow-none'
  const activeTheme = document.documentElement.classList.contains('dark') ? 'dark' as const : 'light' as const
  return to ? <a href={`#${to}`} className="block"><SpotlightCard theme={activeTheme} spotlightColor="rgba(167,139,250,0.95)" intensity={0.11} className={`${cardClass} lift`}>{content}</SpotlightCard></a>
    : <SpotlightCard theme={activeTheme} spotlightColor="rgba(167,139,250,0.75)" intensity={0.09} className={cardClass}>{content}</SpotlightCard>
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return <div className="card flex min-h-52 flex-col items-center justify-center border-dashed px-6 text-center">
    <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand"><Icon size={20}/></span>
    <h2 className="font-semibold">{title}</h2><p className="mt-1 max-w-sm text-sm text-muted">{description}</p>{action && <div className="mt-4">{action}</div>}
  </div>
}

export function Tabs({ items, value, onChange }: { items: [string,string][]; value: string; onChange: (value:string)=>void }) {
  return <div className="flex w-full gap-1 overflow-x-auto rounded-xl border border-line bg-panel p-1 sm:w-auto">
    {items.map(([key,label]) => <button key={key} className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${value===key?'bg-brand/12 text-brand shadow-sm':'text-muted hover:text-ink'}`} aria-pressed={value===key} onClick={()=>onChange(key)}>{label}</button>)}
  </div>
}
