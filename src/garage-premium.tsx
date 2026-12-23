import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Pie, PieChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Bike, CalendarDays, CheckCircle2, ChevronDown, Clock3, Download, Ellipsis, FileText, Fuel, Gauge, Pencil, Plus, ReceiptText, ShieldAlert, Trash2, Upload, Wallet, Wrench } from 'lucide-react'
import { motion } from 'motion/react'
import { lists, type Rec } from './db'
import { EmptyState, PageHeader, StatCard, Tabs } from './ui'

const n=(v?:string)=>Number(v)||0
const brl=(v:number)=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const day=(v?:string)=>v?v.split('-').reverse().join('/'):'Sem data'
const uid=()=>crypto.randomUUID()
const monthKey=(d=new Date())=>d.toLocaleDateString('sv').slice(0,7)

type Key='motos'|'manut'|'pecas'|'abast'|'gastos'|'documentos'|'lembretes'
const keys:Key[]=['motos','manut','pecas','abast','gastos','documentos','lembretes']

type FormKey=Exclude<Key,'documentos'|'lembretes'>
type Field=[key:string,label:string,type?:'number'|'date'|'area'|'file'|string[],required?:boolean]
const forms:Record<FormKey,Field[]>={
  motos:[['apelido','Nome personalizado'],['fabricante','Marca',undefined,true],['modelo','Modelo',undefined,true],['versao','Versão'],['ano','Ano de fabricação','number'],['anoModelo','Ano modelo','number'],['cor','Cor'],['placa','Placa'],['renavam','RENAVAM'],['chassi','Chassi'],['aquisicao','Data de aquisição','date'],['valor','Valor de aquisição (R$)','number'],['kmInicial','Quilometragem inicial','number'],['km','Quilometragem atual','number',true],['combustivel','Combustível',['Gasolina','Etanol','Flex','Diesel','Elétrico']],['tanque','Capacidade do tanque (L)','number'],['status','Status',['Em uso','Parado','Em manutenção','Vendido']],['foto','Foto principal'],['obs','Observações','area']],
  manut:[['tipo','Nome do serviço',['Troca de óleo','Filtro de óleo','Filtro de ar','Relação','Pneus','Pastilhas de freio','Fluido de freio','Vela de ignição','Revisão geral','Ajuste de válvulas','Bateria','Outros'],true],['categoria','Categoria',['Preventiva','Corretiva','Pneus','Suspensão','Freios','Elétrica','Outros']],['data','Data','date',true],['km','Quilometragem','number',true],['mao','Mão de obra (R$)','number'],['valorPecas','Valor das peças (R$)','number'],['oficina','Oficina ou profissional'],['garantia','Garantia até','date'],['intKm','Repetir a cada (km)','number'],['intMeses','Repetir a cada (meses)','number'],['proxKm','Próxima manutenção (km)','number'],['proxData','Próxima manutenção (data)','date'],['pecas','Peças utilizadas'],['desc','Descrição e observações','area']],
  pecas:[['nome','Nome da peça',undefined,true],['categoria','Categoria'],['fabricante','Fabricante'],['codigo','Código'],['preco','Valor (R$)','number'],['data','Data da compra','date'],['kmInstalacao','Quilometragem da instalação','number'],['vidaUtil','Vida útil estimada (km)','number'],['proxSubstituicao','Próxima substituição (km)','number'],['fornecedor','Fornecedor'],['garantia','Garantia até','date'],['status','Status',['Desejada','Comprada','Em estoque','Instalada','Substituída']],['manutencao','Manutenção relacionada'],['obs','Notas','area']],
  abast:[['data','Data','date',true],['km','Quilometragem','number',true],['litros','Litros','number',true],['preco','Valor por litro (R$)','number',true],['combustivel','Combustível',['Gasolina','Etanol','Flex','Diesel']],['tanque','Tanque cheio',['Sim','Não'],true],['posto','Posto'],['obs','Observações','area']],
  gastos:[['tipo','Tipo',['Despesa','Receita'],true],['categoria','Categoria',['Combustível','Manutenção preventiva','Manutenção corretiva','Pneus','Documentação','Seguro','Impostos','Acessórios','Lavagem','Estacionamento','Multas','Outros gastos'],true],['data','Data','date',true],['valor','Valor (R$)','number',true],['km','Quilometragem','number'],['pagamento','Forma de pagamento',['Dinheiro','Débito','Crédito','PIX','Transferência','Outros']],['desc','Descrição'],['obs','Observações','area']]
}

const addMonths=(date:string,months:number)=>{const d=new Date(`${date}T12:00:00`);d.setMonth(d.getMonth()+months);return d.toLocaleDateString('sv')}

export function GaragePremium({initial}:{initial:string}){
 const [data,setData]=useState<Record<Key,Rec[]>>()
 const [motoId,setMotoId]=useState('')
 const [tab,setTab]=useState(initial==='resumo'?'resumo':initial)
 const [edit,setEdit]=useState<{key:Key;rec:Rec}|undefined>()
 const [error,setError]=useState('')
 const [period,setPeriod]=useState(monthKey())
 const [menu,setMenu]=useState(false)

 useEffect(()=>{Promise.all(keys.map(k=>lists.load(k))).then(v=>setData(Object.fromEntries(keys.map((k,i)=>[k,v[i]])) as Record<Key,Rec[]>)).catch(()=>setError('Não foi possível carregar os dados da garagem.'))},[])
 if(!data)return error?<p role="alert">{error}</p>:<div aria-label="Carregando garagem" className="h-56 animate-pulse rounded-3xl bg-panel"/>
 const alert=error&&<p role="alert" className="mb-3 text-sm text-red-500">{error}</p>

 const save=async(next:Partial<Record<Key,Rec[]>>)=>{try{for(const k of keys){const v=next[k];if(v)await lists.save(k,v)}setData({...data,...next});setError('');return true}catch{setError('Falha ao salvar. Tente novamente.');return false}}
 const moto=data.motos.find(r=>r.id===motoId)||data.motos[0]
 const of=(key:Key)=>moto?data[key].filter(r=>r.moto===moto.id):[]

 const open=(key:Key|'documentos'|'lembretes',rec:Rec={})=>{setError('');setEdit({key,rec})}
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!edit)return
  const {key,rec}=edit
  if(key==='motos'){for(const [field,, ,required] of forms.motos)if(required&&!rec[field]?.trim())return setError('Preencha os campos obrigatórios.')
    if(rec.km&&rec.kmInicial&&n(rec.km)<n(rec.kmInicial))return setError('A quilometragem atual não pode ser menor que a inicial.')
  }else if(key==='documentos'||key==='lembretes'){if(!rec.nome?.trim()&&!rec.titulo?.trim())return setError('Informe o nome do registro.')}else if(forms[key].some(([field,, ,required])=>required&&!rec[field]?.trim()))return setError('Preencha os campos obrigatórios.')
  const id=rec.id||uid();const full:Rec={...rec,id,...(key!=='motos'?{moto:moto?.id||''}:{})}
  let next:Partial<Record<Key,Rec[]>>={ [key]:rec.id?data[key].map(r=>r.id===id?full:r):[...data[key],full] }
  if(key!=='motos'&&n(full.km)>n(moto?.km)){next={...next,motos:data.motos.map(r=>r.id===moto?.id?{...r,km:full.km}:r)}}
  if(await save(next)){setEdit(undefined);if(key==='motos')setMotoId(id)}
 }
 const remove=async(key:Key,rec:Rec)=>{if(!confirm(key==='motos'?`Excluir ${rec.apelido||rec.modelo} e todos os registros vinculados?`:'Excluir este registro?'))return
  if(key==='motos')await save(Object.fromEntries(keys.map(k=>[k,data[k].filter(r=>r.id!==rec.id&&r.moto!==rec.id)])) as Partial<Record<Key,Rec[]>>)
  else await save({[key]:data[key].filter(r=>r.id!==rec.id)} as Partial<Record<Key,Rec[]>>)
 }

 if(!moto){
   if(edit?.key==='motos') return <div className="modal"><form role="dialog" aria-modal="true" onSubmit={submit} className="sheet !max-w-4xl !p-0">
     <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-5 py-4 backdrop-blur-xl"><div><p className="eyebrow">Minha Garagem</p><h1 className="mt-1 text-xl font-semibold">{edit.rec.id?'Editar':'Adicionar'} veículo</h1></div><button type="button" aria-label="Fechar" className="btn !h-9 !w-9 !p-0" onClick={()=>setEdit(undefined)}>×</button></header>
     <div className="p-5 sm:p-6">{error&&<p role="alert" className="mb-3 text-sm text-red-500">{error}</p>}<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
       {forms.motos.map(([field,label,type,required])=>{const p={className:'field mt-1',value:edit.rec[field]||'',required,onChange:(e:{target:{value:string}})=>setEdit({...edit,rec:{...edit.rec,[field]:e.target.value}})};return <label key={field} className={`text-sm ${type==='area'?'sm:col-span-2 lg:col-span-3':''}`}>{label}{required?' *':''}{Array.isArray(type)?<select {...p}><option value="">Selecione</option>{type.map(v=><option key={v}>{v}</option>)}</select>:type==='area'?<textarea rows={4} {...p}/>:<input type={type==='number'||type==='date'?type:'text'} min={type==='number'?0:undefined} step={type==='number'?'any':undefined}{...p}/>}</label>})}
     </div><div className="mt-5 flex justify-end gap-2 border-t border-line pt-4"><button type="button" className="btn" onClick={()=>setEdit(undefined)}>Cancelar</button><button className="btn-main">Salvar veículo</button></div></div>
   </form></div>
   return <><PageHeader eyebrow="Pessoal" title="Minha Garagem" subtitle="Gestão completa dos seus veículos" actions={<button className="btn-main" onClick={()=>open('motos',{fabricante:'Yamaha',modelo:'Crosser 150',status:'Em uso'})}><Plus size={16}/>Novo veículo</button>}/><EmptyState icon={Bike} title="Nenhum veículo cadastrado" description="Cadastre sua motocicleta ou carro para iniciar o histórico, os gastos e os lembretes." action={<button className="btn-main" onClick={()=>open('motos',{fabricante:'Yamaha',modelo:'Crosser 150',status:'Em uso'})}><Plus size={16}/>Cadastrar veículo</button>}/>{error&&<p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}</>
 }

 const maint=of('manut'),parts=of('pecas'),fuels=of('abast'),expenses=of('gastos'),documents=of('documentos'),reminders=of('lembretes')
 const usedParts=new Set(maint.map(r=>r.peca).filter(Boolean))
 const spent=[...maint.map(r=>({data:r.data,cat:r.categoria||'Manutenção',v:n(r.mao)+n(r.valorPecas)})),...fuels.map(r=>({data:r.data,cat:'Combustível',v:n(r.litros)*n(r.preco)})),...parts.filter(r=>r.status!=='Desejada'&&!usedParts.has(r.id)).map(r=>({data:r.data,cat:r.categoria||'Peças',v:n(r.preco)})),...expenses.map(r=>({data:r.data,cat:r.categoria||'Outros gastos',v:r.tipo==='Receita'?-n(r.valor):n(r.valor)}))]
 const sum=(prefix:string)=>spent.filter(r=>r.data?.startsWith(prefix)).reduce((a,r)=>a+r.v,0)
 const total=sum('')+n(moto.valor)
 const totalSpend=spent.reduce((a,r)=>a+r.v,0)

 const fills=[...fuels].sort((a,b)=>n(a.km)-n(b.km));let last=-1,litres=0,dist=0,usedLitres=0
 for(const f of fills){litres+=n(f.litros);if(f.tanque==='Sim'){if(last>=0&&n(f.km)>last){dist+=n(f.km)-last;usedLitres+=litres}last=n(f.km);litres=0}}
 const average=usedLitres?dist/usedLitres:0
 const currentKm=n(moto.km);const run=Math.max(0,currentKm-n(moto.kmInicial||undefined));const cpk=run&&totalSpend?totalSpend/run:0
 const due=maint.map(r=>{const km=n(r.proxKm)||(n(r.intKm)?n(r.km)+n(r.intKm):0);const date=r.proxData||(n(r.intMeses)&&r.data?addMonths(r.data,n(r.intMeses)):'');const late=(km>0&&currentKm>=km)||(!!date&&monthKey()>date.slice(0,7)&&false);const soon=km>0&&currentKm>=km-500||(!!date&&date<=new Date(Date.now()+30*86400000).toLocaleDateString('sv'));return{tipo:r.tipo,km,date,late,soon}}).filter(r=>r.km||r.date)
 const nextMaintenance=due.sort((a,b)=>(a.km||999999)-(b.km||999999))[0]

 const monthly=Array.from({length:6},(_,i)=>{const d=new Date();d.setMonth(d.getMonth()-5+i);const key=d.toLocaleDateString('sv').slice(0,7);return{mes:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),valor:sum(key)}})
 const categoryMap=spent.reduce<Record<string,number>>((a,r)=>({...a,[r.cat]:Math.max(0,(a[r.cat]||0)+r.v)}),{})
 const pie=Object.entries(categoryMap).map(([name,value])=>({name,value}))
 const colors=['#8b5cf6','#22c55e','#38bdf8','#f59e0b','#ef4444','#a1a1aa']

 const exportCsv=()=>{const rows=[['Tipo','Data','Categoria','Descrição','Valor','Quilometragem'],...spent.map(r=>['Movimento',r.data,r.cat,'',r.v.toFixed(2),''])];const csv=rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(';')).join('\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`garagem-${moto.apelido||moto.modelo}.csv`;a.click();URL.revokeObjectURL(a.href)}

 const tabsData:[string,string][]=[['resumo','Resumo'],['financas','Finanças'],['manut','Manutenções'],['pecas','Peças'],['abast','Abastecimentos'],['gastos','Outros gastos'],['historico','Histórico'],['documentos','Documentos'],['lembretes','Alertas'],['relatorios','Relatórios']]
 if(edit)return <div className="modal"><form role="dialog" aria-modal="true" onSubmit={submit} className="sheet !max-w-4xl !p-0">
  <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-5 py-4 backdrop-blur-xl"><div><p className="eyebrow">Minha Garagem</p><h1 className="mt-1 text-xl font-semibold">{edit.rec.id?'Editar':'Adicionar'} registro</h1></div><button type="button" className="btn !h-9 !w-9 !p-0" onClick={()=>setEdit(undefined)}>×</button></header>
  <div className="p-5 sm:p-6">{alert}<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
   {(edit.key==='motos'?forms.motos:edit.key==='documentos'||edit.key==='lembretes'?[]:forms[edit.key]).map(([field,label,type,required])=>{
    if(edit.key==='pecas'&&field==='manutencao')return <label key={field} className="text-sm">{label}<select className="field mt-1" value={edit.rec[field]||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,[field]:e.target.value}})}><option value="">Nenhuma</option>{maint.map(r=><option key={r.id} value={r.id}>{r.tipo} — {day(r.data)}</option>)}</select></label>
    const p={className:'field mt-1',value:edit.rec[field]||'',required,onChange:(e:{target:{value:string}})=>setEdit({...edit,rec:{...edit.rec,[field]:e.target.value}})}
    return <label key={field} className={`text-sm ${type==='area'?'sm:col-span-2 lg:col-span-3':''}`}>{label}{required?' *':''}{Array.isArray(type)?<select {...p}><option value="">Selecione</option>{type.map(v=><option key={v}>{v}</option>)}</select>:type==='area'?<textarea rows={4} {...p}/>:<input type={type==='number'||type==='date'?type:'text'} min={type==='number'?0:undefined} step={type==='number'?'any':undefined}{...p}/>}</label>
   })}
   {edit.key==='documentos'&&<>
    <label className="text-sm">Nome do documento *<input required className="field mt-1" value={edit.rec.nome||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,nome:e.target.value}})}/></label>
    <label className="text-sm">Categoria<select className="field mt-1" value={edit.rec.categoria||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,categoria:e.target.value}})}><option value="">Selecione</option>{['CRLV','Seguro','Nota fiscal','Manutenção','Manual','Licenciamento','Outro'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label className="text-sm">Data de emissão<input type="date" className="field mt-1" value={edit.rec.emissao||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,emissao:e.target.value}})}/></label>
    <label className="text-sm">Validade<input type="date" className="field mt-1" value={edit.rec.validade||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,validade:e.target.value}})}/></label>
    <label className="text-sm sm:col-span-2 lg:col-span-3">Arquivo (até 4 MB)<input type="file" className="field mt-1" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>4_000_000)return setError('O arquivo deve ter até 4 MB.');const r=new FileReader;r.onload=()=>setEdit(cur=>cur?{...cur,rec:{...cur.rec,arquivo:String(r.result),arquivoNome:f.name}}:cur);r.readAsDataURL(f)}}/></label>
   </>}
   {edit.key==='lembretes'&&<>
    <label className="text-sm">Título *<input required className="field mt-1" value={edit.rec.titulo||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,titulo:e.target.value}})}/></label>
    <label className="text-sm">Tipo<select className="field mt-1" value={edit.rec.tipo||'Manutenção'} onChange={e=>setEdit({...edit,rec:{...edit.rec,tipo:e.target.value}})}>{['Manutenção','Seguro','Licenciamento','Documento','IPVA','Outro'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label className="text-sm">Data prevista<input type="date" className="field mt-1" value={edit.rec.data||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,data:e.target.value}})}/></label>
    <label className="text-sm">Quilometragem prevista<input type="number" min="0" className="field mt-1" value={edit.rec.km||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,km:e.target.value}})}/></label>
    <label className="text-sm">Antecedência (dias)<input type="number" min="0" className="field mt-1" value={edit.rec.antecedencia||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,antecedencia:e.target.value}})}/></label>
    <label className="text-sm sm:col-span-2 lg:col-span-3">Observações<textarea rows={3} className="field mt-1" value={edit.rec.obs||''} onChange={e=>setEdit({...edit,rec:{...edit.rec,obs:e.target.value}})}/></label>
   </>}
  </div><div className="mt-5 flex justify-end gap-2 border-t border-line pt-4"><button type="button" className="btn" onClick={()=>setEdit(undefined)}>Cancelar</button><button className="btn-main">Salvar registro</button></div></div>
 </form></div>

 const timeline=[
  ...maint.map(r=>({id:r.id,date:r.data||'',km:r.km,kind:'Manutenção',title:r.tipo||'Manutenção',detail:r.oficina||r.desc||'',value:n(r.mao)+n(r.valorPecas),icon:Wrench})),
  ...fuels.map(r=>({id:r.id,date:r.data||'',km:r.km,kind:'Abastecimento',title:`${r.litros||'?'} L de ${r.combustivel||'combustível'}`,detail:r.posto||'',value:n(r.litros)*n(r.preco),icon:Fuel})),
  ...expenses.map(r=>({id:r.id,date:r.data||'',km:r.km,kind:r.categoria||'Despesa',title:r.desc||r.categoria||'Movimento',detail:r.pagamento||'',value:r.tipo==='Receita'?-n(r.valor):n(r.valor),icon:ReceiptText})),
  ...parts.filter(r=>r.status==='Instalada').map(r=>({id:r.id,date:r.data||'',km:r.kmInstalacao,kind:'Peça',title:r.nome||'Peça instalada',detail:r.fabricante||r.codigo||'',value:n(r.preco),icon:Bike}))
 ].sort((a,b)=>b.date.localeCompare(a.date))

 return <motion.div initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:.22}}>
  <PageHeader eyebrow="Pessoal" title={moto.apelido||moto.modelo} subtitle={`${moto.fabricante||''} ${moto.modelo}${moto.versao?` · ${moto.versao}`:''}${moto.anoModelo?` · ${moto.anoModelo}`:''}${moto.placa?` · ${moto.placa}`:''}`} actions={<>
   <select aria-label="Selecionar veículo" className="field !w-auto" value={moto.id} onChange={e=>setMotoId(e.target.value)}>{data.motos.map(r=><option key={r.id} value={r.id}>{r.apelido||r.modelo}</option>)}</select>
   <button className="btn !px-3" aria-label="Editar veículo" onClick={()=>open('motos',moto)}><Pencil size={16}/></button>
   <button className="btn !px-3" aria-label="Adicionar veículo" onClick={()=>open('motos',{status:'Em uso',fabricante:'Yamaha',modelo:'Crosser 150'})}><Plus size={16}/></button>
   <div className="relative"><button className="btn !px-3" aria-label="Mais ações" onClick={()=>setMenu(!menu)}><Ellipsis size={16}/></button>{menu&&<div className="absolute right-0 top-12 z-30 w-44 rounded-xl border border-line bg-panel p-1 shadow-2xl"><button className="row rounded-lg" onClick={exportCsv}><Download size={15}/>Exportar CSV</button><button className="row rounded-lg text-red-500" onClick={()=>remove('motos',moto)}><Trash2 size={15}/>Excluir veículo</button></div>}</div>
  </>} />

  <section className="relative mb-4 min-h-52 overflow-hidden rounded-3xl border border-line bg-panel">
   {moto.foto?<img src={moto.foto} alt={moto.modelo} className="absolute inset-0 h-full w-full object-cover opacity-55"/>:<div className="absolute inset-0 bg-gradient-to-br from-brand/15 via-panel to-bg"/>}
   {moto.foto&&<div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent"/>}
   <div className={`relative flex h-full min-h-52 items-end justify-between gap-4 p-5 sm:p-7 ${moto.foto?'text-white':'text-ink'}`}><div><span className={`badge ${moto.status==='Em manutenção'?'badge-warning':moto.status==='Vendido'?'badge-danger':'badge-success'}`}>{moto.status||'Em uso'}</span><h2 className={`mt-3 text-2xl font-semibold sm:text-3xl ${moto.foto?'text-white':'text-ink'}`}>{moto.fabricante} {moto.modelo}</h2><p className="mt-1 text-sm text-muted">{moto.versao||'Motocicleta'} · {moto.placa||'Placa não informada'}</p></div><div className={`hidden text-right sm:block ${moto.foto?'text-white':'text-ink'}`}><p className="text-xs text-muted">Quilometragem atual</p><p className="mt-1 text-3xl font-semibold">{currentKm.toLocaleString('pt-BR')} <span className="text-base text-muted">km</span></p></div></div>
  </section>

  <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
   <StatCard icon={Gauge} label="Quilometragem" value={`${currentKm.toLocaleString('pt-BR')} km`} tone="brand"/>
   <StatCard icon={Wallet} label="Gastos no mês" value={brl(sum(monthKey()))} tone="amber"/>
   <StatCard icon={Wallet} label="Gastos no ano" value={brl(sum(monthKey().slice(0,4)))} tone="blue"/>
   <StatCard icon={ReceiptText} label="Total investido" value={brl(total)} tone="green"/>
  </div>
  <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
   <StatCard icon={Fuel} label="Consumo médio" value={average?`${average.toFixed(1)} km/L`:'Sem dados'} tone="green"/>
   <StatCard icon={Clock3} label="Custo por km" value={cpk?brl(cpk):'Sem dados'} tone="amber"/>
   <StatCard icon={Wrench} label="Próxima manutenção" value={nextMaintenance?`${nextMaintenance.km?`${nextMaintenance.km.toLocaleString('pt-BR')} km`:day(nextMaintenance.date)}`:'Sem previsão'} tone="brand"/>
   <StatCard icon={CheckCircle2} label="Manutenções" value={String(maint.length)} tone="blue"/>
  </div>

  {due.some(r=>r.late||r.soon)&&<div className="mb-4 flex flex-wrap gap-2">{due.filter(r=>r.late||r.soon).slice(0,3).map(r=><button key={r.tipo} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${r.late?'border-red-500/30 bg-red-500/10 text-red-400':'border-amber-500/30 bg-amber-500/10 text-amber-300'}`} onClick={()=>setTab('manut')}><ShieldAlert size={14}/>{r.tipo}: {r.late?'vencida':'próxima'}</button>)}</div>}

  <div className="mb-4 overflow-x-auto"><Tabs items={tabsData} value={tab} onChange={setTab}/></div>
  {alert}

  {tab==='resumo'&&<div className="grid gap-4 lg:grid-cols-[1.35fr_.65fr]">
   <section className="card"><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Financeiro</p><h2 className="mt-1 font-semibold">Evolução dos gastos</h2></div><button className="btn !h-9 !px-3" onClick={()=>setTab('relatorios')}>Ver análise</button></div>{monthly.every(r=>r.valor===0)?<EmptyState icon={Wallet} title="Sem gastos registrados" description="Cadastre um abastecimento, manutenção ou despesa para acompanhar a evolução."/>:<div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly}><defs><linearGradient id="garage" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={.32}/><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} stroke="rgb(var(--line))"/><XAxis dataKey="mes" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(1)}k`:String(v)}/><Tooltip formatter={(v)=>brl(n(String(v)))}/><Area type="monotone" dataKey="valor" stroke="#a78bfa" fill="url(#garage)"/></AreaChart></ResponsiveContainer></div>}</section>
   <section className="card"><p className="eyebrow">Distribuição</p><h2 className="mt-1 mb-4 font-semibold">Gastos por categoria</h2>{pie.length?<div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>{pie.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Pie><Tooltip formatter={(v)=>brl(n(String(v)))}/></PieChart></ResponsiveContainer></div>:<p className="py-16 text-center text-sm text-muted">Nenhum gasto por categoria.</p>}</section>
  </div>}

 {(tab==='financas'||tab==='gastos')&&<div><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Movimentações</p><h2 className="mt-1 font-semibold">{tab==='financas'?'Financeiro':'Outros gastos'}</h2></div><button className="btn-main" onClick={()=>open(tab==='financas'?'gastos':'gastos',{tipo:'Despesa',categoria:tab==='financas'?'Outros gastos':'Outros',data:new Date().toLocaleDateString('sv')})}><Plus size={16}/>Novo lançamento</button></div>{expenses.length?<div className="space-y-2">{[...expenses].sort((a,b)=>(b.data||'').localeCompare(a.data||'')).map(r=><article key={r.id} className="card flex items-center gap-3 !p-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${r.tipo==='Receita'?'bg-emerald-500/10 text-emerald-400':'bg-violet-500/10 text-violet-300'}`}><ReceiptText size={17}/></span><div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{r.desc||r.categoria}</h3><p className="text-xs text-muted">{day(r.data)} · {r.pagamento||'Pagamento não informado'} · {r.km?n(r.km).toLocaleString('pt-BR')+' km':''}</p></div><b className={r.tipo==='Receita'?'text-emerald-400':'text-ink'}>{r.tipo==='Receita'?'+':'−'} {brl(n(r.valor))}</b><button className="btn !h-9 !w-9 !p-0" aria-label="Editar lançamento" onClick={()=>open('gastos',r)}><Pencil size={14}/></button><button className="btn !h-9 !w-9 !p-0 text-red-500" aria-label="Excluir lançamento" onClick={()=>remove('gastos',r)}><Trash2 size={14}/></button></article>)}</div>:<EmptyState icon={ReceiptText} title="Nenhum lançamento financeiro" description="Registre despesas, receitas e outros custos vinculados ao veículo."/>}</div>}

 {tab==='manut'&&<div><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Manutenções</p><h2 className="mt-1 font-semibold">Histórico preventivo e corretivo</h2></div><button className="btn-main" onClick={()=>open('manut',{data:new Date().toLocaleDateString('sv'),km:String(currentKm),categoria:'Preventiva'})}><Plus size={16}/>Nova manutenção</button></div>{maint.length?<div className="space-y-2">{[...maint].sort((a,b)=>(b.data||'').localeCompare(a.data||'')).map(r=><article key={r.id} className="card flex items-center gap-3 !p-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/10 text-violet-300"><Wrench size={17}/></span><div className="min-w-0 flex-1"><h3 className="font-semibold">{r.tipo}</h3><p className="truncate text-xs text-muted">{day(r.data)} · {n(r.km).toLocaleString('pt-BR')} km · {r.oficina||'Oficina não informada'}</p></div><b>{brl(n(r.mao)+n(r.valorPecas))}</b><button className="btn !h-9 !w-9 !p-0" onClick={()=>open('manut',r)}><Pencil size={14}/></button><button className="btn !h-9 !w-9 !p-0 text-red-500" onClick={()=>remove('manut',r)}><Trash2 size={14}/></button></article>)}</div>:<EmptyState icon={Wrench} title="Nenhuma manutenção registrada" description="Adicione serviços realizados e configure os próximos intervalos."/>}</div>}

 {tab==='pecas'&&<div><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Inventário</p><h2 className="mt-1 font-semibold">Peças e componentes</h2></div><button className="btn-main" onClick={()=>open('pecas',{status:'Comprada',data:new Date().toLocaleDateString('sv')})}><Plus size={16}/>Nova peça</button></div>{parts.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{parts.map(r=><article key={r.id} className="card"><div className="mb-3 flex justify-between"><span className="badge">{r.status||'Sem status'}</span><div className="flex gap-1"><button className="btn !h-8 !w-8 !p-0" onClick={()=>open('pecas',r)}><Pencil size={13}/></button><button className="btn !h-8 !w-8 !p-0 text-red-500" onClick={()=>remove('pecas',r)}><Trash2 size={13}/></button></div></div><h3 className="font-semibold">{r.nome}</h3><p className="mt-1 text-xs text-muted">{r.fabricante||r.categoria||'Peça'} · {r.codigo||'Sem código'}</p><p className="mt-4 text-lg font-semibold">{brl(n(r.preco))}</p></article>)}</div>:<EmptyState icon={Bike} title="Nenhuma peça cadastrada" description="Controle compras, instalações, garantias e substituições."/>}</div>}

 {tab==='abast'&&<div><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Combustível</p><h2 className="mt-1 font-semibold">Abastecimentos</h2></div><button className="btn-main" onClick={()=>open('abast',{data:new Date().toLocaleDateString('sv'),km:String(currentKm),tanque:'Sim'})}><Plus size={16}/>Abastecer</button></div>{fuels.length?<><div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard icon={Fuel} label="Consumo médio" value={average?`${average.toFixed(1)} km/L`:'Sem dados'} tone="green"/><StatCard icon={Wallet} label="Gasto mensal" value={brl(sum(monthKey()))} tone="amber"/><StatCard icon={Clock3} label="Custo por km" value={cpk?brl(cpk):'Sem dados'} tone="blue"/><StatCard icon={ReceiptText} label="Litros registrados" value={`${fuels.reduce((a,r)=>a+n(r.litros),0).toFixed(1)} L`} tone="brand"/></div><div className="space-y-2">{[...fuels].sort((a,b)=>(b.data||'').localeCompare(a.data||'')).map(r=><article key={r.id} className="card flex items-center gap-3 !p-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400"><Fuel size={17}/></span><div className="min-w-0 flex-1"><h3 className="font-semibold">{n(r.litros).toFixed(1)} L · {r.combustivel||'Combustível'}</h3><p className="text-xs text-muted">{day(r.data)} · {n(r.km).toLocaleString('pt-BR')} km · {r.posto||'Posto não informado'} · Tanque {r.tanque==='Sim'?'cheio':'parcial'}</p></div><b>{brl(n(r.litros)*n(r.preco))}</b><button className="btn !h-9 !w-9 !p-0" onClick={()=>open('abast',r)}><Pencil size={14}/></button><button className="btn !h-9 !w-9 !p-0 text-red-500" onClick={()=>remove('abast',r)}><Trash2 size={14}/></button></article>)}</div></>:<EmptyState icon={Fuel} title="Nenhum abastecimento registrado" description="Cadastre tanques cheios consecutivos para calcular o consumo real."/>}</div>}

 {tab==='historico'&&<div><div className="mb-4"><p className="eyebrow">Linha do tempo</p><h2 className="mt-1 font-semibold">Histórico completo</h2></div>{timeline.length?<div className="relative ml-3 border-l border-line pl-7">{timeline.map(r=>{const Icon=r.icon;return <article key={`${r.kind}-${r.id}`} className="relative mb-4"><span className="absolute -left-[43px] grid h-8 w-8 place-items-center rounded-full border border-line bg-panel text-violet-300"><Icon size={14}/></span><div className="card !p-3"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-muted">{r.kind}</p><h3 className="mt-1 font-semibold">{r.title}</h3><p className="mt-1 text-xs text-muted">{day(r.date)}{r.km?` · ${n(r.km).toLocaleString('pt-BR')} km`:''}{r.detail?` · ${r.detail}`:''}</p></div>{r.value!==0&&<b className="text-sm">{brl(r.value)}</b>}</div></div></article>})}</div>:<EmptyState icon={Clock3} title="Histórico vazio" description="Os abastecimentos, manutenções e despesas aparecerão aqui automaticamente."/>}</div>}

 {tab==='documentos'&&<div><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Arquivos</p><h2 className="mt-1 font-semibold">Documentos do veículo</h2></div><button className="btn-main" onClick={()=>open('documentos',{emissao:new Date().toLocaleDateString('sv')})}><Upload size={16}/>Adicionar documento</button></div>{documents.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{documents.map(r=><article key={r.id} className="card"><div className="mb-3 flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10 text-violet-300"><FileText size={17}/></span><button className="btn !h-8 !w-8 !p-0 text-red-500" onClick={()=>remove('documentos',r)}><Trash2 size={13}/></button></div><h3 className="font-semibold">{r.nome||r.arquivoNome||'Documento'}</h3><p className="mt-1 text-xs text-muted">{r.categoria||'Outro'} · Validade: {day(r.validade)}</p>{r.arquivo&&<a className="btn mt-3 w-full" href={r.arquivo} download={r.arquivoNome||'documento'}>Abrir arquivo</a>}</article>)}</div>:<EmptyState icon={FileText} title="Nenhum documento" description="Anexe CRLV, seguro, notas fiscais e comprovantes."/>}</div>}

 {tab==='lembretes'&&<div><div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Notificações</p><h2 className="mt-1 font-semibold">Alertas e vencimentos</h2></div><button className="btn-main" onClick={()=>open('lembretes',{tipo:'Manutenção',antecedencia:'30',data:new Date().toLocaleDateString('sv')})}><Plus size={16}/>Novo alerta</button></div>{reminders.length?<div className="space-y-2">{[...reminders].sort((a,b)=>(a.data||'').localeCompare(b.data||'')).map(r=>{const overdue=!!r.data&&r.data<new Date().toLocaleDateString('sv');return <article key={r.id} className={`card flex items-center gap-3 !p-3 ${overdue?'border-red-500/30':''}`}><span className={`grid h-10 w-10 place-items-center rounded-xl ${overdue?'bg-red-500/10 text-red-400':'bg-violet-500/10 text-violet-300'}`}><ShieldAlert size={17}/></span><div className="min-w-0 flex-1"><h3 className="font-semibold">{r.titulo}</h3><p className="text-xs text-muted">{r.tipo} · {day(r.data)}{r.km?` · ${n(r.km).toLocaleString('pt-BR')} km`:''}</p></div>{overdue&&<span className="badge-danger badge">Atrasado</span>}<button className="btn !h-9 !w-9 !p-0" onClick={()=>open('lembretes',r)}><Pencil size={14}/></button><button className="btn !h-9 !w-9 !p-0 text-red-500" onClick={()=>remove('lembretes',r)}><Trash2 size={14}/></button></article>})}</div>:<EmptyState icon={ShieldAlert} title="Nenhum alerta configurado" description="Cadastre lembretes por data ou quilometragem."/>}</div>}

 {tab==='relatorios'&&<div>
   <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Análise</p><h2 className="mt-1 font-semibold">Relatórios do veículo</h2></div><div className="flex gap-2"><input type="month" className="field !w-auto" value={period} onChange={e=>setPeriod(e.target.value)} /><button className="btn" onClick={exportCsv}><Download size={15}/>Excel CSV</button><button className="btn" onClick={()=>window.print()}><Download size={15}/>PDF / impressão</button></div></div>
   <div className="grid gap-4 lg:grid-cols-2"><section className="card"><h3 className="font-semibold">Resumo financeiro</h3><div className="mt-4 space-y-2">{Object.entries(categoryMap).map(([name,value])=><div key={name} className="flex justify-between rounded-xl border border-line bg-bg px-3 py-2 text-sm"><span className="text-muted">{name}</span><b>{brl(value)}</b></div>)}</div></section>
   <section className="card"><h3 className="font-semibold">Indicadores</h3><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl border border-line bg-bg p-3"><p className="text-xs text-muted">Total histórico</p><p className="mt-1 text-xl font-semibold">{brl(totalSpend)}</p></div><div className="rounded-xl border border-line bg-bg p-3"><p className="text-xs text-muted">Custo por km</p><p className="mt-1 text-xl font-semibold">{cpk?brl(cpk):'—'}</p></div><div className="rounded-xl border border-line bg-bg p-3"><p className="text-xs text-muted">Consumo médio</p><p className="mt-1 text-xl font-semibold">{average?`${average.toFixed(1)} km/L`:'—'}</p></div><div className="rounded-xl border border-line bg-bg p-3"><p className="text-xs text-muted">Manutenções</p><p className="mt-1 text-xl font-semibold">{maint.length}</p></div></div></section></div>
 </div>}
 </motion.div>
}
