export const COLUNAS = [
  { id: 'lead', nome: 'Lead de entrada' },
  { id: 'interesse', nome: 'Interesse' },
  { id: 'orcamento', nome: 'Orçamento' },
  { id: 'agendados', nome: 'Agendados' },
  { id: 'concluido', nome: 'Serviço concluído' },
  { id: 'perdida', nome: 'Venda perdida' },
]

export const colunaNome = (id) => COLUNAS.find((c) => c.id === id)?.nome ?? id

export const MOTIVOS_PERDA = ['Sem resposta', 'Preço', 'Já fez em outro lugar', 'Desqualificado', 'Outro']
export const FORMAS_PAGAMENTO = ['Pix', 'Dinheiro', 'Débito', 'Crédito']
export const ORIGENS = ['Google', 'Indicação', 'Orgânico', 'Instagram (sem anúncio)']

export const HORA_ABRE = 8
export const HORA_FECHA = 19

/**
 * Hash de senha SÓ PARA O PROTÓTIPO (cyrb53, com o e-mail como sal).
 * No sistema real a senha é verificada no servidor (Supabase Auth / bcrypt), nunca no navegador.
 */
export function hashSenha(email, senha) {
  const str = `${String(email).trim().toLowerCase()}::${senha}`
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}`

export const brl = (v) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const pct = (v) => `${((Number(v) || 0) * 100).toFixed(1).replace('.', ',')}%`

export function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function addDays(d, n) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function sameDay(a, b) {
  return startOfDay(a).getTime() === startOfDay(b).getTime()
}

/** Segunda-feira da semana de d */
export function startOfWeek(d) {
  const x = startOfDay(d)
  const dow = (x.getDay() + 6) % 7
  return addDays(x, -dow)
}

export function startOfMonth(d) {
  const x = startOfDay(d)
  x.setDate(1)
  return x
}

export const fmtData = (d) =>
  new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
export const fmtDataLonga = (d) =>
  new Date(d).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
export const fmtHora = (d) =>
  new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
/** "segunda", "terça", ..., "sábado" — para frases como "na quinta às 10:00" */
export const fmtDiaNome = (d) =>
  new Date(d).toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')
export const fmtDiaSemana = (d) =>
  new Date(d).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')

export function tempoDesde(iso) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 60) return `${Math.max(min, 0)} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h} h`
  return `${Math.floor(h / 24)} d`
}

/** Etiqueta da agenda no card: Hoje / Amanhã / dd/mm / Reagendado / Faltou */
export function etiquetaAgenda(ag, notaAberta) {
  if (!ag || ag.status === 'realizado') return null
  const hoje = startOfDay(new Date())
  const dia = startOfDay(ag.inicio)
  if (new Date(ag.fim) < new Date() && !notaAberta) return { texto: 'Faltou', cor: 'cinza' }
  let base
  if (dia.getTime() === hoje.getTime()) base = { texto: 'Hoje', cor: 'vermelho' }
  else if (dia.getTime() === addDays(hoje, 1).getTime()) base = { texto: 'Amanhã', cor: 'laranja' }
  else if (dia > hoje) base = { texto: fmtData(ag.inicio), cor: 'azul' }
  else base = { texto: fmtData(ag.inicio), cor: 'cinza' }
  if (ag.status === 'reagendado') return { ...base, extra: { texto: 'Reagendado', cor: 'roxo' } }
  return base
}

/** Troca {variaveis} do template pelos dados do card */
export function preencher(texto, vars) {
  return texto
    .replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null && vars[k] !== '' ? String(vars[k]) : m))
    // "na {dia}" funciona para os dias da semana, menos sábado e domingo
    .replace(/\bna (sábado|domingo)\b/g, 'no $1')
}

/** Próximo horário comercial a partir de uma data (segura envios fora de 8h–19h) */
export function proximoHorarioComercial(d) {
  const x = new Date(d)
  if (x.getDay() === 0) {
    x.setDate(x.getDate() + 1)
    x.setHours(HORA_ABRE, 0, 0, 0)
  }
  if (x.getHours() < HORA_ABRE) x.setHours(HORA_ABRE, 0, 0, 0)
  if (x.getHours() >= HORA_FECHA) {
    x.setDate(x.getDate() + 1)
    x.setHours(HORA_ABRE, 0, 0, 0)
    if (x.getDay() === 0) x.setDate(x.getDate() + 1)
  }
  return x
}

export function downloadCSV(nome, linhas) {
  const csv = linhas
    .map((l) => l.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
    .join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nome
  a.click()
  URL.revokeObjectURL(a.href)
}
