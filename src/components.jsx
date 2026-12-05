import { useEffect, useState } from 'react'
import { horariosLivres, infoCard, useStore } from './store.jsx'
import { addDays, brl, etiquetaAgenda, fmtData, fmtDiaSemana, fmtHora, MOTIVOS_PERDA, startOfDay, tempoDesde } from './utils.js'

export function Modal({ titulo, onFechar, children, largura = 520 }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onFechar])
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="modal" style={{ maxWidth: largura }} role="dialog" aria-label={titulo}>
        <header>
          <h3>{titulo}</h3>
          <button className="fechar" onClick={onFechar} aria-label="Fechar">×</button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function Etiqueta({ cor, children, title }) {
  return <span className={`etq etq-${cor}`} title={title}>{children}</span>
}

export function EtiquetasAgenda({ card }) {
  const { s } = useStore()
  const { agendamento, nota } = infoCard(s, card)
  if (card.coluna !== 'agendados') return null
  const e = etiquetaAgenda(agendamento, nota && nota.status === 'fechada')
  if (!e) return null
  return (
    <>
      <Etiqueta cor={e.cor}>{e.texto}</Etiqueta>
      {e.extra && <Etiqueta cor={e.extra.cor}>{e.extra.texto}</Etiqueta>}
    </>
  )
}

export function Avatar({ nome, tamanho = 36 }) {
  const ini = nome.split(' ').map((p) => p[0]).slice(0, 2).join('')
  let h = 0
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <div className="avatar" style={{ width: tamanho, height: tamanho, background: `hsl(${h} 45% 88%)`, color: `hsl(${h} 45% 28%)` }}>
      {ini}
    </div>
  )
}

export function Kpi({ rotulo, valor, sub }) {
  return (
    <div className="kpi">
      <span>{rotulo}</span>
      <strong>{valor}</strong>
      {sub && <small>{sub}</small>}
    </div>
  )
}

/** Escolha de motivo ao mover para Venda perdida */
export function ModalMotivo({ onConfirmar, onFechar }) {
  const [motivo, setMotivo] = useState(MOTIVOS_PERDA[0])
  return (
    <Modal titulo="Motivo da venda perdida" onFechar={onFechar} largura={420}>
      <p className="muted">O motivo é obrigatório e entra nos indicadores do financeiro.</p>
      <div className="opcoes">
        {MOTIVOS_PERDA.map((m) => (
          <label key={m} className="opcao">
            <input type="radio" name="motivo" checked={motivo === m} onChange={() => setMotivo(m)} /> {m}
          </label>
        ))}
      </div>
      <footer>
        <button onClick={onFechar}>Cancelar</button>
        <button className="primario" onClick={() => onConfirmar(motivo)}>Mover para Venda perdida</button>
      </footer>
    </Modal>
  )
}

/** Calendário que mostra só os horários livres */
export function ModalAgendar({ card, onFechar }) {
  const { s, acoes, avisar } = useStore()
  const { servico, cliente } = infoCard(s, card)
  const dur = servico?.duracao ?? 60
  const dias = []
  for (let i = 0; dias.length < 7 && i < 14; i++) {
    const d = addDays(startOfDay(new Date()), i)
    if (d.getDay() !== 0) dias.push(d)
  }
  const [dia, setDia] = useState(dias.find((d) => horariosLivres(s, d, dur).length) ?? dias[0])
  const [hora, setHora] = useState(null)
  const [sinal, setSinal] = useState(s.config.valorSinalPadrao)
  const livres = horariosLivres(s, dia, dur)

  if (!servico) {
    return (
      <Modal titulo="Agendar" onFechar={onFechar}>
        <p>Marque primeiro o serviço de interesse no card.</p>
        <footer><button onClick={onFechar}>Ok</button></footer>
      </Modal>
    )
  }
  return (
    <Modal titulo={`Agendar · ${cliente.nome}`} onFechar={onFechar} largura={600}>
      <p className="muted">{servico.nome} · duração {dur / 60} h. Só aparecem horários livres (2 elevadores).</p>
      <div className="dias">
        {dias.map((d) => {
          const n = horariosLivres(s, d, dur).length
          return (
            <button key={d.toISOString()} className={`dia ${d.getTime() === dia.getTime() ? 'sel' : ''}`} disabled={!n}
              onClick={() => { setDia(d); setHora(null) }}>
              <small>{fmtDiaSemana(d)}</small>
              <strong>{fmtData(d)}</strong>
              <small>{n ? `${n} livres` : 'lotado'}</small>
            </button>
          )
        })}
      </div>
      <div className="horas">
        {livres.length === 0 && <p className="muted">Sem horários livres neste dia.</p>}
        {livres.map((h) => (
          <button key={h.toISOString()} className={`hora ${hora?.getTime() === h.getTime() ? 'sel' : ''}`} onClick={() => setHora(h)}>
            {fmtHora(h)}
          </button>
        ))}
      </div>
      <label className="campo">
        Sinal pago (R$)
        <input type="number" min="0" value={sinal} onChange={(e) => setSinal(e.target.value)} />
      </label>
      <div className="explica">
        Ao salvar: cria o evento na agenda e no Google Agenda, move o card para <b>Agendados</b>, envia o <b>T11</b>,
        programa o <b>T12</b> para a véspera às 10h e gera o rascunho da nota de serviço.
      </div>
      <footer>
        <button onClick={onFechar}>Cancelar</button>
        <button className="primario" disabled={!hora} onClick={() => {
          acoes.agendar(card.id, hora, sinal)
          avisar(`Agendado: ${fmtDiaSemana(hora)}, ${fmtData(hora)} às ${fmtHora(hora)} · T11 enviado`)
          onFechar()
        }}>Confirmar sinal e agendar</button>
      </footer>
    </Modal>
  )
}

export function MiniCard({ card, onClick, draggable, onDragStart }) {
  const { s } = useStore()
  const { cliente, veiculo, servico, vendedor } = infoCard(s, card)
  return (
    <div className="kcard" onClick={onClick} draggable={draggable} onDragStart={onDragStart}>
      <div className="kcard-top">
        <strong>{cliente?.nome}</strong>
        {card.naoLidas > 0 && <span className="badge">{card.naoLidas}</span>}
      </div>
      <div className="muted">{veiculo ? `${veiculo.marca} ${veiculo.modelo}` : 'Carro não informado'}</div>
      <div>{servico?.nome ?? <span className="muted">Serviço a identificar</span>}</div>
      {card.valorOrcamento != null && <div className="valor">{brl(card.valorOrcamento)}</div>}
      <div className="kcard-etqs">
        <EtiquetasAgenda card={card} />
        {card.aguardandoSinal && card.coluna === 'orcamento' && <Etiqueta cor="amarelo">Aguardando sinal</Etiqueta>}
        {card.coluna === 'perdida' && <Etiqueta cor="cinza">{card.motivoPerda}</Etiqueta>}
        {card.coluna === 'lead' && Date.now() - new Date(card.entrouColunaEm) > 5 * 60000 && !s.mensagens.some((m) => m.clienteId === card.clienteId && m.direcao === 'out') && (
          <Etiqueta cor="vermelho" title="Mais de 5 minutos sem resposta">Sem resposta +5 min</Etiqueta>
        )}
      </div>
      <div className="kcard-rodape">
        <span title="Tempo na coluna">⏱ {tempoDesde(card.entrouColunaEm)}</span>
        <span>{vendedor?.nome}</span>
        <span className="origem" title="Origem do lead">{cliente?.origem}</span>
      </div>
    </div>
  )
}
