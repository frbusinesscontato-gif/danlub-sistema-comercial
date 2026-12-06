import { useEffect, useMemo, useState } from 'react'
import { mecanicos, totaisNota, useStore } from '../store.jsx'
import { Etiqueta, Kpi } from '../components.jsx'
import { brl, fmtData, fmtDataLonga, fmtHora, FORMAS_PAGAMENTO, pct, uid } from '../utils.js'
import { ir } from '../App.jsx'

export default function Notas({ param }) {
  const { s } = useStore()
  const [filtro, setFiltro] = useState('rascunho')
  const lista = useMemo(() => s.notas
    .filter((n) => filtro === 'todas' || n.status === filtro)
    .sort((a, b) => (filtro === 'rascunho' ? a.dataServico.localeCompare(b.dataServico) : b.dataServico.localeCompare(a.dataServico)))
    .slice(0, 80), [s.notas, filtro])
  const sel = s.notas.find((n) => n.id === param) ?? lista[0]

  return (
    <div className={`notas ${param ? 'com-selecao' : ''}`}>
      <section className="lista-notas">
        <div className="segmentado">
          {[['rascunho', 'Abertas'], ['fechada', 'Fechadas'], ['todas', 'Todas']].map(([v, r]) => (
            <button key={v} className={filtro === v ? 'sel' : ''} onClick={() => setFiltro(v)}>{r}</button>
          ))}
        </div>
        {lista.map((n) => {
          const cli = s.clientes.find((c) => c.id === n.clienteId)
          const vei = s.veiculos.find((v) => v.id === n.veiculoId)
          const t = totaisNota(n)
          return (
            <a key={n.id} href={`#/notas/${n.id}`} className={`item-nota ${sel?.id === n.id ? 'sel' : ''}`}>
              <div className="ic-linha">
                <strong>{n.numero ? `Nº ${n.numero}` : 'Rascunho'}</strong>
                <small>{fmtData(n.dataServico)} {fmtHora(n.dataServico)}</small>
              </div>
              <div>{cli?.nome}</div>
              <div className="ic-linha muted"><span>{vei?.marca} {vei?.modelo}</span><span>{brl(t.total)}</span></div>
            </a>
          )
        })}
      </section>
      {sel ? <EditorNota key={sel.id + sel.status} nota0={sel} /> : <div className="vazio">Nenhuma nota.</div>}
    </div>
  )
}

function EditorNota({ nota0 }) {
  const { s, acoes, avisar } = useStore()
  const [n, setN] = useState(nota0)
  useEffect(() => setN(nota0), [nota0])
  const fechada = n.status === 'fechada'
  const cli = s.clientes.find((c) => c.id === n.clienteId)
  const vei = s.veiculos.find((v) => v.id === n.veiculoId)
  const t = totaisNota(n)
  const alterada = JSON.stringify(n) !== JSON.stringify(nota0)

  const setItem = (id, dados) => setN({ ...n, itens: n.itens.map((i) => (i.id === id ? { ...i, ...dados } : i)) })
  const addServico = (id) => {
    const sv = s.servicos.find((x) => x.id === id)
    const novos = [{ id: uid('i'), tipo: 'servico', itemId: sv.id, nome: sv.nome, qtd: 1, custo: 0, preco: sv.preco }]
    sv.kit.forEach((k) => {
      const p = s.produtos.find((x) => x.id === k.produtoId)
      novos.push({ id: uid('i'), tipo: 'produto', itemId: p.id, nome: p.nome, qtd: k.qtd, custo: p.custo, preco: p.preco })
    })
    setN({ ...n, itens: [...n.itens, ...novos] })
    if (sv.kit.length) avisar(`Kit sugerido de ${sv.nome} adicionado`)
  }
  const addProduto = (id) => {
    const p = s.produtos.find((x) => x.id === id)
    setN({ ...n, itens: [...n.itens, { id: uid('i'), tipo: 'produto', itemId: p.id, nome: p.nome, qtd: 1, custo: p.custo, preco: p.preco }] })
  }

  return (
    <section className="editor-nota">
      <div className="nota-acoes nao-imprimir">
        <a href="#/notas" className="so-celular voltar-link">‹ Todas as notas</a>
        <div>
          <h1>{n.numero ? `Nota de serviço Nº ${n.numero}` : 'Nota de serviço · rascunho'}</h1>
          {fechada ? <Etiqueta cor="verde">Fechada · lançada no financeiro</Etiqueta> : <Etiqueta cor="amarelo">Aberta · ainda não entra no financeiro</Etiqueta>}
        </div>
        <div className="botoes">
          <button onClick={() => ir('conversas', n.clienteId)}>💬 Conversa</button>
          <button onClick={() => window.print()}>🖨️ Imprimir / PDF</button>
          {fechada && <button onClick={() => avisar('No sistema real: PDF enviado ao cliente pelo WhatsApp')}>📤 Enviar PDF</button>}
          {!fechada && <button disabled={!alterada} onClick={() => { acoes.salvarNota(n); avisar('Rascunho salvo') }}>Salvar</button>}
          {!fechada && (
            <button className="primario" disabled={!n.mecanicoId} title={!n.mecanicoId ? 'Escolha o mecânico' : ''}
              onClick={() => { acoes.fecharNota(n); avisar('Nota fechada · card em "Serviço concluído" · lançada no financeiro') }}>
              ✓ Fechar nota (serviço concluído)
            </button>
          )}
        </div>
      </div>

      <div className="folha">
        <div className="folha-cab">
          <div>
            <strong className="logo-txt">DAN LUB AUTO CENTER</strong>
            <small className="muted">{s.config.endereco}</small>
          </div>
          <div className="dir">
            <strong>{n.numero ? `Nº ${n.numero}` : 'RASCUNHO'}</strong>
            <small>{fmtDataLonga(n.dataServico)}</small>
          </div>
        </div>

        <div className="grade-dados">
          <div><label>Cliente</label><span>{cli?.nome}</span></div>
          <div><label>Telefone</label><span>{cli?.telefone}</span></div>
          <div><label>Carro</label><span>{vei?.marca} {vei?.modelo} {vei?.ano}</span></div>
          <div><label>Placa</label>
            {fechada ? <span>{n.placa || vei?.placa}</span> : <input placeholder={vei?.placa || 'ABC1D23'} value={n.placa ?? ''} onChange={(e) => setN({ ...n, placa: e.target.value.toUpperCase() })} />}
          </div>
          <div><label>Km</label>
            {fechada ? <span>{Number(n.km || vei?.km || 0).toLocaleString('pt-BR')}</span> : <input type="number" placeholder={vei?.km} value={n.km ?? ''} onChange={(e) => setN({ ...n, km: e.target.value })} />}
          </div>
          <div><label>Mecânico</label>
            {fechada ? <span>{s.usuarios.find((u) => u.id === n.mecanicoId)?.nome}</span> : (
              <select value={n.mecanicoId ?? ''} onChange={(e) => setN({ ...n, mecanicoId: e.target.value })}>
                <option value="" disabled>Escolha…</option>
                {mecanicos(s).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
              </select>
            )}
          </div>
        </div>

        <table className="tabela itens">
          <thead>
            <tr><th>Item</th><th className="num">Qtd</th><th className="num">Preço un.</th><th className="num">Total</th>
              <th className="num interno">Custo un.</th><th className="num interno">Custo</th>{!fechada && <th className="nao-imprimir" />}</tr>
          </thead>
          <tbody>
            {n.itens.map((i) => (
              <tr key={i.id}>
                <td>{i.tipo === 'servico' ? '🔧 ' : '📦 '}{i.nome}</td>
                <td className="num">{fechada ? i.qtd : <input className="qtd" type="number" min="0" step="0.5" value={i.qtd} onChange={(e) => setItem(i.id, { qtd: Number(e.target.value) })} />}</td>
                <td className="num">{fechada ? brl(i.preco) : <input className="qtd largo" type="number" min="0" value={i.preco} onChange={(e) => setItem(i.id, { preco: Number(e.target.value) })} />}</td>
                <td className="num">{brl(i.qtd * i.preco)}</td>
                <td className="num interno">{i.tipo === 'produto' ? brl(i.custo) : '—'}</td>
                <td className="num interno">{i.tipo === 'produto' ? brl(i.qtd * i.custo) : '—'}</td>
                {!fechada && <td className="nao-imprimir"><button className="link" onClick={() => setN({ ...n, itens: n.itens.filter((x) => x.id !== i.id) })}>remover</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
        {!fechada && (
          <div className="add-itens nao-imprimir">
            <select value="" onChange={(e) => addServico(e.target.value)}>
              <option value="">+ Adicionar serviço (traz o kit sugerido)</option>
              {s.servicos.map((x) => <option key={x.id} value={x.id}>{x.nome} · {brl(x.preco)}</option>)}
            </select>
            <select value="" onChange={(e) => addProduto(e.target.value)}>
              <option value="">+ Adicionar peça / óleo</option>
              {s.produtos.map((p) => <option key={p.id} value={p.id}>{p.nome} · {brl(p.preco)}</option>)}
            </select>
          </div>
        )}

        <div className="nota-rodape">
          <div className="pagamento">
            <label>Forma de pagamento</label>
            {fechada ? <span>{n.formaPagamento}</span> : (
              <div className="segmentado">
                {FORMAS_PAGAMENTO.map((fp) => <button key={fp} className={n.formaPagamento === fp ? 'sel' : ''} onClick={() => setN({ ...n, formaPagamento: fp })}>{fp}</button>)}
              </div>
            )}
          </div>
          <table className="totais">
            <tbody>
              <tr><td>Serviços</td><td>{brl(t.servicos)}</td></tr>
              <tr><td>Peças e óleo</td><td>{brl(t.pecas)}</td></tr>
              <tr><td>Desconto</td><td>{fechada ? `− ${brl(n.desconto)}` : <input className="qtd largo" type="number" min="0" value={n.desconto} onChange={(e) => setN({ ...n, desconto: Number(e.target.value) })} />}</td></tr>
              <tr className="forte"><td>Valor cobrado</td><td>{brl(t.total)}</td></tr>
              <tr><td>Sinal pago</td><td>− {brl(n.sinal)}</td></tr>
              <tr className="forte"><td>Saldo a receber</td><td>{brl(t.saldo)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="kpis nao-imprimir">
        <Kpi rotulo="Custo total (peças e óleo)" valor={brl(t.custo)} sub="quantidade × custo unitário" />
        <Kpi rotulo="Lucro do serviço" valor={brl(t.lucro)} sub="valor cobrado − custo" />
        <Kpi rotulo="Margem" valor={t.total ? pct(t.lucro / t.total) : '—'} />
      </div>
      <p className="dica nao-imprimir">O custo de cada peça fica gravado na linha da nota: se o preço de compra mudar no catálogo, as notas antigas não mudam.</p>
    </section>
  )
}
