import { useState } from 'react'
import { horariosLivres, infoCard, useStore } from '../store.jsx'
import { Etiqueta, Modal } from '../components.jsx'
import {
  addDays, brl, etiquetaAgenda, fmtData, fmtDataLonga, fmtDiaSemana, fmtHora, HORA_ABRE, HORA_FECHA,
  sameDay, startOfDay, startOfMonth, startOfWeek,
} from '../utils.js'
import { ir } from '../App.jsx'

const ALT_HORA = 56

export default function Agenda() {
  const { s } = useStore()
  const [visao, setVisao] = useState(() => (window.innerWidth < 768 ? 'dia' : 'semana'))
  const [ref, setRef] = useState(startOfDay(new Date()))
  const [aberto, setAberto] = useState(null)

  const passo = (n) => {
    if (visao === 'dia') setRef(addDays(ref, n))
    else if (visao === 'semana') setRef(addDays(ref, 7 * n))
    else setRef(new Date(ref.getFullYear(), ref.getMonth() + n, 1))
  }
  const titulo = visao === 'dia' ? fmtDataLonga(ref)
    : visao === 'semana' ? `${fmtData(startOfWeek(ref))} a ${fmtData(addDays(startOfWeek(ref), 5))}`
    : ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  const eventos = s.agendamentos.map((a) => {
    const card = s.cards.find((c) => c.id === a.cardId)
    return { ag: a, card, ...infoCard(s, card) }
  })

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Agenda</h1>
          <p className="muted">Sincronizada com o Google Agenda da oficina · arraste um serviço para reagendar e o cliente é avisado.</p>
        </div>
        <div className="filtros">
          <div className="segmentado">
            {['dia', 'semana', 'mes'].map((v) => (
              <button key={v} className={visao === v ? 'sel' : ''} onClick={() => setVisao(v)}>{v === 'mes' ? 'Mês' : v[0].toUpperCase() + v.slice(1)}</button>
            ))}
          </div>
          <button onClick={() => passo(-1)} aria-label="Anterior">‹</button>
          <button onClick={() => setRef(startOfDay(new Date()))}>Hoje</button>
          <button onClick={() => passo(1)} aria-label="Próximo">›</button>
          <strong className="titulo-periodo">{titulo}</strong>
        </div>
      </header>
      <div className="legenda">
        {s.servicos.map((x) => <span key={x.id}><i style={{ background: x.cor }} />{x.nome}</span>)}
        <span className="gcal">● Google Agenda conectado</span>
      </div>
      {visao === 'mes'
        ? <Mes ref0={ref} eventos={eventos} onAbrir={setAberto} onDia={(d) => { setRef(d); setVisao('dia') }} />
        : <Grade dias={visao === 'dia' ? [ref] : [0, 1, 2, 3, 4, 5].map((i) => addDays(startOfWeek(ref), i))} eventos={eventos} onAbrir={setAberto} />}
      {aberto && <DetalheEvento ev={eventos.find((e) => e.ag.id === aberto)} onFechar={() => setAberto(null)} />}
    </div>
  )
}

function Grade({ dias, eventos, onAbrir }) {
  const { s, acoes, avisar } = useStore()
  const [arr, setArr] = useState(null)
  const horas = []
  for (let h = HORA_ABRE; h < HORA_FECHA; h++) horas.push(h)

  const soltar = (dia, h) => {
    const ev = eventos.find((e) => e.ag.id === arr)
    setArr(null)
    if (!ev) return
    const novo = new Date(dia); novo.setHours(h, 0, 0, 0)
    const dur = (new Date(ev.ag.fim) - new Date(ev.ag.inicio)) / 60000
    if (!horariosLivres(s, dia, dur, ev.ag.id).some((x) => x.getTime() === novo.getTime())) return avisar('Horário indisponível')
    acoes.reagendar(ev.ag.id, novo)
    avisar(`Reagendado para ${fmtDiaSemana(novo)} ${fmtData(novo)} às ${fmtHora(novo)} · Google Agenda atualizado e cliente avisado`)
  }

  return (
    <div className="grade-agenda" style={{ gridTemplateColumns: `56px repeat(${dias.length}, 1fr)` }}>
      <div />
      {dias.map((d) => (
        <div key={d.toISOString()} className={`ga-cab ${sameDay(d, new Date()) ? 'hoje' : ''}`}>
          <small>{fmtDiaSemana(d)}</small> <strong>{d.getDate()}</strong>
        </div>
      ))}
      <div className="ga-horas">
        {horas.map((h) => <div key={h} style={{ height: ALT_HORA }}>{String(h).padStart(2, '0')}:00</div>)}
      </div>
      {dias.map((d) => {
        const doDia = eventos.filter((e) => sameDay(e.ag.inicio, d)).sort((a, b) => a.ag.inicio.localeCompare(b.ag.inicio))
        // duas faixas (2 elevadores): distribui eventos que se sobrepõem
        const faixas = [[], []]
        const pos = doDia.map((e) => {
          const ini = new Date(e.ag.inicio).getTime()
          const f = faixas.findIndex((fx) => !fx.some((x) => ini < x))
          const faixa = f < 0 ? 0 : f
          faixas[faixa].push(new Date(e.ag.fim).getTime())
          return { e, faixa }
        })
        const algumDuplo = pos.some((p) => p.faixa === 1)
        return (
          <div key={d.toISOString()} className="ga-dia">
            {horas.map((h) => (
              <div key={h} className="ga-slot" style={{ height: ALT_HORA }}
                onDragOver={(ev) => ev.preventDefault()} onDrop={() => soltar(d, h)} />
            ))}
            {pos.map(({ e, faixa }) => {
              const ini = new Date(e.ag.inicio)
              const top = (ini.getHours() - HORA_ABRE + ini.getMinutes() / 60) * ALT_HORA
              const alt = ((new Date(e.ag.fim) - ini) / 3600000) * ALT_HORA
              const etq = etiquetaAgenda(e.ag, e.nota?.status === 'fechada')
              return (
                <div key={e.ag.id} className={`ga-ev ${e.ag.status}`} draggable={e.ag.status !== 'realizado'}
                  onDragStart={() => setArr(e.ag.id)} onClick={() => onAbrir(e.ag.id)}
                  style={{ top, height: alt - 3, borderLeftColor: e.servico?.cor, background: `${e.servico?.cor}1f`,
                    left: algumDuplo ? `${faixa * 50}%` : 0, width: algumDuplo ? '50%' : '100%' }}>
                  <strong>{e.servico?.nome}</strong>
                  <span>{e.veiculo?.marca} {e.veiculo?.modelo} · {e.cliente?.nome.split(' ')[0]}</span>
                  <span className="ga-ev-etqs">
                    {e.ag.status === 'realizado' ? <Etiqueta cor="verde">Concluído</Etiqueta> : etq && <Etiqueta cor={etq.cor}>{etq.texto}</Etiqueta>}
                    {e.ag.status === 'reagendado' && <Etiqueta cor="roxo">Reagendado</Etiqueta>}
                  </span>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function Mes({ ref0, eventos, onAbrir, onDia }) {
  const ini = startOfWeek(startOfMonth(ref0))
  const dias = Array.from({ length: 42 }, (_, i) => addDays(ini, i))
  return (
    <div className="mes">
      {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <div key={d} className="mes-cab">{d}</div>)}
      {dias.map((d) => {
        const evs = eventos.filter((e) => sameDay(e.ag.inicio, d))
        return (
          <div key={d.toISOString()} className={`mes-dia ${d.getMonth() !== ref0.getMonth() ? 'fora' : ''} ${sameDay(d, new Date()) ? 'hoje' : ''}`}>
            <button className="link" onClick={() => onDia(d)}>{d.getDate()}</button>
            {evs.slice(0, 3).map((e) => (
              <div key={e.ag.id} className="mes-ev" style={{ borderLeftColor: e.servico?.cor }} onClick={() => onAbrir(e.ag.id)}>
                {fmtHora(e.ag.inicio)} {e.servico?.nome}
              </div>
            ))}
            {evs.length > 3 && <button className="link mais" onClick={() => onDia(d)}>+{evs.length - 3} serviços</button>}
          </div>
        )
      })}
    </div>
  )
}

function DetalheEvento({ ev, onFechar }) {
  const { ag, card, cliente, veiculo, servico, nota } = ev
  return (
    <Modal titulo={`${servico?.nome} · ${cliente?.nome}`} onFechar={onFechar}>
      <dl className="detalhes">
        <dt>Quando</dt><dd>{fmtDataLonga(ag.inicio)}, {fmtHora(ag.inicio)}–{fmtHora(ag.fim)}</dd>
        <dt>Carro</dt><dd>{veiculo?.marca} {veiculo?.modelo} {veiculo?.ano}</dd>
        <dt>Sinal</dt><dd>{brl(ag.valorSinal)}</dd>
        <dt>Status</dt><dd>{ag.status}</dd>
        <dt>Google Agenda</dt><dd className="muted">{servico?.nome} · {veiculo?.marca} {veiculo?.modelo} · {cliente?.nome}</dd>
      </dl>
      <footer>
        <button onClick={() => ir('conversas', card.clienteId)}>💬 Abrir conversa</button>
        {nota && <button className="primario" onClick={() => ir('notas', nota.id)}>🧾 {nota.status === 'fechada' ? 'Ver nota' : 'Abrir nota'}</button>}
      </footer>
    </Modal>
  )
}
