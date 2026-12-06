import { useEffect, useMemo, useRef, useState } from 'react'
import { cardDoCliente, infoCard, textoTemplate, useStore } from '../store.jsx'
import { Avatar, Etiqueta, EtiquetasAgenda, Modal, ModalAgendar, ModalMotivo } from '../components.jsx'
import { brl, colunaNome, COLUNAS, fmtData, fmtHora, ORIGENS, sameDay } from '../utils.js'
import { ir } from '../App.jsx'

export default function Conversas({ param }) {
  const { s, acoes } = useStore()
  const [busca, setBusca] = useState('')
  const [novoLead, setNovoLead] = useState(false)

  const conversas = useMemo(() => {
    const ultima = {}
    for (const m of s.mensagens) if (!ultima[m.clienteId] || m.criadoEm > ultima[m.clienteId].criadoEm) ultima[m.clienteId] = m
    return s.cards
      .filter((c) => ultima[c.clienteId] && c.coluna !== 'concluido')
      .map((c) => ({ card: c, cliente: s.clientes.find((x) => x.id === c.clienteId), ultima: ultima[c.clienteId] }))
      .filter((x) => x.cliente.nome.toLowerCase().includes(busca.toLowerCase()))
      .sort((a, b) => b.ultima.criadoEm.localeCompare(a.ultima.criadoEm))
  }, [s.mensagens, s.cards, s.clientes, busca])

  const [verPainel, setVerPainel] = useState(false)
  useEffect(() => setVerPainel(false), [param])
  // Detalhes entra no histórico: o botão voltar do celular fecha os detalhes em vez de sair da conversa
  useEffect(() => {
    const f = () => setVerPainel(!!window.history.state?.painel)
    window.addEventListener('popstate', f)
    return () => window.removeEventListener('popstate', f)
  }, [])
  const abrirPainel = () => { window.history.pushState({ painel: true }, ''); setVerPainel(true) }
  const fecharPainel = () => (window.history.state?.painel ? window.history.back() : setVerPainel(false))
  const selId = param ?? conversas[0]?.cliente.id
  const card = cardDoCliente(s, selId)

  return (
    <div className={`conversas ${param ? 'com-selecao' : ''} ${verPainel ? 'ver-painel' : ''}`}>
      <section className="lista-conversas">
        <div className="lista-topo">
          <input placeholder="Buscar conversa" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <button className="primario pequeno" onClick={() => setNovoLead(true)} title="Simula um número novo mandando mensagem">+ Simular lead</button>
        </div>
        {conversas.map(({ card: c, cliente, ultima }) => (
          <a key={c.id} href={`#/conversas/${cliente.id}`} className={`item-conversa ${cliente.id === selId ? 'sel' : ''}`}>
            <Avatar nome={cliente.nome} />
            <div className="ic-meio">
              <div className="ic-linha">
                <strong>{cliente.nome}</strong>
                <small>{sameDay(ultima.criadoEm, new Date()) ? fmtHora(ultima.criadoEm) : fmtData(ultima.criadoEm)}</small>
              </div>
              <div className="ic-msg">{ultima.direcao === 'out' && '✓ '}{ultima.texto.split('\n')[0]}</div>
              <div className="ic-etqs">
                <Etiqueta cor={`col-${c.coluna}`}>{colunaNome(c.coluna)}</Etiqueta>
                <EtiquetasAgenda card={c} />
              </div>
            </div>
            {c.naoLidas > 0 && <span className="badge">{c.naoLidas}</span>}
          </a>
        ))}
      </section>
      {card ? <Chat key={card.id} card={card} verPainel={verPainel} abrirPainel={abrirPainel} fecharPainel={fecharPainel} /> : <div className="vazio">Nenhuma conversa.</div>}
      {novoLead && <ModalNovoLead onFechar={() => setNovoLead(false)} />}
    </div>
  )
}

function Chat({ card, verPainel, abrirPainel, fecharPainel }) {
  const { s, acoes, avisar } = useStore()
  const { cliente, veiculo, servico, agendamento, nota } = infoCard(s, card)
  const [texto, setTexto] = useState('')
  const [tpl, setTpl] = useState(null)
  const [simular, setSimular] = useState('')
  const [modal, setModal] = useState(null)
  const [valorOrc, setValorOrc] = useState(card.valorOrcamento ?? '')
  const fim = useRef(null)
  const msgs = s.mensagens.filter((m) => m.clienteId === cliente.id).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
  const usuarios = Object.fromEntries(s.usuarios.map((u) => [u.id, u.nome]))

  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])
  useEffect(() => { if (card.naoLidas) acoes.atualizarLista('cards', { ...card, naoLidas: 0 }) }, [card, acoes])

  useEffect(() => {
    if (servico && card.valorOrcamento == null) {
      const kit = servico.kit.reduce((a, k) => a + k.qtd * (s.produtos.find((p) => p.id === k.produtoId)?.preco ?? 0), 0)
      setValorOrc(servico.preco + kit)
    }
  }, [servico, card.valorOrcamento, s.produtos])

  const templatesEtapa = s.templates.filter((t) => t.ativo && t.coluna === card.coluna)
  const followups = s.followups.filter((f) => f.cardId === card.id && f.status === 'pendente').sort((a, b) => a.agendadoPara.localeCompare(b.agendadoPara))

  const usarTemplate = (codigo) => {
    if (codigo === 'T3' && valorOrc) {
      setTexto(textoTemplate(s, 'T3', { ...card, valorOrcamento: Number(valorOrc) })); setTpl('T3-orc')
    } else { setTexto(textoTemplate(s, codigo, card)); setTpl(codigo) }
  }
  const enviar = () => {
    if (!texto.trim()) return
    if (tpl === 'T3-orc') {
      acoes.registrarOrcamento(card.id, valorOrc, texto)
      avisar('Orçamento enviado · follow-ups T4 (2 h), T5 (24 h) e T6 (72 h) programados')
    } else {
      acoes.enviar(cliente.id, texto, tpl)
    }
    setTexto(''); setTpl(null)
  }

  const mudarColuna = (col) => {
    if (col === card.coluna) return
    if (col === 'perdida') return setModal('motivo')
    if (col === 'agendados') return setModal('agendar')
    if (col === 'concluido') return nota ? ir('notas', nota.id) : avisar('Agende o serviço antes: a nota nasce do agendamento')
    acoes.moverCard(card.id, col)
  }

  return (
    <>
      <section className="chat">
        <header className="chat-topo">
          <a href="#/conversas" className="so-celular voltar" aria-label="Voltar para a lista">‹</a>
          <Avatar nome={cliente.nome} />
          <div className="chat-quem">
            <strong>{cliente.nome}</strong>
            <small className="muted">{cliente.telefone} · {cliente.origem}</small>
          </div>
          <button className="so-celular pequeno" onClick={verPainel ? fecharPainel : abrirPainel}>{verPainel ? 'Conversa' : 'Detalhes'}</button>
        </header>
        <div className="mensagens">
          {msgs.map((m, i) => {
            const novoDia = i === 0 || !sameDay(m.criadoEm, msgs[i - 1].criadoEm)
            return (
              <div key={m.id}>
                {novoDia && <div className="dia-sep">{sameDay(m.criadoEm, new Date()) ? 'Hoje' : fmtData(m.criadoEm)}</div>}
                <div className={`bolha ${m.direcao}`}>
                  {m.templateCodigo && <span className="tag-tpl">{m.templateCodigo}</span>}
                  <div className="bolha-texto">{m.texto}</div>
                  <small>
                    {m.direcao === 'out' && (m.enviadoPor === 'sistema' ? 'automático · ' : `${usuarios[m.enviadoPor] ?? ''} · `)}
                    {fmtHora(m.criadoEm)}
                  </small>
                </div>
              </div>
            )
          })}
          <div ref={fim} />
        </div>
        <div className="compor">
          {tpl && <div className="compor-tpl">Usando <b>{tpl === 'T3-orc' ? 'T3 · orçamento' : tpl}</b> · revise antes de enviar <button className="link" onClick={() => { setTpl(null); setTexto('') }}>descartar</button></div>}
          <div className="compor-linha">
            <button className="icone" title="Anexar imagem, áudio ou documento (no sistema real)" onClick={() => avisar('No sistema real: envio de mídia pelo sendMedia da Evolution API')}>📎</button>
            <textarea rows={texto.split('\n').length > 2 ? 5 : 2} placeholder="Digite uma mensagem" value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }} />
            <button className="primario" onClick={enviar}>Enviar</button>
          </div>
          <div className="simular">
            <span>Simular resposta do cliente:</span>
            <input value={simular} placeholder="ex.: Pode ser, qual horário tem?" onChange={(e) => setSimular(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && simular.trim()) { acoes.receber(cliente.id, simular); setSimular('') } }} />
            <button className="pequeno" disabled={!simular.trim()} onClick={() => { acoes.receber(cliente.id, simular); setSimular('') }}>Receber</button>
          </div>
        </div>
      </section>

      <aside className="painel">
        <div className="painel-voltar">
          <button onClick={fecharPainel} aria-label="Voltar para a conversa">‹</button>
          <Avatar nome={cliente.nome} />
          <div className="chat-quem">
            <strong>{cliente.nome}</strong>
            <small className="muted">Detalhes do cliente</small>
          </div>
        </div>
        {cliente.anuncioId && (() => {
          const ad = s.anuncios.find((a) => a.id === cliente.anuncioId)
          const camp = s.campanhas.find((c) => c.id === cliente.campanhaId)
          return (
            <div className="bloco">
              <h4>Veio do anúncio</h4>
              <div className="origem-ad">
                <b>🎯 {ad?.nome}</b>
                <small>Campanha: {camp?.nome}</small>
                <small>ID do anúncio: {ad?.metaId}{cliente.rastreio === 'texto do anúncio' ? ' · reconhecido pelo texto' : ''}</small>
              </div>
            </div>
          )
        })()}
        <div className="bloco">
          <h4>Etapa</h4>
          <select value={card.coluna} onChange={(e) => mudarColuna(e.target.value)} className={`sel-col col-${card.coluna}`}>
            {COLUNAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <div className="linha-etqs"><EtiquetasAgenda card={card} />{card.coluna === 'perdida' && <Etiqueta cor="cinza">{card.motivoPerda}</Etiqueta>}</div>
          {agendamento && card.coluna === 'agendados' && (
            <p className="muted">📅 {fmtData(agendamento.inicio)} às {fmtHora(agendamento.inicio)} · sinal {brl(agendamento.valorSinal)}</p>
          )}
          <div className="botoes">
            <button onClick={() => setModal('agendar')} disabled={!['orcamento', 'interesse'].includes(card.coluna)}>📅 Agendar</button>
            <button onClick={() => nota ? ir('notas', nota.id) : avisar('A nota é gerada ao agendar')} disabled={!nota}>🧾 {nota?.status === 'fechada' ? 'Ver nota' : 'Gerar nota'}</button>
          </div>
        </div>

        <div className="bloco">
          <h4>Serviço e orçamento</h4>
          <label className="campo">Serviço de interesse
            <select value={card.servicoId ?? ''} onChange={(e) => acoes.definirServico(card.id, e.target.value)}>
              <option value="" disabled>Selecione…</option>
              {s.servicos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </label>
          {card.coluna === 'lead' && !card.servicoId && <p className="dica">Marcar o serviço move o card para <b>Interesse</b>.</p>}
          {servico && ['interesse', 'orcamento'].includes(card.coluna) && (
            <>
              <label className="campo">Valor do orçamento (R$)
                <input type="number" value={valorOrc} onChange={(e) => setValorOrc(e.target.value)} />
              </label>
              <button className="primario largo" disabled={!veiculo?.marca || !valorOrc} onClick={() => {
                const tmp = { ...card, valorOrcamento: Number(valorOrc) }
                setTexto(textoTemplate(s, 'T3', tmp)); setTpl('T3-orc')
              }}>Montar orçamento (T3)</button>
              {!veiculo?.marca && <p className="dica">Preencha marca, modelo e ano do carro para montar o T3.</p>}
              {tpl === 'T3-orc' && (
                <button className="primario largo" onClick={() => {
                  acoes.registrarOrcamento(card.id, valorOrc, texto)
                  setTexto(''); setTpl(null)
                  avisar('Orçamento enviado · follow-ups T4 (2 h), T5 (24 h) e T6 (72 h) programados')
                }}>✓ Enviar T3 e iniciar follow-ups</button>
              )}
            </>
          )}
        </div>

        <FormCarro card={card} veiculo={veiculo} />

        {followups.length > 0 && (
          <div className="bloco">
            <h4>Follow-ups programados</h4>
            {followups.map((f) => {
              const vencido = new Date(f.agendadoPara) <= new Date()
              return (
                <div key={f.id} className={`fup ${vencido ? 'vencido' : ''}`}>
                  <span><b>{f.templateCodigo}</b> · {vencido ? 'pronto para enviar' : `${fmtData(f.agendadoPara)} ${fmtHora(f.agendadoPara)}`}</span>
                  <span>
                    <button className="pequeno" onClick={() => { acoes.enviarFollowup(f.id); avisar(`${f.templateCodigo} enviado`) }}>Enviar</button>
                    <button className="pequeno link" onClick={() => acoes.cancelarFollowup(f.id)}>cancelar</button>
                  </span>
                </div>
              )
            })}
            <p className="dica">Qualquer resposta do cliente cancela os follow-ups. Envio só entre 8h e 19h.</p>
          </div>
        )}

        <div className="bloco">
          <h4>Templates da etapa · {colunaNome(card.coluna)}</h4>
          {templatesEtapa.length === 0 && <p className="muted">Nenhum template para esta etapa.</p>}
          {templatesEtapa.map((t) => (
            <button key={t.id} className="tpl" onClick={() => usarTemplate(t.codigo)}>
              <b>{t.codigo}</b> {t.nome}
              <small>{t.gatilho}</small>
            </button>
          ))}
        </div>
      </aside>

      {modal === 'motivo' && <ModalMotivo onFechar={() => setModal(null)} onConfirmar={(m) => { acoes.moverCard(card.id, 'perdida', m); setModal(null) }} />}
      {modal === 'agendar' && <ModalAgendar card={card} onFechar={() => setModal(null)} />}
    </>
  )
}

function FormCarro({ card, veiculo }) {
  const { acoes } = useStore()
  const [v, setV] = useState({ marca: veiculo?.marca ?? '', modelo: veiculo?.modelo ?? '', ano: veiculo?.ano ?? '' })
  const mudou = v.marca !== (veiculo?.marca ?? '') || v.modelo !== (veiculo?.modelo ?? '') || String(v.ano) !== String(veiculo?.ano ?? '')
  return (
    <div className="bloco">
      <h4>Carro</h4>
      <div className="grade3">
        <input placeholder="Marca" value={v.marca} onChange={(e) => setV({ ...v, marca: e.target.value })} />
        <input placeholder="Modelo" value={v.modelo} onChange={(e) => setV({ ...v, modelo: e.target.value })} />
        <input placeholder="Ano" value={v.ano} onChange={(e) => setV({ ...v, ano: e.target.value })} />
      </div>
      {veiculo?.placa && <p className="muted">Placa {veiculo.placa} · {Number(veiculo.km).toLocaleString('pt-BR')} km</p>}
      {mudou && <button className="pequeno" onClick={() => acoes.salvarVeiculo(card.id, v)}>Salvar carro</button>}
    </div>
  )
}

function ModalNovoLead({ onFechar }) {
  const { s, acoes, avisar } = useStore()
  const [nome, setNome] = useState('Cliente Teste')
  const [adId, setAdId] = useState(s.anuncios[0]?.id ?? '')
  const [texto, setTexto] = useState(s.anuncios[0]?.textoPronto ?? '')
  const [origem, setOrigem] = useState(ORIGENS[0])
  const escolherAd = (id) => {
    setAdId(id)
    const ad = s.anuncios.find((a) => a.id === id)
    setTexto(ad ? ad.textoPronto : 'Oi, tudo bem? Quanto fica um alinhamento?')
  }
  return (
    <Modal titulo="Simular mensagem de número novo" onFechar={onFechar}>
      <p className="muted">No sistema real isso chega pelo webhook do WhatsApp. Quando o cliente vem de um anúncio de clique para o WhatsApp, a mensagem traz o anúncio junto e o sistema grava campanha e anúncio sozinho.</p>
      <label className="campo">Nome no WhatsApp<input value={nome} onChange={(e) => setNome(e.target.value)} /></label>
      <label className="campo">Veio de qual anúncio?
        <select value={adId} onChange={(e) => escolherAd(e.target.value)}>
          {s.campanhas.map((c) => (
            <optgroup key={c.id} label={c.nome}>
              {s.anuncios.filter((a) => a.campanhaId === c.id).map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </optgroup>
          ))}
          <option value="">Não veio de anúncio</option>
        </select>
      </label>
      <label className="campo">Mensagem<input value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
      {!adId && (
        <label className="campo">Origem
          <select value={origem} onChange={(e) => setOrigem(e.target.value)}>{ORIGENS.map((o) => <option key={o}>{o}</option>)}</select>
        </label>
      )}
      <footer>
        <button onClick={onFechar}>Cancelar</button>
        <button className="primario" onClick={() => {
          acoes.novoLead(nome, texto, origem, adId || null)
          avisar(adId ? 'Novo lead de anúncio · campanha gravada · evento Lead enviado ao Meta' : 'Novo lead em "Lead de entrada" · T1 sugerido')
          onFechar()
        }}>Receber mensagem</button>
      </footer>
    </Modal>
  )
}
