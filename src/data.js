// Dados de exemplo do protótipo. Tudo é fictício e gerado em relação à data de hoje,
// para que as etiquetas Hoje/Amanhã e o financeiro sempre façam sentido.
import { addDays, hashSenha, startOfDay } from './utils.js'

// Versão da estrutura dos dados salvos no navegador. Ao mudar, os dados de teste são recriados.
export const VERSAO_DADOS = 3

// Acesso de demonstração do protótipo (todas as contas): veja o README.
export const SENHA_DEMO = 'danlub123'

/** Seções (abas) do sistema que podem ser liberadas por perfil */
export const SECOES = [
  { id: 'conversas', nome: 'Conversas', icone: '💬' },
  { id: 'kanban', nome: 'Jornada', icone: '🗂️' },
  { id: 'agenda', nome: 'Agenda', icone: '📅' },
  { id: 'notas', nome: 'Notas de serviço', icone: '🧾' },
  { id: 'financeiro', nome: 'Financeiro', icone: '📊' },
  { id: 'meta', nome: 'Meta Ads', icone: '🎯' },
  { id: 'templates', nome: 'Templates', icone: '✉️' },
  { id: 'catalogo', nome: 'Catálogo', icone: '🛢️' },
  { id: 'conexao', nome: 'Conexão WhatsApp', icone: '📱' },
  { id: 'equipe', nome: 'Equipe e acessos', icone: '👥' },
]

/**
 * Perfis de acesso (setores). "Gerência e administração" vê tudo e não pode ser editado,
 * para ninguém ficar trancado para fora da tela de Equipe.
 */
export const perfisIniciais = [
  { id: 'gerencia', nome: 'Gerência e administração', secoes: SECOES.map((x) => x.id), fixo: true },
  { id: 'vendedor', nome: 'Vendedor', secoes: ['conversas', 'kanban', 'notas'] },
  { id: 'financeiro', nome: 'Financeiro', secoes: ['notas', 'financeiro'] },
  { id: 'mecanico', nome: 'Mecânico', secoes: ['agenda', 'notas'] },
]

const usuarios = [
  { id: 'u1', nome: 'Gabriel', email: 'gabriel@danlub.com.br', perfilId: 'gerencia' },
  { id: 'u2', nome: 'Ana', email: 'ana@danlub.com.br', perfilId: 'vendedor' },
  { id: 'u3', nome: 'Lucas', email: 'lucas@danlub.com.br', perfilId: 'vendedor' },
  { id: 'u6', nome: 'Carla', email: 'financeiro@danlub.com.br', perfilId: 'financeiro' },
  { id: 'u4', nome: 'Zé Carlos', email: 'ze@danlub.com.br', perfilId: 'mecanico' },
  { id: 'u5', nome: 'Paulo', email: 'paulo@danlub.com.br', perfilId: 'mecanico' },
].map((u) => ({ ...u, ativo: true, senhaHash: hashSenha(u.email, SENHA_DEMO), convite: null }))

// Campanhas e anúncios do Meta Ads (clique para o WhatsApp). O "texto pronto" é a mensagem
// que o anúncio já deixa escrita para o cliente: serve de reserva quando o referral não vem.
export const campanhasIniciais = [
  { id: 'cp1', nome: 'Off-road | Mensagens WhatsApp', metaId: '120210000000001', origem: 'Meta Ads · Off-road' },
  { id: 'cp2', nome: 'Troca de óleo | Mensagens WhatsApp', metaId: '120210000000002', origem: 'Meta Ads · Troca de óleo' },
  { id: 'cp3', nome: 'Remarketing | Revisão', metaId: '120210000000003', origem: 'Meta Ads · Remarketing' },
]
export const anunciosIniciais = [
  { id: 'ad1', campanhaId: 'cp1', nome: 'Vídeo Hilux com lift', metaId: '120215550000011', textoPronto: 'Quero ver a linha off-road' },
  { id: 'ad2', campanhaId: 'cp1', nome: 'Carrossel pneus AT', metaId: '120215550000012', textoPronto: 'Quero ver pneus off-road' },
  { id: 'ad3', campanhaId: 'cp2', nome: 'Promo troca de óleo no sábado', metaId: '120215550000021', textoPronto: 'Quero trocar o óleo' },
  { id: 'ad4', campanhaId: 'cp2', nome: 'Reels mecânico explicando o óleo', metaId: '120215550000022', textoPronto: 'Quero agendar minha troca de óleo' },
  { id: 'ad5', campanhaId: 'cp3', nome: 'Story revisão preventiva', metaId: '120215550000031', textoPronto: 'Quero um orçamento de revisão' },
]

const produtos = [
  { id: 'p1', nome: 'Óleo 5W30 sintético', categoria: 'Óleo', unidade: 'Litro', custo: 32, preco: 55 },
  { id: 'p2', nome: 'Óleo 15W40 mineral', categoria: 'Óleo', unidade: 'Litro', custo: 22, preco: 38 },
  { id: 'p3', nome: 'Filtro de óleo', categoria: 'Filtro', unidade: 'Unidade', custo: 18, preco: 35 },
  { id: 'p4', nome: 'Filtro de ar', categoria: 'Filtro', unidade: 'Unidade', custo: 25, preco: 50 },
  { id: 'p5', nome: 'Fluido ATF (câmbio)', categoria: 'Fluido', unidade: 'Litro', custo: 40, preco: 70 },
  { id: 'p6', nome: 'Limpador de injeção', categoria: 'Fluido', unidade: 'Unidade', custo: 30, preco: 60 },
  { id: 'p7', nome: 'Pneu 265/65 R17 AT', categoria: 'Pneu', unidade: 'Unidade', custo: 650, preco: 890 },
  { id: 'p8', nome: 'Kit suspensão lift 2"', categoria: 'Off-road', unidade: 'Jogo', custo: 1800, preco: 2600 },
  { id: 'p9', nome: 'Pastilha de freio', categoria: 'Peça', unidade: 'Jogo', custo: 90, preco: 160 },
]

const servicos = [
  { id: 's1', nome: 'Troca de óleo', preco: 80, duracao: 60, cor: '#d97706', kit: [{ produtoId: 'p1', qtd: 4 }, { produtoId: 'p3', qtd: 1 }] },
  { id: 's2', nome: 'Alinhamento e balanceamento', preco: 140, duracao: 60, cor: '#2563eb', kit: [] },
  { id: 's3', nome: 'Troca de pneus', preco: 60, duracao: 60, cor: '#0d9488', kit: [{ produtoId: 'p7', qtd: 4 }] },
  { id: 's4', nome: 'Troca de fluido do câmbio', preco: 250, duracao: 120, cor: '#7c3aed', kit: [{ produtoId: 'p5', qtd: 6 }] },
  { id: 's5', nome: 'Limpeza de injeção', preco: 220, duracao: 120, cor: '#db2777', kit: [{ produtoId: 'p6', qtd: 1 }] },
  { id: 's6', nome: 'Instalação off-road (lift)', preco: 900, duracao: 180, cor: '#65a30d', kit: [{ produtoId: 'p8', qtd: 1 }] },
]

// Textos oficiais do documento "Templates Comerciais Dan Lub — WhatsApp" (05/12/2026).
// Os valores em dinheiro ({valor}, {valor_sinal}, {saldo}) já saem com "R$".
// Suba TEMPLATES_VERSAO sempre que mudar os textos padrão: quem já usa o protótipo recebe os novos.
// v3: sem artigo antes de {vendedor} e {servico}, para concordar com vendedoras e serviços de nome feminino.
export const TEMPLATES_VERSAO = 3
export const templates = [
  { codigo: 'T1', nome: 'Primeiro contato', coluna: 'lead', gatilho: 'Em até 5 min depois que o cliente chamou', modo: 'sugerido',
    texto: 'Olá, {nome}! Aqui é {vendedor}, da Dan Lub Auto Center. Tudo bem?\nMe conta: qual serviço você está procurando hoje?' },
  { codigo: 'T2', nome: 'Qualificação', coluna: 'interesse', gatilho: 'Logo que o cliente responder o T1', modo: 'sugerido',
    texto: 'Perfeito! Pra eu te passar o valor certinho, me fala:\n- Marca e modelo do carro\n- Ano\n- Está sentindo algum problema (barulho, tranco, luz no painel)?' },
  { codigo: 'T3', nome: 'Orçamento', coluna: 'orcamento', gatilho: 'Em até 30 min depois de ter marca, modelo, ano e serviço', modo: 'sugerido',
    texto: '{nome}, segue o orçamento do seu {modelo}:\n\nServiço: {servico}\nIncluso: {itens_inclusos}\nValor: {valor}\nTempo de serviço: {tempo_servico}\n\nPosso ver um horário pra você essa semana?' },
  { codigo: 'T4', nome: 'Follow-up 1', coluna: 'orcamento', gatilho: '2 h depois do orçamento, se o cliente não respondeu', modo: 'sugerido',
    texto: '{nome}, conseguiu ver o orçamento do seu {modelo}? Ficou alguma dúvida que eu possa te ajudar?' },
  { codigo: 'T5', nome: 'Follow-up 2', coluna: 'orcamento', gatilho: '24 h depois do orçamento, se continuar sem resposta', modo: 'sugerido',
    texto: 'Oi, {nome}! Essa semana ainda tenho horário na {dia} às {hora} para {servico}.\nQuer que eu reserve pra você?' },
  { codigo: 'T6', nome: 'Follow-up 3 (último)', coluna: 'orcamento', gatilho: '72 h depois do orçamento, se continuar sem resposta', modo: 'sugerido',
    texto: '{nome}, vou liberar os horários da agenda desta semana.\nSe ainda tiver interesse em {servico} para o seu {modelo}, é só me chamar aqui que eu encaixo você.' },
  { codigo: 'T7', nome: 'Agendamento', coluna: 'orcamento', gatilho: 'Quando o cliente aprovar o orçamento', modo: 'sugerido',
    texto: 'Ótimo, {nome}! Tenho estes horários disponíveis:\n{horarios}\nQual fica melhor pra você?' },
  { codigo: 'T8', nome: 'Explicação do sinal', coluna: 'orcamento', gatilho: 'Logo depois que o cliente escolher o dia e o horário', modo: 'sugerido',
    texto: 'Perfeito! Aqui na Dan Lub a gente separa o horário exclusivamente pro seu carro, com o mecânico dedicado ao seu serviço.\nPor isso pedimos um sinal de {valor_sinal} para confirmar a reserva.\nEsse valor é descontado do total do serviço, e se precisar você pode reagendar avisando com 24 h de antecedência.\nPosso te enviar a chave Pix?' },
  { codigo: 'T9', nome: 'Envio do Pix', coluna: 'orcamento', gatilho: 'Quando o cliente aceitar pagar o sinal', modo: 'sugerido',
    texto: 'Chave Pix: {chave_pix}\nFavorecido: {favorecido}\nValor do sinal: {valor_sinal}\nAssim que enviar o comprovante aqui, eu já confirmo seu horário.' },
  { codigo: 'T10', nome: 'Cobrança do sinal', coluna: 'orcamento', gatilho: '1 h depois do Pix, se o comprovante não chegou', modo: 'sugerido',
    texto: '{nome}, seu horário de {dia} às {hora} está reservado aguardando o sinal.\nConsegue me mandar o comprovante? Assim eu já deixo tudo confirmado.' },
  { codigo: 'T11', nome: 'Confirmação', coluna: 'agendados', gatilho: 'Assim que o comprovante chegar e o valor for conferido', modo: 'automatico',
    texto: 'Comprovante recebido, {nome}! ✅\nSeu horário está confirmado:\n📅 {dia}, {data} às {hora}\n🚗 {marca} {modelo}\n🔧 {servico}\n💰 Valor total: {valor} (sinal de {valor_sinal} já pago, restante {saldo} no dia)\n📍 {endereco}\nNo dia anterior eu te mando um lembrete por aqui.' },
  { codigo: 'T12', nome: 'Lembrete', coluna: 'agendados', gatilho: 'No dia anterior ao serviço, às 10h', modo: 'automatico',
    texto: 'Oi, {nome}! Passando pra lembrar do seu horário amanhã, {data} às {hora}, para {servico} no seu {modelo}.\nEstá confirmado?' },
].map((t, i) => ({ id: `t${i + 1}`, ativo: true, ...t }))

// gerador pseudoaleatório com semente fixa, para os dados serem sempre os mesmos
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

const NOMES = ['Rafael Souza', 'Mariana Lima', 'Carlos Pereira', 'Juliana Alves', 'Bruno Costa', 'Fernanda Rocha',
  'Diego Martins', 'Patrícia Gomes', 'Thiago Ribeiro', 'Camila Duarte', 'Eduardo Nunes', 'Larissa Freitas',
  'Marcelo Teixeira', 'Aline Barbosa', 'Rodrigo Pinto', 'Vanessa Moreira', 'Felipe Araújo', 'Beatriz Cardoso',
  'André Melo', 'Renata Castro', 'Gustavo Dias', 'Tatiane Ramos', 'Leonardo Farias', 'Priscila Monteiro',
  'Vinícius Lopes', 'Daniela Santana', 'Ricardo Mendes', 'Sabrina Correia', 'Otávio Batista', 'Helena Vieira',
  'Paulo Henrique', 'Simone Cunha', 'Igor Nascimento', 'Letícia Prado', 'Fábio Rezende', 'Natália Brito']
const CARROS = [['Toyota', 'Hilux'], ['Ford', 'Ranger'], ['Jeep', 'Compass'], ['Chevrolet', 'S10'], ['VW', 'Amarok'],
  ['Mitsubishi', 'L200 Triton'], ['Fiat', 'Toro'], ['Honda', 'Civic'], ['Hyundai', 'Creta'], ['Jeep', 'Renegade'],
  ['Toyota', 'Corolla'], ['Suzuki', 'Jimny']]
const ORIGENS_SEED = ['Meta Ads · Off-road', 'Meta Ads · Troca de óleo', 'Meta Ads · Troca de óleo', 'Meta Ads · Remarketing', 'Google', 'Indicação', 'Orgânico']

function placa(r) {
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ'
  const l = () => L[Math.floor(r() * L.length)]
  const n = () => Math.floor(r() * 10)
  return `${l()}${l()}${l()}${n()}${l()}${n()}${n()}`
}

export function criarDadosIniciais() {
  const r = rng(42)
  const agora = new Date()
  const hoje = startOfDay(agora)
  const at = (dias, h, m = 0) => {
    const x = addDays(hoje, dias)
    x.setHours(h, m, 0, 0)
    return x.toISOString()
  }
  const minsAtras = (m) => new Date(agora.getTime() - m * 60000).toISOString()

  const clientes = []
  const veiculos = []
  const cards = []
  const mensagens = []
  const followups = []
  const agendamentos = []
  const notas = []
  let nomeIdx = 0
  let numeroNota = 1000

  function novoCliente({ origem, criadoEm, veiculo = true }) {
    const nome = NOMES[nomeIdx++ % NOMES.length]
    const id = `c${clientes.length + 1}`
    clientes.push({
      id, nome, origem: origem ?? ORIGENS_SEED[Math.floor(r() * ORIGENS_SEED.length)],
      telefone: `(11) 9${Math.floor(1000 + r() * 8999)}-${Math.floor(1000 + r() * 8999)}`, criadoEm,
    })
    let veiculoId = null
    if (veiculo) {
      const [marca, modelo] = CARROS[Math.floor(r() * CARROS.length)]
      veiculoId = `v${veiculos.length + 1}`
      veiculos.push({ id: veiculoId, clienteId: id, marca, modelo, ano: 2014 + Math.floor(r() * 11), placa: placa(r), km: 30000 + Math.floor(r() * 120000) })
    }
    return { clienteId: id, veiculoId }
  }
  const msg = (clienteId, direcao, texto, criadoEm, extra = {}) =>
    mensagens.push({ id: `m${mensagens.length + 1}`, clienteId, direcao, texto, criadoEm, ...extra })

  function itensDoServico(servico) {
    const itens = [{ id: `i${Math.floor(r() * 1e9)}`, tipo: 'servico', itemId: servico.id, nome: servico.nome, qtd: 1, custo: 0, preco: servico.preco }]
    for (const k of servico.kit) {
      const p = produtos.find((x) => x.id === k.produtoId)
      itens.push({ id: `i${Math.floor(r() * 1e9)}`, tipo: 'produto', itemId: p.id, nome: p.nome, qtd: k.qtd, custo: p.custo, preco: p.preco })
    }
    return itens
  }
  const totalItens = (itens) => itens.reduce((s, i) => s + i.qtd * i.preco, 0)

  // ---------- Histórico: serviços concluídos nos últimos ~45 dias ----------
  const pesos = ['s1', 's1', 's1', 's1', 's2', 's2', 's2', 's3', 's4', 's5', 's5', 's6']
  for (let dia = -45; dia <= -1; dia++) {
    const data = addDays(hoje, dia)
    if (data.getDay() === 0) continue
    const qtd = Math.floor(r() * 4) + (data.getDay() === 6 ? 2 : 1)
    for (let k = 0; k < qtd; k++) {
      const sorteado = pesos[Math.floor(r() * pesos.length)]
      const servico = servicos.find((s) => s.id === sorteado)
      const hora = 8 + Math.floor(r() * 9)
      const { clienteId, veiculoId } = novoCliente({ criadoEm: at(dia - 3, 10) })
      const itens = itensDoServico(servico)
      const valor = totalItens(itens)
      const desconto = r() < 0.25 ? Math.round(valor * 0.05) : 0
      const sinal = valor > 300 ? 100 : 50
      const cardId = `k${cards.length + 1}`
      cards.push({ id: cardId, clienteId, veiculoId, coluna: 'concluido', servicoId: servico.id, valorOrcamento: valor,
        vendedorId: r() < 0.55 ? 'u2' : 'u3', entrouColunaEm: at(dia, hora + 1), motivoPerda: null })
      agendamentos.push({ id: `a${agendamentos.length + 1}`, cardId, inicio: at(dia, hora), fim: at(dia, hora + servico.duracao / 60),
        valorSinal: sinal, sinalPagoEm: at(dia - 2, 15), status: 'realizado' })
      notas.push({ id: `n${notas.length + 1}`, numero: ++numeroNota, cardId, clienteId, veiculoId, dataServico: at(dia, hora),
        mecanicoId: r() < 0.5 ? 'u4' : 'u5', itens, desconto, sinal, formaPagamento: ['Pix', 'Pix', 'Crédito', 'Débito', 'Dinheiro'][Math.floor(r() * 5)],
        status: 'fechada', fechadaEm: at(dia, hora + 1), placa: null, km: null })
    }
  }

  // ---------- Vendas perdidas recentes ----------
  for (let k = 0; k < 6; k++) {
    const dia = -1 - Math.floor(r() * 25)
    const { clienteId, veiculoId } = novoCliente({ criadoEm: at(dia - 4, 9) })
    const servico = servicos[Math.floor(r() * servicos.length)]
    cards.push({ id: `k${cards.length + 1}`, clienteId, veiculoId, coluna: 'perdida', servicoId: servico.id,
      valorOrcamento: totalItens(itensDoServico(servico)), vendedorId: k % 2 ? 'u2' : 'u3', entrouColunaEm: at(dia, 11),
      motivoPerda: ['Sem resposta', 'Preço', 'Já fez em outro lugar', 'Sem resposta', 'Desqualificado', 'Preço'][k] })
    msg(clienteId, 'in', `Oi, quanto fica ${servico.nome.toLowerCase()}?`, at(dia - 4, 9))
  }

  // ---------- Pipeline ativo (o que o vendedor vê hoje) ----------
  // Lead de entrada
  ;[
    { texto: 'Quero ver a linha off-road', origem: 'Meta Ads · Off-road', min: 3 },
    { texto: 'Boa tarde! Vocês fazem troca de óleo no sábado?', origem: 'Meta Ads · Troca de óleo', min: 12 },
    { texto: 'Oi, vi o anúncio de vocês', origem: 'Meta Ads · Troca de óleo', min: 41 },
  ].forEach((l) => {
    const { clienteId } = novoCliente({ origem: l.origem, criadoEm: minsAtras(l.min), veiculo: false })
    cards.push({ id: `k${cards.length + 1}`, clienteId, veiculoId: null, coluna: 'lead', servicoId: null, valorOrcamento: null,
      vendedorId: 'u2', entrouColunaEm: minsAtras(l.min), motivoPerda: null, naoLidas: 1 })
    msg(clienteId, 'in', l.texto, minsAtras(l.min))
  })

  // Interesse
  ;[
    { s: 's2', vend: 'u3', min: 95 },
    { s: 's5', vend: 'u2', min: 180 },
  ].forEach((l) => {
    const { clienteId, veiculoId } = novoCliente({ criadoEm: minsAtras(l.min + 30) })
    const nome = clientes.find((c) => c.id === clienteId).nome.split(' ')[0]
    const vendedor = usuarios.find((u) => u.id === l.vend).nome
    const servico = servicos.find((s) => s.id === l.s)
    cards.push({ id: `k${cards.length + 1}`, clienteId, veiculoId, coluna: 'interesse', servicoId: l.s, valorOrcamento: null,
      vendedorId: l.vend, entrouColunaEm: minsAtras(l.min), motivoPerda: null })
    msg(clienteId, 'in', 'Olá, boa tarde!', minsAtras(l.min + 30))
    msg(clienteId, 'out', `Olá, ${nome}! Aqui é ${vendedor}, da Dan Lub Auto Center 👋\nObrigado pelo contato! Me conta: qual serviço você está procurando para o seu carro?`, minsAtras(l.min + 25), { templateCodigo: 'T1', enviadoPor: l.vend })
    msg(clienteId, 'in', `Queria fazer ${servico.nome.toLowerCase()}`, minsAtras(l.min))
  })

  // Orçamento (com follow-ups programados)
  ;[
    { s: 's1', vend: 'u2', horasAtras: 1 },
    { s: 's6', vend: 'u3', horasAtras: 26 },
    { s: 's4', vend: 'u2', horasAtras: 50 },
  ].forEach((l) => {
    const { clienteId, veiculoId } = novoCliente({ criadoEm: minsAtras(l.horasAtras * 60 + 120) })
    const servico = servicos.find((s) => s.id === l.s)
    const valor = totalItens(itensDoServico(servico))
    const cardId = `k${cards.length + 1}`
    const t3 = minsAtras(l.horasAtras * 60)
    cards.push({ id: cardId, clienteId, veiculoId, coluna: 'orcamento', servicoId: l.s, valorOrcamento: valor,
      vendedorId: l.vend, entrouColunaEm: t3, motivoPerda: null, t3EnviadoEm: t3 })
    msg(clienteId, 'in', `Quanto fica ${servico.nome.toLowerCase()}?`, minsAtras(l.horasAtras * 60 + 60))
    msg(clienteId, 'out', `Segue o orçamento: ${servico.nome} por ${valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. Posso já reservar um horário para você?`, t3, { templateCodigo: 'T3', enviadoPor: l.vend })
    ;[['T4', 2], ['T5', 24], ['T6', 72]].forEach(([codigo, h]) => {
      const quando = new Date(new Date(t3).getTime() + h * 3600000)
      const enviado = quando < agora
      followups.push({ id: `f${followups.length + 1}`, cardId, templateCodigo: codigo, agendadoPara: quando.toISOString(),
        status: enviado ? 'enviado' : 'pendente' })
      if (enviado) msg(clienteId, 'out', codigo === 'T4' ? 'Oi! Conseguiu ver o orçamento? Qualquer dúvida, estou por aqui. 🙂' : 'Tenho um horário livre amanhã para o seu carro. Quer que eu reserve?', quando.toISOString(), { templateCodigo: codigo, enviadoPor: l.vend })
    })
  })

  // Agendados: hoje, amanhã e daqui a 3 dias
  ;[
    { s: 's1', dia: 0, h: 14 },
    { s: 's2', dia: 0, h: 16 },
    { s: 's6', dia: 1, h: 9 },
    { s: 's1', dia: 1, h: 15 },
    { s: 's5', dia: 3, h: 10 },
  ].forEach((l, idx) => {
    let dia = l.dia
    // serviços de "hoje" ficam depois da hora atual; se já for tarde, vão para amanhã
    if (dia === 0 && agora.getHours() + 1 > l.h) {
      l.h = agora.getHours() + 1 + (idx % 2)
      if (l.h + servicos.find((s) => s.id === l.s).duracao / 60 > 19) { dia = 1; l.h = 11 + idx }
    }
    if (addDays(hoje, dia).getDay() === 0) dia += 1
    const { clienteId, veiculoId } = novoCliente({ criadoEm: at(dia - 4, 10) })
    const servico = servicos.find((s) => s.id === l.s)
    const itens = itensDoServico(servico)
    const valor = totalItens(itens)
    const cardId = `k${cards.length + 1}`
    const sinal = valor > 300 ? 100 : 50
    cards.push({ id: cardId, clienteId, veiculoId, coluna: 'agendados', servicoId: l.s, valorOrcamento: valor,
      vendedorId: idx % 2 ? 'u3' : 'u2', entrouColunaEm: at(Math.min(dia - 1, -1), 11), motivoPerda: null })
    agendamentos.push({ id: `a${agendamentos.length + 1}`, cardId, inicio: at(dia, l.h), fim: at(dia, l.h + servico.duracao / 60),
      valorSinal: sinal, sinalPagoEm: at(Math.min(dia - 1, -1), 11), status: idx === 3 ? 'reagendado' : 'agendado' })
    notas.push({ id: `n${notas.length + 1}`, numero: null, cardId, clienteId, veiculoId, dataServico: at(dia, l.h),
      mecanicoId: null, itens, desconto: 0, sinal, formaPagamento: 'Pix', status: 'rascunho', fechadaEm: null, placa: null, km: null })
    msg(clienteId, 'out', `Agendado! ✅ ${servico.nome}.`, at(Math.min(dia - 1, -1), 11), { templateCodigo: 'T11', enviadoPor: 'u2' })
    msg(clienteId, 'in', 'Combinado, obrigado!', at(Math.min(dia - 1, -1), 11, 5))
  })

  // numera os rascunhos depois do histórico
  notas.filter((n) => n.status === 'rascunho').forEach((n) => { n.numero = null })

  const despesas = []
  for (let m = 0; m < 2; m++) {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() - m, 5)
    const iso = base.toISOString()
    despesas.push(
      { id: `d${despesas.length + 1}`, descricao: 'Aluguel do galpão', categoria: 'Aluguel', valor: 3500, data: iso },
      { id: `d${despesas.length + 2}`, descricao: 'Salários', categoria: 'Salários', valor: 7800, data: iso },
      { id: `d${despesas.length + 3}`, descricao: 'Verba Meta Ads', categoria: 'Tráfego', valor: 1500, data: iso },
      { id: `d${despesas.length + 4}`, descricao: 'Energia e internet', categoria: 'Outras', valor: 620, data: iso },
    )
  }

  // ---------- Rastreio do Meta Ads ----------
  // Liga cada cliente que veio de anúncio à campanha e ao anúncio (no sistema real isso vem do
  // "referral" da mensagem de clique para o WhatsApp: ad_id, source_url e ctwa_clid).
  const campanhas = structuredClone(campanhasIniciais)
  const anuncios = structuredClone(anunciosIniciais)
  const mesAtual = hoje.toISOString().slice(0, 7)
  const mesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 15).toISOString().slice(0, 7)
  const verba = { cp1: 700, cp2: 600, cp3: 200 }
  campanhas.forEach((c) => { c.investimento = { [mesAtual]: verba[c.id], [mesAnterior]: verba[c.id] } })
  let alterna = 0
  for (const c of clientes) {
    const camp = campanhas.find((x) => x.origem === c.origem)
    if (!camp) continue
    const ads = anuncios.filter((a) => a.campanhaId === camp.id)
    const ad = ads[alterna++ % ads.length]
    c.campanhaId = camp.id
    c.anuncioId = ad.id
    c.ctwaClid = `ARA${Math.floor(r() * 1e12).toString(36).toUpperCase()}`
  }
  const eventosMeta = []
  const evento = (tipo, clienteId, cardId, criadoEm, valor = null) => {
    const c = clientes.find((x) => x.id === clienteId)
    eventosMeta.push({ id: `e${eventosMeta.length + 1}`, tipo, clienteId, cardId, campanhaId: c.campanhaId, anuncioId: c.anuncioId,
      valor, criadoEm, status: 'enviado' })
  }
  for (const card of cards) {
    const c = clientes.find((x) => x.id === card.clienteId)
    if (!c.anuncioId) continue
    evento('Lead', c.id, card.id, c.criadoEm)
    const ag = agendamentos.find((a) => a.cardId === card.id)
    if (ag) evento('Agendamento', c.id, card.id, ag.sinalPagoEm, ag.valorSinal)
    const nota = notas.find((n) => n.cardId === card.id && n.status === 'fechada')
    if (nota) evento('Compra', c.id, card.id, nota.fechadaEm, nota.itens.reduce((a, i) => a + i.qtd * i.preco, 0) - (nota.desconto || 0))
  }

  return {
    versao: VERSAO_DADOS,
    templatesVersao: TEMPLATES_VERSAO,
    usuarioAtualId: null,
    meta: {
      datasetId: '',
      envioAtivo: true,
      eventos: { Lead: true, Agendamento: true, Compra: true },
    },
    campanhas, anuncios, eventosMeta,
    conexao: { status: 'conectado', numero: '(11) 98888-0000', desde: at(-10, 9) },
    config: {
      modoEnvio: 'sugerido',
      valorSinalPadrao: 100,
      chavePix: 'pix@danlub.com.br',
      favorecido: 'Dan Lub Auto Center LTDA',
      endereco: 'Rua das Oficinas, 123 — São Paulo/SP',
    },
    perfis: structuredClone(perfisIniciais),
    usuarios, produtos, servicos, templates,
    clientes, veiculos, cards, mensagens, followups, agendamentos, notas, despesas,
    proximoNumeroNota: numeroNota + 1,
  }
}
