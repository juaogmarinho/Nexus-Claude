import initSqlJs from 'sql.js'
import sqliteWasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import sqliteSchema from '../database/schema.sql?raw'

export type Theme = 'dark' | 'light' | 'amoled' | 'auto'
export type Accent = 'violet' | 'blue' | 'green' | 'red' | 'orange' | 'pink' | 'cyan' | 'yellow' | 'custom'
export type Density = 'compact' | 'balanced' | 'spacious'
export interface Settings {
  name: string
  theme: Theme
  collapsed: string[]
  accent: Accent
  customColor: string
  density: Density
  radius: number
  fontScale: number
  reducedMotion: boolean
  highContrast: boolean
  largerText: boolean
  sidebarWidth: number
}
export const defaults: Settings = { name: '', theme: 'light', collapsed: [], accent: 'violet', customColor: '#8b5cf6', density: 'balanced', radius: 16, fontScale: 100, reducedMotion: false, highContrast: false, largerText: false, sidebarWidth: 248 }

const openIndexedDb = (name: string, storeName: string) => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(name, 1)
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName)
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

async function indexedDbRead<T>(name: string, storeName: string, key: string): Promise<T | undefined> {
  const db = await openIndexedDb(name, storeName)
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly')
    const request = tx.objectStore(storeName).get(key)
    tx.oncomplete = () => { db.close(); resolve(request.result as T | undefined) }
    tx.onabort = () => { db.close(); reject(tx.error) }
  })
}

const readLegacy = <T>(key: string) => indexedDbRead<T>('nexus', 'kv', key)
const oldSqliteFile = () => indexedDbRead<ArrayBuffer>('nexus-sqlite', 'files', 'database')
const accessKeyName = 'nexus-access-key'

async function responseError(response: Response): Promise<Error> {
  const body = await response.json().catch(() => undefined) as { error?: string } | undefined
  return new Error(body?.error || `Falha na API local (${response.status}).`)
}

export async function checkSavedAccess(): Promise<boolean> {
  return true
}

export async function verifyAccessKey(key: string): Promise<void> {
  const response = await fetch('/api/auth', { headers: { Authorization: `Bearer ${key}` } })
  if (!response.ok) throw await responseError(response)
  sessionStorage.setItem(accessKeyName, key)
}

async function apiRequest(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
  const response = await fetch(path, { ...init, headers })
  if (!response.ok) throw await responseError(response)
  return response
}

async function loadValue<T>(key: string): Promise<T | undefined> {
  const response = await apiRequest(`/api/data?key=${encodeURIComponent(key)}`)
  const result = await response.json() as { found: boolean; value?: T }
  return result.found ? result.value : undefined
}

async function saveValue(key: string, value: unknown): Promise<void> {
  await apiRequest(`/api/data?key=${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  })
}

export const store = {
  load: async (): Promise<Settings> => {
    const stored = await loadValue<Partial<Settings>>('settings')
    const safe = { ...defaults, ...(stored ?? {}) }
    if (!['dark','light','amoled','auto'].includes(safe.theme)) safe.theme = 'dark'
    return safe
  },
  save: (v: Settings) => saveValue('settings', v),
}

export function migrateLegacyData(): Promise<void> {
  return (async () => {
    const entries = new Map<string, unknown>()
    const oldSettings = await readLegacy<Partial<Settings>>('settings')
    if (oldSettings) entries.set('settings', oldSettings)
    for (const key of allKeys) {
      const records = await readLegacy<Rec[]>(key)
      if (records?.length) entries.set(key, records)
    }

    const file = await oldSqliteFile()
    if (file) {
      const SQL = await initSqlJs({ locateFile: () => sqliteWasmUrl })
      const db = new SQL.Database(new Uint8Array(file))
      try {
        const result = db.exec('SELECT key, value_json FROM app_data')
        for (const row of result[0]?.values ?? []) {
          const key = String(row[0])
          if (key === 'settings' || allKeys.includes(key)) entries.set(key, JSON.parse(String(row[1])))
        }
      } finally {
        db.close()
      }
    }

    await apiRequest('/api/migrate', {
      method: 'POST',
      body: JSON.stringify({ entries: Array.from(entries, ([key, value]) => ({ key, value })) }),
    })
  })()
}

export function parseBackup(text: string): Settings {
  const d = JSON.parse(text)
  const s = d?.settings
  if (d?.app !== 'nexus' || typeof s?.name !== 'string' || !['dark', 'light', 'amoled', 'auto'].includes(s.theme) ||
      (s.accent !== undefined && !['violet','blue','green','red','orange','pink','cyan','yellow','custom'].includes(s.accent)) ||
      (s.density !== undefined && !['compact','balanced','spacious'].includes(s.density)) ||
      (typeof s.radius !== 'undefined' && (typeof s.radius !== 'number' || s.radius < 8 || s.radius > 28)) ||
      !Array.isArray(s.collapsed) || !s.collapsed.every((x: unknown) => typeof x === 'string'))
    throw new Error('Arquivo não é um backup válido do NEXUS.')
  return { ...defaults, name: s.name, theme: s.theme, collapsed: s.collapsed, accent: s.accent ?? 'violet', customColor: s.customColor ?? '#8b5cf6', density: s.density ?? 'balanced', radius: s.radius ?? 16, fontScale: s.fontScale ?? 100, reducedMotion: s.reducedMotion ?? false, highContrast: s.highContrast ?? false, largerText: s.largerText ?? false, sidebarWidth: s.sidebarWidth ?? 248 }
}

export type Kind = 'livros' | 'mangas' | 'animes'
export const kinds: Kind[] = ['livros', 'mangas', 'animes']
export type Rec = Record<string, string>
export const lists = {
  load: async (k: string) => (await loadValue<Rec[]>(k)) ?? [],
  save: (k: string, v: Rec[]) => saveValue(k, v),
}
export const allKeys = [...kinds, 'motos', 'manut', 'pecas', 'abast', 'gastos', 'documentos', 'lembretes', 'contas-financeiras', 'movimentacoes-financeiras', 'cartoes-financeiros', 'orcamentos-financeiros', 'metas-financeiras', 'investimentos-financeiros', 'agendamentos-financeiros', 'metas-etapas', 'metas-tarefas', 'metas-habitos', 'metas-historico', 'metas-categorias', 'metas-conquistas', 'tarefas', 'metas', 'eventos', 'cursos', 'sessoes-estudo', 'notas', 'knowledge']
export function parseLibrary(text: string): Partial<Record<string, Rec[]>> {
  const lib = JSON.parse(text).library ?? {}
  for (const k of allKeys) if (lib[k] !== undefined && !(Array.isArray(lib[k]) && lib[k].every((r: unknown) =>
    r !== null && typeof r === 'object' && 'id' in r && Object.values(r).every(v => typeof v === 'string'))))
    throw new Error('A biblioteca do backup está corrompida.')
  return lib
}
