import { useMemo, useState } from 'react'
import { totaisNota, useStore } from '../store.jsx'
import { Etiqueta, Kpi } from '../components.jsx'
import { brl, downloadCSV, fmtData, fmtHora, pct, startOfMonth } from '../utils.js'
import { ir } from '../App.jsx'

const NOME_EVENTO = { Lead: 'Lead (nova conversa)', Agendamento: 'Agendamento (sinal pago)', Compra: 'Compra (venda ganha)' }

export default function MetaAds() {
  const { s, acoes, avisar } = useStore()
  const [ref, setRef] = useState(startOfMonth(new Date()))
  const mes = ref.toISOString().slice(0, 7)
  const ini = ref
  const fim = new Date(ref.getFullYear(), ref.getMonth() + 1, 1)
  const dentro = (d) => d && new Date(d) >= ini && new Date(d) < fim

  const { linhas, vendas, total } = useMemo(() => {
    const porAnuncio = {}
    const novo = () => ({ leads: 0, orcamentos: 0, agendados: 0, vendas: 0, valor: 0 })
    const vendas = []
    for (const c of s.clientes) {
      if (!c.anuncioId) continue
      const card = s.cards.find((k) => k.clienteId === c.id)
      const a = (porAnuncio[c.anuncioId] ??= novo())
      if (dentro(c.criadoEm)) {
        a.leads++
        if (card?.valorOrcamento != null && !['lead', 'interesse'].includes(card.coluna)) a.orcamentos++
        if (card && s.agendamentos.some((x) => x.cardId === card.id)) a.agendados++
      }
      const nota = card && s.notas.find((n) => n.cardId === card.id && n.status === 'fechada')
      if (nota && dentro(nota.fechadaEm)) {
        const v = totaisNota(nota).total
        a.vendas++; a.valor += v
        vendas.push({ nota, cliente: c, valor: v, servico: nota.itens.filter((i) => i.tipo === 'servico').map((i) => i.nome).join(' + ') })
      }
    }
    const linhas = s.campanhas.map((camp) => {
      const ads = s.anuncios.filter((a) => a.campanhaId === camp.id).map((ad) => ({ ad, ...(porAnuncio[ad.id] ?? novo()) }))
      const soma = (k) => ads.reduce((x, a) => x + a[k], 0)
      return { camp, ads, investimento: camp.investimento?.[mes] ?? 0,
        leads: soma('leads'), orcamentos: soma('orcamentos'), agendados: soma('agendados'), vendas: soma('vendas'), valor: soma('valor') }
    })
    const total = ['investimento', 'leads', 'orcamentos', 'agendados', 'vendas', 'valor'].reduce((o, k) => ({ ...o, [k]: linhas.reduce((x, l) => x + l[k], 0) }), {})
    vendas.sort((a, b) => b.nota.fechadaEm.localeCompare(a.nota.fechadaEm))
    return { linhas, vendas, total }
  }, [s, mes])

  const nomeAd = (id) => s.anuncios.find((a) => a.id === id)
  const nomeCamp = (id) => s.campanhas.find((c) => c.id === id)
  const eventos = [...s.eventosMeta].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 12)
  const div = (a, b) => (b ? a / b : null)

  const exportar = () => downloadCSV(`meta-ads-${mes}.csv`, [
    ['Campanha', 'Anúncio', 'ID do anúncio', 'Investimento', 'Leads', 'Orçamentos', 'Agendados', 'Vendas ganhas', 'Valor ganho', 'ROAS'],
    ...linhas.flatMap((l) => l.ads.map((a) => [l.camp.nome, a.ad.nome, a.ad.metaId, '', a.leads, a.orcamentos, a.agendados, a.vendas, a.valor.toFixed(2).replace('.', ','), ''])
      .concat([[l.camp.nome, 'TOTAL DA CAMPANHA', l.camp.metaId, l.investimento, l.leads, l.orcamentos, l.agendados, l.vendas, l.valor.toFixed(2).replace('.', ','),
        l.investimento ? (l.valor / l.investimento).toFixed(2).replace('.', ',') : '']])),
  ])

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Meta Ads</h1>
          <p className="muted">Cada conversa que chega por anúncio guarda a campanha e o anúncio. Aqui isso é cruzado com as vendas ganhas.</p>
        </div>
        <div className="filtros">
          <button onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))} aria-label="Mês anterior">‹</button>
          <strong className="titulo-periodo">{ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
          <button onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))} aria-label="Próximo mês">›</button>
          <button onClick={exportar}>⬇️ Excel (CSV)</button>
        </div>
      </header>

      <div className="kpis">
        <Kpi rotulo="Investimento" valor={brl(total.investimento)} />
        <Kpi rotulo="Leads de anúncio" valor={total.leads} sub={div(total.investimento, total.leads) != null ? `${brl(total.investimento / total.leads)} por lead` : ''} />
        <Kpi rotulo="Vendas ganhas" valor={total.vendas} sub="fechadas no mês, de leads de anúncio" />
        <Kpi rotulo="Valor das vendas ganhas" valor={brl(total.valor)} />
        <Kpi rotulo="Custo por venda" valor={total.vendas ? brl(total.investimento / total.vendas) : '—'} />
        <Kpi rotulo="ROAS" valor={total.investimento ? `${(total.valor / total.investimento).toFixed(1).replace('.', ',')}x` : '—'} sub="valor ganho ÷ investimento" />
      </div>

      <div className="cartao">
        <h3>Campanhas e anúncios</h3>
        <div className="tabela-rolagem">
          <table className="tabela meta">
            <thead>
              <tr><th>Campanha / anúncio</th><th className="num">Investimento</th><th className="num">Leads</th><th className="num">Custo/lead</th>
                <th className="num">Orçamentos</th><th className="num">Agendados</th><th className="num">Vendas ganhas</th><th className="num">Valor ganho</th>
                <th className="num">Custo/venda</th><th className="num">ROAS</th></tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <FragmentoCampanha key={l.camp.id} l={l} mes={mes} onInvest={(v) => acoes.investimento(l.camp.id, mes, v)} />
              ))}
              <tr className="total-linha">
                <td>Total</td><td className="num">{brl(total.investimento)}</td><td className="num">{total.leads}</td>
                <td className="num">{total.leads ? brl(total.investimento / total.leads) : '—'}</td>
                <td className="num">{total.orcamentos}</td><td className="num">{total.agendados}</td><td className="num">{total.vendas}</td>
                <td className="num">{brl(total.valor)}</td><td className="num">{total.vendas ? brl(total.investimento / total.vendas) : '—'}</td>
                <td className="num">{total.investimento ? `${(total.valor / total.investimento).toFixed(1).replace('.', ',')}x` : '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="dica">O investimento é digitado por campanha (clique no valor). No sistema real ele vem sozinho da API de Marketing do Meta.</p>
      </div>

      <div className="duas-col">
        <div className="cartao">
          <h3>Vendas ganhas vindas de anúncio ({vendas.length})</h3>
          <table className="tabela">
            <thead><tr><th>Data</th><th>Cliente</th><th>Anúncio</th><th>Serviço</th><th className="num">Valor</th></tr></thead>
            <tbody>
              {vendas.slice(0, 30).map((v) => (
                <tr key={v.nota.id} className="clicavel" onClick={() => ir('notas', v.nota.id)}>
                  <td>{fmtData(v.nota.fechadaEm)}</td>
                  <td>{v.cliente.nome}</td>
                  <td><span className="muted">{nomeCamp(v.cliente.campanhaId)?.nome.split(' |')[0]} › </span>{nomeAd(v.cliente.anuncioId)?.nome}</td>
                  <td>{v.servico}</td>
                  <td className="num"><b>{brl(v.valor)}</b></td>
                </tr>
              ))}
              {!vendas.length && <tr><td colSpan={5} className="muted">Nenhuma venda ganha de anúncio neste mês.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="cartao">
          <h3>Integração com o Meta</h3>
          <div className="grade-form">
            <label className="campo">ID do conjunto de dados (Pixel / Dataset)
              <input placeholder="ex.: 1234567890123456" value={s.meta.datasetId} inputMode="numeric"
                onChange={(e) => acoes.metaConfig({ datasetId: e.target.value.replace(/\D/g, '') })} />
            </label>
            <label className="campo check"><input type="checkbox" checked={s.meta.envioAtivo} onChange={(e) => acoes.metaConfig({ envioAtivo: e.target.checked })} /> Enviar eventos ao Meta</label>
          </div>
          <div className="opcoes-linha">
            {Object.keys(NOME_EVENTO).map((k) => (
              <label key={k} className="opcao">
                <input type="checkbox" checked={s.meta.eventos[k]} onChange={(e) => acoes.metaConfig({ eventos: { ...s.meta.eventos, [k]: e.target.checked } })} />
                {NOME_EVENTO[k]}
              </label>
            ))}
          </div>
          <p className="dica">O token de acesso do Meta fica guardado no servidor, nunca nesta tela. Sem o ID do conjunto de dados, os eventos ficam pendentes e saem quando ele for preenchido.</p>
          <h4 style={{ marginTop: 14 }}>Últimos eventos de conversão</h4>
          <table className="tabela">
            <tbody>
              {eventos.map((e) => (
                <tr key={e.id}>
                  <td>{fmtData(e.criadoEm)} {fmtHora(e.criadoEm)}</td>
                  <td><b>{e.tipo}</b>{e.valor != null && <> · {brl(e.valor)}</>}</td>
                  <td className="muted">{nomeAd(e.anuncioId)?.nome}</td>
                  <td>{e.status === 'enviado' ? <Etiqueta cor="verde">enviado</Etiqueta> : <Etiqueta cor="amarelo">pendente</Etiqueta>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="pequeno" onClick={() => avisar('No sistema real: o botão mostra o retorno da API de Conversões (eventos recebidos e correspondidos)')}>Testar conexão</button>
        </div>
      </div>

      <div className="cartao como-funciona">
        <h3>Como o rastreio funciona</h3>
        <ol>
          <li><b>Clique no anúncio:</b> o cliente toca em "Enviar mensagem" num anúncio de clique para o WhatsApp.</li>
          <li><b>Primeira mensagem:</b> o WhatsApp entrega junto o <i>referral</i> do anúncio (ID do anúncio, link e o código <code>ctwa_clid</code>). O sistema grava campanha e anúncio no cliente. Se o referral não vier, reconhece pelo texto pronto do anúncio.</li>
          <li><b>Jornada:</b> a cada etapa importante (lead, agendamento com sinal, venda ganha) o sistema manda um evento ao Meta pela <b>API de Conversões</b>, com o <code>ctwa_clid</code> e o valor.</li>
          <li><b>Otimização:</b> o Meta passa a saber quais anúncios geram venda de verdade, não só conversa, e mostra o valor das compras no Gerenciador de Anúncios.</li>
        </ol>
        <p className="muted">O Pixel comum rastreia visitas a sites. Para conversas no WhatsApp, o caminho do Meta é este: referral do anúncio + API de Conversões, usando o mesmo conjunto de dados do Pixel.</p>
      </div>
    </div>
  )
}

function FragmentoCampanha({ l, onInvest }) {
  const [editando, setEditando] = useState(false)
  const roas = (v, i) => (i ? `${(v / i).toFixed(1).replace('.', ',')}x` : '—')
  return (
    <>
      <tr className="campanha">
        <td><b>{l.camp.nome}</b><small className="muted"> · ID {l.camp.metaId}</small></td>
        <td className="num">
          {editando
            ? <input className="qtd largo" type="number" autoFocus defaultValue={l.investimento} onBlur={(e) => { onInvest(e.target.value); setEditando(false) }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
            : <button className="link" onClick={() => setEditando(true)} title="Editar investimento do mês">{brl(l.investimento)}</button>}
        </td>
        <td className="num">{l.leads}</td>
        <td className="num">{l.leads ? brl(l.investimento / l.leads) : '—'}</td>
        <td className="num">{l.orcamentos}</td>
        <td className="num">{l.agendados}</td>
        <td className="num"><b>{l.vendas}</b></td>
        <td className="num"><b>{brl(l.valor)}</b></td>
        <td className="num">{l.vendas ? brl(l.investimento / l.vendas) : '—'}</td>
        <td className="num">{roas(l.valor, l.investimento)}</td>
      </tr>
      {l.ads.map((a) => (
        <tr key={a.ad.id} className="anuncio">
          <td>↳ {a.ad.nome}<small className="muted"> · “{a.ad.textoPronto}”</small></td>
          <td className="num muted">—</td>
          <td className="num">{a.leads}</td>
          <td className="num muted">—</td>
          <td className="num">{a.orcamentos}</td>
          <td className="num">{a.agendados}</td>
          <td className="num">{a.vendas}</td>
          <td className="num">{brl(a.valor)}</td>
          <td className="num muted">—</td>
          <td className="num muted">—</td>
        </tr>
      ))}
    </>
  )
}
