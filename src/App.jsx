import { useEffect, useState } from 'react'
import { podeAdministrar, secoesDe, useStore } from './store.jsx'
import { SECOES } from './data.js'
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

const TELAS = { conversas: Conversas, kanban: Kanban, agenda: Agenda, notas: Notas, financeiro: Financeiro,
  meta: MetaAds, templates: Templates, catalogo: Catalogo, conexao: Conexao, equipe: Equipe }
const PAGINAS = SECOES.map((x) => ({ ...x, C: TELAS[x.id] }))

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
  // PC: menu recolhido só com ícones (fica salvo). Celular: menu em gaveta, fechado por padrão.
  const [recolhido, setRecolhido] = useState(() => localStorage.getItem('danlub-menu-recolhido') === '1')
  const [gaveta, setGaveta] = useState(false)
  const alternarRecolhido = () => setRecolhido((r) => { localStorage.setItem('danlub-menu-recolhido', r ? '0' : '1'); return !r })
  useEffect(() => {
    const f = () => { setRota(lerRota()); setGaveta(false) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  // link de convite: a pessoa cria a senha (funciona mesmo sem estar logado)
  if (rota.pagina === 'convite') return <><CriarSenha token={rota.param} /><Avisos /></>

  const usuario = s.usuarios.find((u) => u.id === s.usuarioAtualId && u.ativo)
  if (!usuario) return <><Login /><Avisos /></>

  const liberadas = secoesDe(s, usuario)
  const admin = podeAdministrar(s, usuario)
  const minhas = PAGINAS.filter((p) => liberadas.includes(p.id))
  if (!minhas.length) {
    return (
      <div className="acesso"><div className="acesso-caixa"><div className="acesso-form">
        <h2>Sem acesso liberado</h2>
        <p className="muted">Seu perfil ainda não tem nenhuma seção liberada. Fale com a gerência.</p>
        <button className="primario largo" onClick={() => acoes.sair()}>Sair</button>
      </div></div><Avisos /></div>
    )
  }
  const def = minhas.find((p) => p.id === rota.pagina) ?? minhas[0]
  const Pagina = def.C
  const naoLidas = s.cards.reduce((a, c) => a + (c.naoLidas || 0), 0)
  const sugeridos = s.followups.filter((f) => f.status === 'pendente' && new Date(f.agendadoPara) <= new Date()).length

  return (
    <div className={`app ${recolhido ? 'recolhido' : ''} ${gaveta ? 'gaveta-aberta' : ''}`}>
      <header className="topo-celular">
        <button className="btn-menu" onClick={() => setGaveta(true)} aria-label="Abrir menu">☰</button>
        <strong>{def.nome}</strong>
        {naoLidas + sugeridos > 0 && def.id !== 'conversas' && liberadas.includes('conversas') && (
          <a href="#/conversas" className="badge" aria-label="Conversas com novidade">{naoLidas + sugeridos}</a>
        )}
      </header>
      <div className="veu" onClick={() => setGaveta(false)} aria-hidden />
      <aside className="sidebar">
        <button className="btn-recolher" onClick={alternarRecolhido} aria-label={recolhido ? 'Abrir menu' : 'Recolher menu'} title={recolhido ? 'Abrir menu' : 'Recolher menu'}>
          {recolhido ? '»' : '«'}
        </button>
        <button className="btn-fechar-gaveta" onClick={() => setGaveta(false)} aria-label="Fechar menu">✕</button>
        <div className="marca">
          <Logo />
          <span className="marca-sub">Sistema Comercial</span>
        </div>
        <nav>
          {minhas.map((p) => (
            <a key={p.id} href={`#/${p.id}`} className={def.id === p.id ? 'ativo' : ''} title={p.nome} onClick={() => setGaveta(false)}>
              <span className="ico" aria-hidden>{p.icone}</span>
              <span className="rotulo">{p.nome}</span>
              {p.id === 'conversas' && naoLidas + sugeridos > 0 && <span className="badge">{naoLidas + sugeridos}</span>}
              {p.id === 'conexao' && <span className={`ponto ${s.conexao.status === 'conectado' ? 'ok' : 'erro'}`} />}
            </a>
          ))}
        </nav>
        <div className="usuario">
          <div className="quem">
            <strong>{usuario.nome}</strong>
            <span>{usuario.email}</span>
            <span className="perfil-tag">{s.perfis.find((p) => p.id === usuario.perfilId)?.nome}</span>
          </div>
          <button className="sair" onClick={() => { acoes.sair(); window.location.hash = '#/' }}>Sair</button>
          {admin && (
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
            {liberadas.includes('conexao') ? <a href="#/conexao">Reconectar pelo QR Code</a> : 'Avise a gerência.'}
          </div>
        )}
        <Pagina param={def.id === rota.pagina ? rota.param : null} />
      </main>
      <Avisos />
      <div className="selo-prototipo">Protótipo · dados fictícios</div>
    </div>
  )
}
