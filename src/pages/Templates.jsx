import { useState } from 'react'
import { useStore, variaveis } from '../store.jsx'
import { colunaNome, preencher } from '../utils.js'

const VARS = ['nome', 'vendedor', 'marca', 'modelo', 'ano', 'servico', 'itens_inclusos', 'valor', 'tempo_servico', 'dia', 'data', 'hora',
  'horarios', 'valor_sinal', 'saldo', 'chave_pix', 'favorecido', 'endereco']

export default function Templates() {
  const { s, acoes, avisar } = useStore()
  const [selId, setSelId] = useState(s.templates[0].id)
  const t0 = s.templates.find((t) => t.id === selId)
  const [t, setT] = useState(t0)
  const exemplo = s.cards.find((c) => c.coluna === 'agendados') ?? s.cards[0]
  const alterado = JSON.stringify(t) !== JSON.stringify(t0)

  const escolher = (id) => { setSelId(id); setT(s.templates.find((x) => x.id === id)) }
  const inserir = (v) => setT({ ...t, texto: `${t.texto}{${v}}` })

  const envios = s.mensagens.filter((m) => m.templateCodigo === t.codigo).length

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Templates de mensagens</h1>
          <p className="muted">O dono altera os textos sem programador. As variáveis entre chaves são trocadas pelos dados do card.</p>
        </div>
        <div className="filtros">
          <label className="campo inline">Modo de envio dos follow-ups
            <select value={s.config.modoEnvio} onChange={(e) => { acoes.config({ modoEnvio: e.target.value }); avisar('Modo de envio atualizado') }}>
              <option value="sugerido">Sugerido (vendedor envia com um clique)</option>
              <option value="automatico">Automático</option>
            </select>
          </label>
        </div>
      </header>
      <div className="templates">
        <nav className="lista-tpl">
          {s.templates.map((x) => (
            <button key={x.id} className={`${x.id === selId ? 'sel' : ''} ${x.ativo ? '' : 'inativo'}`} onClick={() => escolher(x.id)}>
              <b>{x.codigo}</b> {x.nome}
              <small>{colunaNome(x.coluna)}</small>
            </button>
          ))}
        </nav>
        <div className="cartao editor-tpl">
          <div className="grade-form">
            <label className="campo">Nome<input value={t.nome} onChange={(e) => setT({ ...t, nome: e.target.value })} /></label>
            <label className="campo">Gatilho<input value={t.gatilho} onChange={(e) => setT({ ...t, gatilho: e.target.value })} /></label>
            <label className="campo">Envio
              <select value={t.modo} onChange={(e) => setT({ ...t, modo: e.target.value })}>
                <option value="sugerido">Sugerido</option>
                <option value="automatico">Automático</option>
              </select>
            </label>
            <label className="campo check"><input type="checkbox" checked={t.ativo} onChange={(e) => setT({ ...t, ativo: e.target.checked })} /> Ativo</label>
          </div>
          <label className="campo">Texto
            <textarea rows={9} value={t.texto} onChange={(e) => setT({ ...t, texto: e.target.value })} />
          </label>
          <div className="vars">
            {VARS.map((v) => <button key={v} className="pequeno" onClick={() => inserir(v)}>{`{${v}}`}</button>)}
          </div>
          <div className="botoes">
            <button disabled={!alterado} onClick={() => setT(t0)}>Desfazer</button>
            <button className="primario" disabled={!alterado} onClick={() => { acoes.atualizarLista('templates', t); avisar(`${t.codigo} salvo`) }}>Salvar template</button>
            <span className="muted">Enviado {envios} vezes</span>
          </div>
        </div>
        <div className="cartao previa">
          <h4>Prévia com um card real</h4>
          <div className="bolha out"><div className="bolha-texto">{preencher(t.texto, variaveis(s, exemplo))}</div></div>
        </div>
      </div>
    </div>
  )
}
