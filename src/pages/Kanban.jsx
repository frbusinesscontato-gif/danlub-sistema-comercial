import { useMemo, useState } from 'react'
import { infoCard, useStore } from '../store.jsx'
import { MiniCard, ModalAgendar, ModalMotivo } from '../components.jsx'
import { addDays, brl, COLUNAS, startOfDay } from '../utils.js'
import { ir } from '../App.jsx'

export default function Kanban() {
  const { s, acoes, avisar } = useStore()
  const [f, setF] = useState({ vendedor: '', servico: '', origem: '', periodo: '30' })
  const [arrastando, setArrastando] = useState(null)
  const [sobre, setSobre] = useState(null)
  const [modal, setModal] = useState(null)

  const origens = [...new Set(s.clientes.map((c) => c.origem))]
  const cards = useMemo(() => {
    const limite = f.periodo ? addDays(startOfDay(new Date()), -Number(f.periodo)) : null
    return s.cards.filter((c) => {
      const cli = s.clientes.find((x) => x.id === c.clienteId)
      if (f.vendedor && c.vendedorId !== f.vendedor) return false
      if (f.servico && c.servicoId !== f.servico) return false
      if (f.origem && cli.origem !== f.origem) return false
      if (limite && ['concluido', 'perdida'].includes(c.coluna) && new Date(c.entrouColunaEm) < limite) return false
      return true
    })
  }, [s.cards, s.clientes, f])

  const soltar = (coluna) => {
    const card = s.cards.find((c) => c.id === arrastando)
    setArrastando(null); setSobre(null)
    if (!card || card.coluna === coluna) return
    if (coluna === 'perdida') return setModal({ tipo: 'motivo', card })
    if (coluna === 'agendados') return setModal({ tipo: 'agendar', card })
    if (coluna === 'concluido') {
      const { nota } = infoCard(s, card)
      if (!nota) return avisar('Agende o serviço antes: a nota nasce do agendamento')
      avisar('Feche a nota de serviço para concluir: ela lança no financeiro')
      return ir('notas', nota.id)
    }
    if (coluna === 'interesse' && !card.servicoId) return avisar('Marque o serviço de interesse na conversa antes')
    if (coluna === 'orcamento') return avisar('Envie o orçamento (T3) pela conversa: ele inicia os follow-ups')
    acoes.moverCard(card.id, coluna)
  }

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Jornada do cliente</h1>
          <p className="muted">Arraste os cards entre as colunas. O sistema também move sozinho quando a regra é cumprida.</p>
        </div>
        <div className="filtros">
          <select value={f.vendedor} onChange={(e) => setF({ ...f, vendedor: e.target.value })}>
            <option value="">Todos os vendedores</option>
            {s.usuarios.filter((u) => u.papel === 'vendedor').map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
          <select value={f.servico} onChange={(e) => setF({ ...f, servico: e.target.value })}>
            <option value="">Todos os serviços</option>
            {s.servicos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </select>
          <select value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value })}>
            <option value="">Todas as origens</option>
            {origens.map((o) => <option key={o}>{o}</option>)}
          </select>
          <select value={f.periodo} onChange={(e) => setF({ ...f, periodo: e.target.value })} title="Período para concluídos e perdidos">
            <option value="7">Fechados: 7 dias</option>
            <option value="30">Fechados: 30 dias</option>
            <option value="">Fechados: tudo</option>
          </select>
        </div>
      </header>
      <div className="kanban">
        {COLUNAS.map((col) => {
          const lista = cards.filter((c) => c.coluna === col.id).sort((a, b) => b.entrouColunaEm.localeCompare(a.entrouColunaEm))
          const total = lista.reduce((a, c) => a + (c.valorOrcamento || 0), 0)
          return (
            <section key={col.id} className={`kcol col-${col.id} ${sobre === col.id ? 'sobre' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setSobre(col.id) }}
              onDragLeave={() => setSobre(null)}
              onDrop={() => soltar(col.id)}>
              <header>
                <span className="kcol-nome">{col.nome}</span>
                <span className="kcol-qtd">{lista.length}</span>
              </header>
              {total > 0 && <div className="kcol-total">{brl(total)}</div>}
              <div className="kcol-cards">
                {lista.map((c) => (
                  <MiniCard key={c.id} card={c} draggable
                    onDragStart={(e) => { setArrastando(c.id); e.dataTransfer.effectAllowed = 'move' }}
                    onClick={() => ir('conversas', c.clienteId)} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
      {modal?.tipo === 'motivo' && <ModalMotivo onFechar={() => setModal(null)} onConfirmar={(m) => { acoes.moverCard(modal.card.id, 'perdida', m); setModal(null) }} />}
      {modal?.tipo === 'agendar' && <ModalAgendar card={modal.card} onFechar={() => setModal(null)} />}
    </div>
  )
}
