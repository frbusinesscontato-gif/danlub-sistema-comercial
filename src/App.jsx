import { useEffect, useState } from 'react'
import { useStore } from './store.jsx'
import Conversas from './pages/Conversas.jsx'
import Kanban from './pages/Kanban.jsx'
import Agenda from './pages/Agenda.jsx'
import Notas from './pages/Notas.jsx'
import Financeiro from './pages/Financeiro.jsx'
import Templates from './pages/Templates.jsx'
import Catalogo from './pages/Catalogo.jsx'
import Conexao from './pages/Conexao.jsx'

const PAGINAS = [
  { id: 'conversas', nome: 'Conversas', icone: '💬', C: Conversas },
  { id: 'kanban', nome: 'Jornada', icone: '🗂️', C: Kanban },
  { id: 'agenda', nome: 'Agenda', icone: '📅', C: Agenda },
  { id: 'notas', nome: 'Notas de serviço', icone: '🧾', C: Notas },
  { id: 'financeiro', nome: 'Financeiro', icone: '📊', C: Financeiro, dono: true },
  { id: 'templates', nome: 'Templates', icone: '✉️', C: Templates },
  { id: 'catalogo', nome: 'Catálogo', icone: '🛢️', C: Catalogo },
  { id: 'conexao', nome: 'Conexão WhatsApp', icone: '📱', C: Conexao },
]

function lerRota() {
  const [pagina, param] = window.location.hash.replace('#/', '').split('/')
  return { pagina: PAGINAS.some((p) => p.id === pagina) ? pagina : 'conversas', param: param ? decodeURIComponent(param) : null }
}

export function ir(pagina, param) {
  window.location.hash = `#/${pagina}${param ? '/' + encodeURIComponent(param) : ''}`
}

/** Usa public/logo.png quando existir; senão desenha a marca em texto nas cores da logo */
function Logo() {
  const [temImagem, setTemImagem] = useState(true)
  if (temImagem) return <img src="/logo.png" alt="Dan Lub Centro Automotivo" onError={() => setTemImagem(false)} />
  return (
    <div className="marca-texto" aria-label="Dan Lub Centro Automotivo">
      <span className="dl"><span className="dan">Dan</span><span className="lub">Lub</span></span>
      <small>Centro Automotivo</small>
    </div>
  )
}

export default function App() {
  const { s, acoes, avisos } = useStore()
  const [rota, setRota] = useState(lerRota)
  useEffect(() => {
    const f = () => setRota(lerRota())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  const usuario = s.usuarios.find((u) => u.id === s.usuarioAtualId)
  const naoLidas = s.cards.reduce((a, c) => a + (c.naoLidas || 0), 0)
  const sugeridos = s.followups.filter((f) => f.status === 'pendente' && new Date(f.agendadoPara) <= new Date()).length
  const def = PAGINAS.find((p) => p.id === rota.pagina)
  const Pagina = def.dono && usuario.papel !== 'dono'
    ? () => <div className="pagina"><h1>Acesso restrito</h1><p className="muted">O financeiro é visível só para o dono. Troque para "Gabriel (dono)" no canto inferior esquerdo.</p></div>
    : def.C

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="marca">
          <Logo />
          <span className="marca-sub">Sistema Comercial</span>
        </div>
        <nav>
          {PAGINAS.filter((p) => !p.dono || usuario.papel === 'dono').map((p) => (
            <a key={p.id} href={`#/${p.id}`} className={rota.pagina === p.id ? 'ativo' : ''}>
              <span className="ico" aria-hidden>{p.icone}</span>
              {p.nome}
              {p.id === 'conversas' && naoLidas + sugeridos > 0 && <span className="badge">{naoLidas + sugeridos}</span>}
              {p.id === 'conexao' && <span className={`ponto ${s.conexao.status === 'conectado' ? 'ok' : 'erro'}`} />}
            </a>
          ))}
        </nav>
        <div className="usuario">
          <label>
            Entrar como
            <select value={s.usuarioAtualId} onChange={(e) => acoes.trocarUsuario(e.target.value)}>
              {s.usuarios.filter((u) => u.papel !== 'mecânico').map((u) => (
                <option key={u.id} value={u.id}>{u.nome} ({u.papel})</option>
              ))}
            </select>
          </label>
          <button className="link" onClick={() => confirm('Apagar tudo o que foi feito e voltar aos dados de exemplo?') && acoes.reset()}>
            Restaurar dados de exemplo
          </button>
        </div>
      </aside>
      <main className="conteudo">
        {s.conexao.status !== 'conectado' && rota.pagina !== 'conexao' && (
          <div className="alerta">
            ⚠️ WhatsApp desconectado. As mensagens não estão chegando. <a href="#/conexao">Reconectar pelo QR Code</a>
          </div>
        )}
        <Pagina param={rota.param} />
      </main>
      <div className="avisos" role="status">
        {avisos.map((a) => <div key={a.id} className="aviso">{a.texto}</div>)}
      </div>
      <div className="selo-prototipo">Protótipo · dados fictícios</div>
    </div>
  )
}
