import { LayoutDashboard, Calendar, CheckSquare, Target, BookOpen, Library, Tv, Bike, Wallet, GraduationCap, MonitorPlay, FileText, StickyNote, BarChart3, Settings, type LucideIcon } from 'lucide-react'
export interface Item { path: string; label: string; icon: LucideIcon; phase?: number }
const i = (path: string, label: string, icon: LucideIcon, phase?: number): Item => ({ path, label, icon, phase })
export const groups: { title: string; items: Item[] }[] = [
  { title: 'Principal', items: [i('/', 'Dashboard', LayoutDashboard), i('/calendario', 'Calendário', Calendar, 5), i('/tarefas', 'Tarefas', CheckSquare, 5), i('/metas', 'Metas', Target, 5)] },
  { title: 'Biblioteca', items: [i('/livros', 'Livros', BookOpen, 2), i('/mangas', 'Mangás', Library, 2), i('/animes', 'Animes', Tv, 2)] },
  { title: 'Pessoal', items: [i('/garagem', 'Minha Garagem', Bike, 3), i('/financas-pessoais', 'Finanças Pessoais', Wallet, 3)] },
  { title: 'Conhecimento', items: [i('/cursos', 'Cursos', MonitorPlay, 4), i('/knowledge', 'Knowledge Base', FileText, 4), i('/notas', 'Quick Notes', StickyNote, 4)] },
  { title: 'Análise', items: [i('/estatisticas', 'Estatísticas', BarChart3, 6)] },
  { title: 'Sistema', items: [i('/configuracoes', 'Configurações', Settings)] },
]
