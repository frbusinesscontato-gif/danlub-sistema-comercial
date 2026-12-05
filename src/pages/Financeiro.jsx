import { useMemo, useState } from 'react'
import { totaisNota, useStore } from '../store.jsx'
import { Kpi, Modal } from '../components.jsx'
import {
  addDays, brl, downloadCSV, fmtData, fmtDataLonga, fmtDiaSemana, pct, sameDay, startOfDay, startOfMonth, startOfWeek,
} from '../utils.js'
import { ir } from '../App.jsx'

const CATEGORIAS_DESPESA = ['Tráfego', 'Aluguel', 'Salários', 'Outras']

export default function Financeiro() {
  const { s } = useStore()
  const [visao, setVisao] = useState('mes')
  const [ref, setRef] = useState(startOfDay(new Date()))
  const [f, setF] = useState({ servico: '', mecanico: '', vendedor: '' })
  const [despesaAberta, setDespesaAberta] = useState(false)

  const [ini, fim, dias] = useMemo(() => {
    if (visao === 'dia') return [ref, addDays(ref, 1), [ref]]
    if (visao === 'semana') {
      const i = startOfWeek(ref)
      return [i, addDays(i, 6), [0, 1, 2, 3, 4, 5].map((k) => addDays(i, k))]
    }
    const i = startOfMonth(ref)
    const f2 = new Date(i.getFullYear(), i.getMonth() + 1, 1)
    const ds = []
    for (let d = i; d < f2; d = addDays(d, 1)) if (d.getDay() !== 0) ds.push(d)
    return [i, f2, ds]
  }, [visao, ref])

  const passo = (n) => {
    if (visao === 'dia') setRef(addDays(ref, n))
    else if (visao === 'semana') setRef(addDays(ref, 7 * n))
    else setRef(new Date(ref.getFullYear(), ref.getMonth() + n, 1))
  }
  const titulo = visao === 'dia' ? fmtDataLonga(ref)
    : visao === 'semana' ? `Semana de ${fmtData(ini)} a ${fmtData(addDays(ini, 5))}`
    : ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  const linhas = useMemo(() => s.notas
    .filter((n) => n.status === 'fechada' && new Date(n.dataServico) >= ini && new Date(n.dataServico) < fim)
    .map((n) => {
      const card = s.cards.find((c) => c.id === n.cardId)
      const servicoPrincipal = n.itens.find((i) => i.tipo === 'servico')
      return {
        n, t: totaisNota(n), card,
        cliente: s.clientes.find((c) => c.id === n.clienteId),
        veiculo: s.veiculos.find((v) => v.id === n.veiculoId),
        servicoId: servicoPrincipal?.itemId, servicoNome: n.itens.filter((i) => i.tipo === 'servico').map((i) => i.nome).join(' + '),
      }
    })
    .filter((l) => (!f.servico || l.n.itens.some((i) => i.itemId === f.servico))
      && (!f.mecanico || l.n.mecanicoId === f.mecanico)
      && (!f.vendedor || l.card?.vendedorId === f.vendedor))
    .sort((a, b) => b.n.dataServico.localeCompare(a.n.dataServico)), [s, ini, fim, f])

  const soma = (k) => linhas.reduce((a, l) => a + l.t[k], 0)
  const fat = soma('total')
  const custo = soma('custo')
  const lucro = fat - custo
  const qtd = linhas.length
  const sinaisPendentes = s.agendamentos.filter((a) => a.status !== 'realizado' && a.sinalPagoEm).reduce((a, x) => a + Number(x.valorSinal), 0)

  const porDia = dias.map((d) => ({ d, v: linhas.filter((l) => sameDay(l.n.dataServico, d)).reduce((a, l) => a + l.t.total, 0) }))
  const porServico = Object.values(linhas.reduce((acc, l) => {
    const k = l.servicoNome
    acc[k] = acc[k] ?? { nome: k, qtd: 0, fat: 0, lucro: 0 }
    acc[k].qtd++; acc[k].fat += l.t.total; acc[k].lucro += l.t.lucro
    return acc
  }, {})).sort((a, b) => b.fat - a.fat)
  const porOrigem = Object.values(linhas.reduce((acc, l) => {
    const k = l.cliente?.origem ?? '—'
    acc[k] = acc[k] ?? { nome: k, qtd: 0, fat: 0 }
    acc[k].qtd++; acc[k].fat += l.t.total
    return acc
  }, {})).sort((a, b) => b.fat - a.fat)

  const exportar = () => downloadCSV(`financeiro-${visao}-${fmtData(ini).replace('/', '-')}.csv`, [
    ['Nota', 'Data', 'Cliente', 'Carro', 'Serviço', 'Valor', 'Custo', 'Lucro', 'Pagamento'],
    ...linhas.map((l) => [l.n.numero, fmtData(l.n.dataServico), l.cliente?.nome, `${l.veiculo?.marca} ${l.veiculo?.modelo}`, l.servicoNome,
      l.t.total.toFixed(2).replace('.', ','), l.t.custo.toFixed(2).replace('.', ','), l.t.lucro.toFixed(2).replace('.', ','), l.n.formaPagamento]),
  ])

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Financeiro</h1>
          <p className="muted">Calculado a partir das notas fechadas: ninguém digita números aqui.</p>
        </div>
        <div className="filtros">
          <div className="segmentado">
            {[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([v, r]) => (
              <button key={v} className={visao === v ? 'sel' : ''} onClick={() => setVisao(v)}>{r}</button>
            ))}
          </div>
          <button onClick={() => passo(-1)} aria-label="Anterior">‹</button>
          <button onClick={() => setRef(startOfDay(new Date()))}>Hoje</button>
          <button onClick={() => passo(1)} aria-label="Próximo">›</button>
          <strong className="titulo-periodo">{titulo}</strong>
        </div>
      </header>
      <div className="filtros linha nao-imprimir">
        <select value={f.servico} onChange={(e) => setF({ ...f, servico: e.target.value })}>
          <option value="">Todos os serviços</option>
          {s.servicos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
        </select>
        <select value={f.mecanico} onChange={(e) => setF({ ...f, mecanico: e.target.value })}>
          <option value="">Todos os mecânicos</option>
          {s.usuarios.filter((u) => u.papel === 'mecânico').map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>
        <select value={f.vendedor} onChange={(e) => setF({ ...f, vendedor: e.target.value })}>
          <option value="">Todos os vendedores</option>
          {s.usuarios.filter((u) => u.papel === 'vendedor').map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>
        <span className="espaco" />
        <button onClick={exportar}>⬇️ Excel (CSV)</button>
        <button onClick={() => window.print()}>🖨️ PDF</button>
        <button onClick={() => setDespesaAberta(true)}>+ Lançar despesa</button>
      </div>

      <div className="kpis">
        <Kpi rotulo="Faturamento" valor={brl(fat)} />
        <Kpi rotulo="Custo de peças e óleo" valor={brl(custo)} />
        <Kpi rotulo="Lucro" valor={brl(lucro)} />
        <Kpi rotulo="Margem" valor={fat ? pct(lucro / fat) : '—'} />
        <Kpi rotulo="Serviços" valor={qtd} />
        <Kpi rotulo="Ticket médio" valor={qtd ? brl(fat / qtd) : '—'} />
        <Kpi rotulo="Sinais a realizar" valor={brl(sinaisPendentes)} sub="serviços ainda não feitos" />
      </div>

      {visao !== 'dia' && (
        <div className="cartao">
          <h3>Faturamento por dia</h3>
          <Barras dados={porDia} />
        </div>
      )}

      <div className="duas-col">
        <div className="cartao">
          <h3>Serviços por tipo</h3>
          <table className="tabela">
            <thead><tr><th>Serviço</th><th className="num">Qtd</th><th className="num">Faturamento</th><th className="num">Lucro</th></tr></thead>
            <tbody>{porServico.map((x) => <tr key={x.nome}><td>{x.nome}</td><td className="num">{x.qtd}</td><td className="num">{brl(x.fat)}</td><td className="num">{brl(x.lucro)}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="cartao">
          <h3>Origem do lead</h3>
          <table className="tabela">
            <thead><tr><th>Origem</th><th className="num">Serviços</th><th className="num">Faturamento</th></tr></thead>
            <tbody>{porOrigem.map((x) => <tr key={x.nome}><td>{x.nome}</td><td className="num">{x.qtd}</td><td className="num">{brl(x.fat)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      {visao === 'mes' && <><DRE ini={ini} fim={fim} linhas={linhas} /><Comercial ini={ini} fim={fim} /></>}

      <div className="cartao">
        <h3>Serviços fechados ({qtd})</h3>
        <table className="tabela">
          <thead><tr><th>Nota</th><th>Data</th><th>Cliente</th><th>Carro</th><th>Serviço</th><th className="num">Valor</th><th className="num">Custo</th><th className="num">Lucro</th></tr></thead>
          <tbody>
            {linhas.slice(0, 200).map((l) => (
              <tr key={l.n.id} className="clicavel" onClick={() => ir('notas', l.n.id)}>
                <td>{l.n.numero}</td><td>{fmtData(l.n.dataServico)}</td><td>{l.cliente?.nome}</td>
                <td>{l.veiculo?.marca} {l.veiculo?.modelo}</td><td>{l.servicoNome}</td>
                <td className="num">{brl(l.t.total)}</td><td className="num">{brl(l.t.custo)}</td><td className="num">{brl(l.t.lucro)}</td>
              </tr>
            ))}
            {!linhas.length && <tr><td colSpan={8} className="muted">Nenhum serviço fechado no período.</td></tr>}
          </tbody>
        </table>
      </div>
      {despesaAberta && <ModalDespesa onFechar={() => setDespesaAberta(false)} />}
    </div>
  )
}

function Barras({ dados }) {
  const [hover, setHover] = useState(null)
  const W = 900, H = 220, pad = { l: 56, r: 8, t: 12, b: 28 }
  const max = Math.max(...dados.map((d) => d.v), 1)
  const passoY = max > 4000 ? 2000 : max > 2000 ? 1000 : 500
  const topo = Math.ceil(max / passoY) * passoY
  const bw = (W - pad.l - pad.r) / dados.length
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / topo)
  const ticks = []
  for (let v = 0; v <= topo; v += passoY) ticks.push(v)
  const mostrarRotulo = (i) => dados.length <= 8 || i % 3 === 0
  return (
    <div className="barras">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Faturamento por dia">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="grid" />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="eixo">{v >= 1000 ? `${v / 1000} mil` : v}</text>
          </g>
        ))}
        {dados.map((d, i) => {
          const x = pad.l + i * bw
          const larg = Math.min(bw - 2, 36)
          const bx = x + (bw - larg) / 2
          const h = H - pad.b - y(d.v)
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
              {d.v > 0 && (
                <path className={`barra ${hover === i ? 'hover' : ''}`}
                  d={`M${bx},${H - pad.b} v${-(h - Math.min(4, h))} q0,${-Math.min(4, h)} ${Math.min(4, h)},${-Math.min(4, h)} h${larg - 2 * Math.min(4, h)} q${Math.min(4, h)},0 ${Math.min(4, h)},${Math.min(4, h)} v${h - Math.min(4, h)} z`} />
              )}
              {mostrarRotulo(i) && <text x={x + bw / 2} y={H - 10} textAnchor="middle" className="eixo">{dados.length <= 8 ? fmtDiaSemana(d.d) : d.d.getDate()}</text>}
            </g>
          )
        })}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="base" />
      </svg>
      {hover !== null && (
        <div className="tooltip" style={{ left: `${((pad.l + (hover + 0.5) * bw) / W) * 100}%` }}>
          <small>{fmtDiaSemana(dados[hover].d)}, {fmtData(dados[hover].d)}</small>
          <strong>{brl(dados[hover].v)}</strong>
        </div>
      )}
    </div>
  )
}

function DRE({ ini, fim, linhas }) {
  const { s } = useStore()
  const bruta = linhas.reduce((a, l) => a + l.t.bruto, 0)
  const desc = linhas.reduce((a, l) => a + Number(l.n.desconto || 0), 0)
  const liquida = bruta - desc
  const custo = linhas.reduce((a, l) => a + l.t.custo, 0)
  const margem = liquida - custo
  const despesas = s.despesas.filter((d) => new Date(d.data) >= ini && new Date(d.data) < fim)
  const porCat = CATEGORIAS_DESPESA.map((c) => ({ c, v: despesas.filter((d) => d.categoria === c).reduce((a, d) => a + d.valor, 0) }))
  const totalDesp = porCat.reduce((a, x) => a + x.v, 0)
  const resultado = margem - totalDesp
  return (
    <div className="cartao">
      <h3>DRE do mês</h3>
      <table className="dre">
        <tbody>
          <tr><td>Receita bruta</td><td>{brl(bruta)}</td></tr>
          <tr className="menos"><td>(−) Descontos</td><td>{brl(desc)}</td></tr>
          <tr className="sub"><td>= Receita líquida</td><td>{brl(liquida)}</td></tr>
          <tr className="menos"><td>(−) Custo de peças e óleo</td><td>{brl(custo)}</td></tr>
          <tr className="sub"><td>= Margem bruta</td><td>{brl(margem)} <small>{liquida ? pct(margem / liquida) : ''}</small></td></tr>
          {porCat.map((x) => <tr key={x.c} className="menos"><td>(−) {x.c}</td><td>{brl(x.v)}</td></tr>)}
          <tr className={`total ${resultado < 0 ? 'neg' : ''}`}><td>= Resultado</td><td>{brl(resultado)}</td></tr>
        </tbody>
      </table>
    </div>
  )
}

function Comercial({ ini, fim }) {
  const { s } = useStore()
  const dentro = (d) => new Date(d) >= ini && new Date(d) < fim
  const clientesMes = s.clientes.filter((c) => dentro(c.criadoEm))
  const cardsMes = s.cards.filter((k) => clientesMes.some((c) => c.id === k.clienteId))
  const temAg = (k) => s.agendamentos.some((a) => a.cardId === k.id)
  const leads = cardsMes.length
  const interesse = cardsMes.filter((k) => k.servicoId).length
  const orcamento = cardsMes.filter((k) => k.valorOrcamento != null && k.coluna !== 'interesse').length
  const agendados = cardsMes.filter(temAg).length
  const concluidos = cardsMes.filter((k) => k.coluna === 'concluido').length
  const perdidas = s.cards.filter((k) => k.coluna === 'perdida' && dentro(k.entrouColunaEm))
  const motivos = Object.entries(perdidas.reduce((a, k) => ({ ...a, [k.motivoPerda]: (a[k.motivoPerda] || 0) + 1 }), {}))
  const trafego = s.despesas.filter((d) => d.categoria === 'Tráfego' && dentro(d.data)).reduce((a, d) => a + d.valor, 0)
  const agMeta = s.agendamentos.filter((a) => dentro(a.inicio) && s.clientes.find((c) => c.id === s.cards.find((k) => k.id === a.cardId)?.clienteId)?.origem.startsWith('Meta')).length
  const taxa = (a, b) => (b ? pct(a / b) : '—')
  const etapas = [
    ['Leads de entrada', leads, null],
    ['Interesse', interesse, taxa(interesse, leads)],
    ['Orçamento', orcamento, taxa(orcamento, interesse)],
    ['Agendado', agendados, taxa(agendados, orcamento)],
    ['Concluído', concluidos, taxa(concluidos, agendados)],
  ]
  return (
    <div className="duas-col">
      <div className="cartao">
        <h3>Funil comercial do mês</h3>
        <div className="funil">
          {etapas.map(([nome, v, t]) => (
            <div key={nome} className="funil-linha">
              <span className="funil-nome">{nome}</span>
              <div className="funil-barra"><div style={{ width: `${leads ? (v / leads) * 100 : 0}%` }} /></div>
              <strong>{v}</strong>
              <small className="muted">{t ? `${t} da etapa anterior` : ''}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="cartao">
        <h3>Perdas e custo de aquisição</h3>
        <table className="tabela">
          <thead><tr><th>Motivo da perda</th><th className="num">Qtd</th></tr></thead>
          <tbody>
            {motivos.map(([m, q]) => <tr key={m}><td>{m}</td><td className="num">{q}</td></tr>)}
            {!motivos.length && <tr><td colSpan={2} className="muted">Nenhuma venda perdida.</td></tr>}
          </tbody>
        </table>
        <div className="kpis compacto">
          <Kpi rotulo="Verba de tráfego" valor={brl(trafego)} />
          <Kpi rotulo="Agendamentos Meta Ads" valor={agMeta} />
          <Kpi rotulo="Custo por agendamento" valor={agMeta ? brl(trafego / agMeta) : '—'} />
        </div>
      </div>
    </div>
  )
}

function ModalDespesa({ onFechar }) {
  const { s, acoes, avisar } = useStore()
  const [d, setD] = useState({ descricao: '', categoria: 'Outras', valor: '', data: new Date().toISOString().slice(0, 10) })
  const recentes = [...s.despesas].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8)
  return (
    <Modal titulo="Despesas" onFechar={onFechar} largura={560}>
      <div className="grade-form">
        <label className="campo">Descrição<input value={d.descricao} onChange={(e) => setD({ ...d, descricao: e.target.value })} /></label>
        <label className="campo">Categoria
          <select value={d.categoria} onChange={(e) => setD({ ...d, categoria: e.target.value })}>{CATEGORIAS_DESPESA.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="campo">Valor (R$)<input type="number" value={d.valor} onChange={(e) => setD({ ...d, valor: e.target.value })} /></label>
        <label className="campo">Data<input type="date" value={d.data} onChange={(e) => setD({ ...d, data: e.target.value })} /></label>
      </div>
      <footer>
        <button onClick={onFechar}>Fechar</button>
        <button className="primario" disabled={!d.descricao || !d.valor} onClick={() => {
          acoes.atualizarLista('despesas', { ...d, valor: Number(d.valor), data: new Date(d.data + 'T12:00:00').toISOString() })
          avisar('Despesa lançada'); setD({ ...d, descricao: '', valor: '' })
        }}>Lançar</button>
      </footer>
      <h4>Últimas despesas</h4>
      <table className="tabela">
        <tbody>{recentes.map((x) => <tr key={x.id}><td>{fmtData(x.data)}</td><td>{x.descricao}</td><td>{x.categoria}</td><td className="num">{brl(x.valor)}</td></tr>)}</tbody>
      </table>
    </Modal>
  )
}
