import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { criarDadosIniciais, templates as templatesPadrao, TEMPLATES_VERSAO } from './data.js'
import {
  addDays, brl, fmtData, fmtDiaNome, fmtDiaSemana, fmtHora, HORA_ABRE, HORA_FECHA, preencher,
  proximoHorarioComercial, startOfDay, uid,
} from './utils.js'

const CHAVE = 'danlub-prototipo-v1'
const Ctx = createContext(null)

function carregar() {
  try {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo) {
      const s = JSON.parse(salvo)
      // textos padrão dos templates mudaram: troca pelos novos
      if (s.templatesVersao !== TEMPLATES_VERSAO) {
        s.templates = structuredClone(templatesPadrao)
        s.templatesVersao = TEMPLATES_VERSAO
      }
      return s
    }
  } catch { /* ignora */ }
  return criarDadosIniciais()
}

// ---------------- consultas ----------------
export function infoCard(s, card) {
  if (!card) return {}
  const cliente = s.clientes.find((c) => c.id === card.clienteId)
  const veiculo = s.veiculos.find((v) => v.id === card.veiculoId)
  const servico = s.servicos.find((x) => x.id === card.servicoId)
  const vendedor = s.usuarios.find((u) => u.id === card.vendedorId)
  const agendamento = [...s.agendamentos].reverse().find((a) => a.cardId === card.id)
  const nota = s.notas.find((n) => n.cardId === card.id)
  return { cliente, veiculo, servico, vendedor, agendamento, nota }
}

export const cardDoCliente = (s, clienteId) => s.cards.find((c) => c.clienteId === clienteId)

/** Horários livres (início) num dia para uma duração em minutos */
export function horariosLivres(s, dia, duracaoMin, ignorarAgId = null) {
  const d0 = startOfDay(dia)
  if (d0.getDay() === 0) return []
  const ocupados = s.agendamentos
    .filter((a) => a.id !== ignorarAgId && a.status !== 'realizado' && startOfDay(a.inicio).getTime() === d0.getTime())
    .map((a) => [new Date(a.inicio).getTime(), new Date(a.fim).getTime()])
  const livres = []
  for (let h = HORA_ABRE; h + duracaoMin / 60 <= HORA_FECHA; h++) {
    const ini = new Date(d0); ini.setHours(h)
    const fim = new Date(ini.getTime() + duracaoMin * 60000)
    if (ini < new Date()) continue
    // a oficina atende 2 carros ao mesmo tempo (2 elevadores)
    const conflitos = ocupados.filter(([a, b]) => ini.getTime() < b && fim.getTime() > a).length
    if (conflitos < 2) livres.push(ini)
  }
  return livres
}

export function proximosLivres(s, duracaoMin, qtd = 2) {
  const res = []
  for (let i = 0; i < 14 && res.length < qtd; i++) {
    for (const h of horariosLivres(s, addDays(new Date(), i), duracaoMin)) {
      if (res.length < qtd && !res.some((x) => x.getDate() === h.getDate())) res.push(h)
    }
  }
  return res
}

/** Variáveis dos templates preenchidas com os dados do card */
export function variaveis(s, card, extra = {}) {
  const { cliente, veiculo, servico, vendedor, agendamento } = infoCard(s, card)
  const valor = card?.valorOrcamento ?? servico?.preco
  const inclusos = servico?.kit?.map((k) => {
    const p = s.produtos.find((x) => x.id === k.produtoId)
    return `${k.qtd} ${p?.unidade === 'Litro' ? 'L de ' : 'x '}${p?.nome}`
  }).join(' + ') || 'mão de obra'
  const ref = agendamento ? new Date(agendamento.inicio) : servico ? proximosLivres(s, servico.duracao, 1)[0] : null
  const livres = servico ? proximosLivres(s, servico.duracao, 2) : []
  const sinal = agendamento?.valorSinal ?? s.config.valorSinalPadrao
  return {
    nome: cliente?.nome?.split(' ')[0],
    vendedor: vendedor?.nome,
    marca: veiculo?.marca, modelo: veiculo?.modelo, ano: veiculo?.ano,
    servico: servico?.nome,
    itens_inclusos: inclusos,
    valor: valor != null ? brl(valor) : undefined,
    tempo_servico: servico ? `${servico.duracao / 60} h` : undefined,
    dia: ref ? fmtDiaNome(ref) : undefined,
    data: ref ? fmtData(ref) : undefined,
    hora: ref ? fmtHora(ref) : undefined,
    horarios: livres.map((h) => `${fmtDiaNome(h)} (${fmtData(h)}) às ${fmtHora(h)}`).join('\n'),
    valor_sinal: brl(sinal),
    saldo: valor != null ? brl(valor - sinal) : undefined,
    chave_pix: s.config.chavePix,
    favorecido: s.config.favorecido,
    endereco: s.config.endereco,
    ...extra,
  }
}

export function textoTemplate(s, codigo, card) {
  const t = s.templates.find((x) => x.codigo === codigo)
  return t ? preencher(t.texto, variaveis(s, card)) : ''
}

export function totaisNota(n) {
  const servicos = n.itens.filter((i) => i.tipo === 'servico').reduce((a, i) => a + i.qtd * i.preco, 0)
  const pecas = n.itens.filter((i) => i.tipo === 'produto').reduce((a, i) => a + i.qtd * i.preco, 0)
  const custo = n.itens.reduce((a, i) => a + i.qtd * (i.custo || 0), 0)
  const total = servicos + pecas - (Number(n.desconto) || 0)
  return { servicos, pecas, custo, total, bruto: servicos + pecas, saldo: total - (Number(n.sinal) || 0), lucro: total - custo }
}

// ---------------- provider + ações ----------------
export function StoreProvider({ children }) {
  const [s, setS] = useState(carregar)
  const [avisos, setAvisos] = useState([])

  useEffect(() => { localStorage.setItem(CHAVE, JSON.stringify(s)) }, [s])

  const avisar = useCallback((texto) => {
    const id = uid('av')
    setAvisos((a) => [...a, { id, texto }])
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4000)
  }, [])

  /** muta uma cópia do estado */
  const mutar = useCallback((fn) => setS((prev) => {
    const d = structuredClone(prev)
    fn(d)
    return d
  }), [])

  const acoes = useMemo(() => {
    const enviarMsg = (d, clienteId, texto, templateCodigo = null, enviadoPor = d.usuarioAtualId) => {
      d.mensagens.push({ id: uid('m'), clienteId, direcao: 'out', texto, templateCodigo, enviadoPor, criadoEm: new Date().toISOString() })
    }
    const mover = (d, card, coluna) => {
      if (card.coluna === coluna) return
      card.coluna = coluna
      card.entrouColunaEm = new Date().toISOString()
      if (coluna !== 'orcamento') {
        d.followups.forEach((f) => { if (f.cardId === card.id && f.status === 'pendente') f.status = 'cancelado' })
      }
    }
    const programar = (d, cardId, codigo, quando) => {
      d.followups.push({ id: uid('f'), cardId, templateCodigo: codigo, agendadoPara: proximoHorarioComercial(quando).toISOString(), status: 'pendente' })
    }

    return {
      reset: () => { localStorage.removeItem(CHAVE); setS(criarDadosIniciais()); avisar('Dados de exemplo restaurados') },
      trocarUsuario: (id) => mutar((d) => { d.usuarioAtualId = id }),

      enviar: (clienteId, texto, templateCodigo = null) => mutar((d) => {
        if (!texto.trim()) return
        enviarMsg(d, clienteId, texto, templateCodigo)
        const card = cardDoCliente(d, clienteId)
        if (card) card.naoLidas = 0
        if (card && templateCodigo === 'T1' && card.coluna === 'lead') { /* segue em lead até identificar serviço */ }
        if (card && templateCodigo) {
          d.followups.forEach((f) => {
            if (f.cardId === card.id && f.templateCodigo === templateCodigo && f.status !== 'enviado') f.status = 'enviado'
          })
        }
        if (card && templateCodigo === 'T9') card.aguardandoSinal = true
      }),

      /** Simula uma mensagem chegando do cliente (webhook MESSAGES_UPSERT) */
      receber: (clienteId, texto) => mutar((d) => {
        d.mensagens.push({ id: uid('m'), clienteId, direcao: 'in', texto, criadoEm: new Date().toISOString() })
        const card = cardDoCliente(d, clienteId)
        if (!card) return
        card.naoLidas = (card.naoLidas || 0) + 1
        // qualquer resposta cancela os follow-ups pendentes
        d.followups.forEach((f) => { if (f.cardId === card.id && f.status === 'pendente' && ['T4', 'T5', 'T6'].includes(f.templateCodigo)) f.status = 'cancelado' })
        if (card.coluna === 'perdida') { mover(d, card, 'interesse'); card.motivoPerda = null }
      }),

      /** Simula um número novo mandando mensagem: cria cliente + card em Lead de entrada */
      novoLead: (nome, texto, origemManual) => mutar((d) => {
        const anuncios = { 'quero ver a linha off-road': 'Meta Ads · Off-road', 'quero trocar o óleo': 'Meta Ads · Troca de óleo' }
        const origem = anuncios[texto.trim().toLowerCase()] ?? origemManual ?? 'Orgânico'
        const clienteId = uid('c')
        const agora = new Date().toISOString()
        d.clientes.push({ id: clienteId, nome, telefone: `(11) 9${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`, origem, criadoEm: agora })
        d.cards.push({ id: uid('k'), clienteId, veiculoId: null, coluna: 'lead', servicoId: null, valorOrcamento: null,
          vendedorId: d.usuarioAtualId === 'u1' ? 'u2' : d.usuarioAtualId, entrouColunaEm: agora, motivoPerda: null, naoLidas: 1 })
        d.mensagens.push({ id: uid('m'), clienteId, direcao: 'in', texto, criadoEm: agora })
      }),

      salvarVeiculo: (cardId, dados) => mutar((d) => {
        const card = d.cards.find((c) => c.id === cardId)
        let v = d.veiculos.find((x) => x.id === card.veiculoId)
        if (!v) { v = { id: uid('v'), clienteId: card.clienteId, placa: '', km: '' }; d.veiculos.push(v); card.veiculoId = v.id }
        Object.assign(v, dados)
      }),

      definirServico: (cardId, servicoId) => mutar((d) => {
        const card = d.cards.find((c) => c.id === cardId)
        card.servicoId = servicoId
        if (card.coluna === 'lead') mover(d, card, 'interesse')
      }),

      /** Registra orçamento, envia T3, move para Orçamento e programa T4/T5/T6 */
      registrarOrcamento: (cardId, valor, textoT3) => mutar((d) => {
        const card = d.cards.find((c) => c.id === cardId)
        card.valorOrcamento = Number(valor)
        enviarMsg(d, card.clienteId, textoT3, 'T3')
        mover(d, card, 'orcamento')
        const t3 = Date.now()
        card.t3EnviadoEm = new Date(t3).toISOString()
        d.followups.forEach((f) => { if (f.cardId === card.id && f.status === 'pendente') f.status = 'cancelado' })
        // fora do horário comercial o envio é segurado; garante que T4, T5 e T6 não saiam juntos
        const t4 = proximoHorarioComercial(new Date(t3 + 2 * 3600000))
        const t5 = proximoHorarioComercial(new Date(Math.max(t3 + 24 * 3600000, t4.getTime() + 3 * 3600000)))
        const t6 = proximoHorarioComercial(new Date(Math.max(t3 + 72 * 3600000, t5.getTime() + 24 * 3600000)))
        programar(d, card.id, 'T4', t4)
        programar(d, card.id, 'T5', t5)
        programar(d, card.id, 'T6', t6)
      }),

      moverCard: (cardId, coluna, motivo = null) => mutar((d) => {
        const card = d.cards.find((c) => c.id === cardId)
        mover(d, card, coluna)
        if (coluna === 'perdida') card.motivoPerda = motivo
        if (coluna === 'concluido') {
          const nota = d.notas.find((n) => n.cardId === card.id && n.status === 'rascunho')
          if (nota) { nota.status = 'fechada'; nota.fechadaEm = new Date().toISOString(); nota.numero = d.proximoNumeroNota++ }
          const ag = d.agendamentos.find((a) => a.cardId === card.id && a.status !== 'realizado')
          if (ag) ag.status = 'realizado'
        }
      }),

      /** Agendar: cria agendamento, move card, envia T11, programa T12, gera rascunho da nota */
      agendar: (cardId, inicio, valorSinal) => mutar((d) => {
        const card = d.cards.find((c) => c.id === cardId)
        const servico = d.servicos.find((x) => x.id === card.servicoId)
        const ini = new Date(inicio)
        const fim = new Date(ini.getTime() + (servico?.duracao ?? 60) * 60000)
        d.agendamentos.push({ id: uid('a'), cardId, inicio: ini.toISOString(), fim: fim.toISOString(), valorSinal: Number(valorSinal),
          sinalPagoEm: new Date().toISOString(), status: 'agendado', googleEventId: uid('gcal') })
        card.aguardandoSinal = false
        mover(d, card, 'agendados')
        enviarMsg(d, card.clienteId, preencher(d.templates.find((t) => t.codigo === 'T11').texto, variaveis(d, card)), 'T11')
        const vespera = addDays(startOfDay(ini), -1); vespera.setHours(10)
        d.followups.push({ id: uid('f'), cardId, templateCodigo: 'T12', agendadoPara: vespera.toISOString(), status: 'pendente' })
        if (!d.notas.some((n) => n.cardId === cardId)) {
          const itens = []
          if (servico) {
            itens.push({ id: uid('i'), tipo: 'servico', itemId: servico.id, nome: servico.nome, qtd: 1, custo: 0, preco: servico.preco })
            servico.kit.forEach((k) => {
              const p = d.produtos.find((x) => x.id === k.produtoId)
              itens.push({ id: uid('i'), tipo: 'produto', itemId: p.id, nome: p.nome, qtd: k.qtd, custo: p.custo, preco: p.preco })
            })
          }
          d.notas.push({ id: uid('n'), numero: null, cardId, clienteId: card.clienteId, veiculoId: card.veiculoId, dataServico: ini.toISOString(),
            mecanicoId: null, itens, desconto: 0, sinal: Number(valorSinal), formaPagamento: 'Pix', status: 'rascunho', fechadaEm: null, placa: null, km: null })
        }
      }),

      reagendar: (agId, novoInicio) => mutar((d) => {
        const ag = d.agendamentos.find((a) => a.id === agId)
        const dur = new Date(ag.fim) - new Date(ag.inicio)
        ag.inicio = new Date(novoInicio).toISOString()
        ag.fim = new Date(new Date(novoInicio).getTime() + dur).toISOString()
        ag.status = 'reagendado'
        const card = d.cards.find((c) => c.id === ag.cardId)
        const nota = d.notas.find((n) => n.cardId === ag.cardId && n.status === 'rascunho')
        if (nota) nota.dataServico = ag.inicio
        d.followups.forEach((f) => { if (f.cardId === card.id && f.templateCodigo === 'T12' && f.status === 'pendente') {
          const v = addDays(startOfDay(ag.inicio), -1); v.setHours(10); f.agendadoPara = v.toISOString()
        } })
        const cli = d.clientes.find((c) => c.id === card.clienteId)
        enviarMsg(d, card.clienteId, `${cli.nome.split(' ')[0]}, seu horário foi reagendado para ${fmtDiaSemana(ag.inicio)}, ${fmtData(ag.inicio)} às ${fmtHora(ag.inicio)}. Qualquer dúvida, é só chamar!`, null)
      }),

      salvarNota: (nota) => mutar((d) => {
        const i = d.notas.findIndex((n) => n.id === nota.id)
        if (i >= 0) d.notas[i] = nota
      }),

      fecharNota: (nota) => mutar((d) => {
        const i = d.notas.findIndex((n) => n.id === nota.id)
        d.notas[i] = { ...nota, status: 'fechada', fechadaEm: new Date().toISOString(), numero: d.proximoNumeroNota++ }
        const card = d.cards.find((c) => c.id === nota.cardId)
        if (card) {
          mover(d, card, 'concluido')
          if (nota.placa || nota.km) {
            const v = d.veiculos.find((x) => x.id === card.veiculoId)
            if (v) { if (nota.placa) v.placa = nota.placa; if (nota.km) v.km = nota.km }
          }
        }
        const ag = d.agendamentos.find((a) => a.cardId === nota.cardId && a.status !== 'realizado')
        if (ag) ag.status = 'realizado'
      }),

      atualizarLista: (lista, item) => mutar((d) => {
        const i = d[lista].findIndex((x) => x.id === item.id)
        if (i >= 0) d[lista][i] = item
        else d[lista].push({ ...item, id: item.id ?? uid(lista[0]) })
      }),
      removerDaLista: (lista, id) => mutar((d) => { d[lista] = d[lista].filter((x) => x.id !== id) }),

      config: (dados) => mutar((d) => { Object.assign(d.config, dados) }),
      conexao: (dados) => mutar((d) => { Object.assign(d.conexao, dados) }),

      enviarFollowup: (fId) => mutar((d) => {
        const f = d.followups.find((x) => x.id === fId)
        const card = d.cards.find((c) => c.id === f.cardId)
        enviarMsg(d, card.clienteId, preencher(d.templates.find((t) => t.codigo === f.templateCodigo).texto, variaveis(d, card)), f.templateCodigo)
        f.status = 'enviado'
      }),
      cancelarFollowup: (fId) => mutar((d) => { d.followups.find((x) => x.id === fId).status = 'cancelado' }),

      /** O "relógio": roda a cada 30 s, como o BullMQ/cron do sistema real */
      tick: () => mutar((d) => {
        const agora = new Date()
        for (const f of d.followups) {
          if (f.status !== 'pendente' || new Date(f.agendadoPara) > agora) continue
          const t = d.templates.find((x) => x.codigo === f.templateCodigo)
          const card = d.cards.find((c) => c.id === f.cardId)
          const auto = t?.modo === 'automatico' && d.config.modoEnvio === 'automatico' || f.templateCodigo === 'T12' || f.templateCodigo === 'T11'
          if (auto && t?.ativo && card) {
            enviarMsg(d, card.clienteId, preencher(t.texto, variaveis(d, card)), t.codigo, 'sistema')
            f.status = 'enviado'
          }
        }
        // 24 h depois do T6 sem resposta: Venda perdida
        for (const card of d.cards.filter((c) => c.coluna === 'orcamento')) {
          const t6 = d.followups.find((f) => f.cardId === card.id && f.templateCodigo === 'T6' && f.status === 'enviado')
          if (!t6) continue
          const respondeu = d.mensagens.some((m) => m.clienteId === card.clienteId && m.direcao === 'in' && new Date(m.criadoEm) > new Date(t6.agendadoPara))
          if (!respondeu && agora - new Date(t6.agendadoPara) > 24 * 3600000) { mover(d, card, 'perdida'); card.motivoPerda = 'Sem resposta' }
        }
      }),
    }
  }, [mutar, avisar])

  useEffect(() => {
    acoes.tick()
    const t = setInterval(acoes.tick, 30000)
    return () => clearInterval(t)
  }, [acoes])

  const valor = useMemo(() => ({ s, acoes, avisar, avisos }), [s, acoes, avisar, avisos])
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
