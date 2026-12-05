import { useEffect, useState } from 'react'
import { useStore } from './store.jsx'
import Conversas from './pages/Conversas.jsx'
import Kanban from './pages/Kanban.jsx'
import Agenda from './pages/Agenda.jsx'
import Notas from './pages/Notas.jsx'
import Financeiro from './pages/Financeiro.jsx'
import MetaAds from './pages/MetaAds.jsx'
import Templates from './pages/Templates.jsx'
import Catalogo from './pages/Catalogo.jsx'
import Conexao from './pages/Conexao.jsx'
import Equipe from './pages/Equipe.jsx'
import { CriarSenha, Login } from './pages/Acesso.jsx'

const TODOS = ['dono', 'vendedor', 'mecânico']
const COMERCIAL = ['dono', 'vendedor']
const DONO = ['dono']

const PAGINAS = [
  { id: 'conversas', nome: 'Conversas', icone: '💬', C: Conversas, papeis: COMERCIAL },
  { id: 'kanban', nome: 'Jornada', icone: '🗂️', C: Kanban, papeis: COMERCIAL },
  { id: 'agenda', nome: 'Agenda', icone: '📅', C: Agenda, papeis: TODOS },
  { id: 'notas', nome: 'Notas de serviço', icone: '🧾', C: Notas, papeis: TODOS },
  { id: 'financeiro', nome: 'Financeiro', icone: '📊', C: Financeiro, papeis: DONO },
  { id: 'meta', nome: 'Meta Ads', icone: '🎯', C: MetaAds, papeis: DONO },
  { id: 'templates', nome: 'Templates', icone: '✉️', C: Templates, papeis: COMERCIAL },
  { id: 'catalogo', nome: 'Catálogo', icone: '🛢️', C: Catalogo, papeis: DONO },
  { id: 'conexao', nome: 'Conexão WhatsApp', icone: '📱', C: Conexao, papeis: DONO },
  { id: 'equipe', nome: 'Equipe e acessos', icone: '👥', C: Equipe, papeis: DONO },
]

function lerRota() {
  const [pagina, param] = window.location.hash.replace('#/', '').split('/')
  return { pagina, param: param ? decodeURIComponent(param) : null }
}

export function ir(pagina, param) {
  window.location.hash = `#/${pagina}${param ? '/' + encodeURIComponent(param) : ''}`
}

/** Usa public/logo.png quando existir; senão desenha a marca em texto nas cores da logo */
export function Logo() {
  const [temImagem, setTemImagem] = useState(true)
  if (temImagem) return <img className="logo-img" src={`${import.meta.env.BASE_URL}logo.png`} alt="Dan Lub Centro Automotivo" onError={() => setTemImagem(false)} />
  return (
    <div className="marca-texto" aria-label="Dan Lub Centro Automotivo">
      <span className="dl"><span className="dan">Dan</span><span className="lub">Lub</span></span>
      <small>Centro Automotivo</small>
    </div>
  )
}

function Avisos() {
  const { avisos } = useStore()
  return (
    <div className="avisos" role="status">
      {avisos.map((a) => <div key={a.id} className="aviso">{a.texto}</div>)}
    </div>
  )
}

export default function App() {
  const { s, acoes } = useStore()
  const [rota, setRota] = useState(lerRota)
  useEffect(() => {
    const f = () => setRota(lerRota())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  // link de convite: a pessoa cria a senha (funciona mesmo sem estar logado)
  if (rota.pagina === 'convite') return <><CriarSenha token={rota.param} /><Avisos /></>

  const usuario = s.usuarios.find((u) => u.id === s.usuarioAtualId && u.ativo)
  if (!usuario) return <><Login /><Avisos /></>

  const minhas = PAGINAS.filter((p) => p.papeis.includes(usuario.papel))
  const def = minhas.find((p) => p.id === rota.pagina) ?? minhas[0]
  const Pagina = def.C
  const naoLidas = s.cards.reduce((a, c) => a + (c.naoLidas || 0), 0)
  const sugeridos = s.followups.filter((f) => f.status === 'pendente' && new Date(f.agendadoPara) <= new Date()).length

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="marca">
          <Logo />
          <span className="marca-sub">Sistema Comercial</span>
        </div>
        <nav>
          {minhas.map((p) => (
            <a key={p.id} href={`#/${p.id}`} className={def.id === p.id ? 'ativo' : ''}>
              <span className="ico" aria-hidden>{p.icone}</span>
              {p.nome}
              {p.id === 'conversas' && naoLidas + sugeridos > 0 && <span className="badge">{naoLidas + sugeridos}</span>}
              {p.id === 'conexao' && <span className={`ponto ${s.conexao.status === 'conectado' ? 'ok' : 'erro'}`} />}
            </a>
          ))}
        </nav>
        <div className="usuario">
          <div className="quem">
            <strong>{usuario.nome}</strong>
            <span>{usuario.email}</span>
          </div>
          <button className="sair" onClick={() => { acoes.sair(); window.location.hash = '#/' }}>Sair</button>
          {usuario.papel === 'dono' && (
            <button className="link" onClick={() => confirm('Apagar tudo o que foi feito e voltar aos dados de exemplo?') && acoes.reset()}>
              Restaurar dados de exemplo
            </button>
          )}
        </div>
      </aside>
      <main className="conteudo">
        {s.conexao.status !== 'conectado' && def.id !== 'conexao' && (
          <div className="alerta">
            ⚠️ WhatsApp desconectado. As mensagens não estão chegando.{' '}
            {usuario.papel === 'dono' ? <a href="#/conexao">Reconectar pelo QR Code</a> : 'Avise o administrador.'}
          </div>
        )}
        <Pagina param={def.id === rota.pagina ? rota.param : null} />
      </main>
      <Avisos />
      <div className="selo-prototipo">Protótipo · dados fictícios</div>
    </div>
  )
}
