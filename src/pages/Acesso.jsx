import { useState } from 'react'
import { useStore } from '../store.jsx'
import { SENHA_DEMO } from '../data.js'
import { Logo } from '../App.jsx'

export function senhaFraca(senha) {
  if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.'
  if (!/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) return 'Use letras e números.'
  return null
}

function Moldura({ children }) {
  return (
    <div className="acesso">
      <div className="acesso-caixa">
        <div className="acesso-logo"><Logo /></div>
        {children}
      </div>
      <div className="selo-prototipo">Protótipo · dados fictícios</div>
    </div>
  )
}

export function Login() {
  const { s, acoes } = useStore()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(null)
  const [esqueci, setEsqueci] = useState(false)

  const enviar = (e) => {
    e.preventDefault()
    setErro(acoes.entrar(email, senha))
  }
  const demo = s.usuarios.find((u) => u.perfilId === 'gerencia')

  return (
    <Moldura>
      <form onSubmit={enviar} className="acesso-form">
        <h2>Entrar</h2>
        <label className="campo">E-mail
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="campo">Senha
          <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        {erro && <div className="erro">{erro}</div>}
        <button className="primario largo" type="submit">Entrar</button>
        <button type="button" className="link" onClick={() => setEsqueci(!esqueci)}>Esqueci minha senha</button>
        {esqueci && <p className="dica">Peça ao administrador da Dan Lub um novo link de acesso. Pelo link você cria uma senha nova.</p>}
      </form>
      <div className="acesso-demo">
        <span>Protótipo:</span>
        <button type="button" className="link" onClick={() => { setEmail(demo.email); setSenha(SENHA_DEMO) }}>preencher acesso de demonstração do dono</button>
      </div>
    </Moldura>
  )
}

/** Página aberta pelo link de convite: a pessoa cria a própria senha */
export function CriarSenha({ token }) {
  const { s, acoes } = useStore()
  const u = s.usuarios.find((x) => x.convite?.token === token)
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [erro, setErro] = useState(null)

  if (!u || new Date(u.convite.expira) < new Date()) {
    return (
      <Moldura>
        <div className="acesso-form">
          <h2>Link inválido</h2>
          <p className="muted">Este link já foi usado ou venceu. Peça um novo ao administrador da Dan Lub.</p>
          <a href="#/" className="botao-link">Ir para o login</a>
        </div>
      </Moldura>
    )
  }
  const enviar = (e) => {
    e.preventDefault()
    const fraca = senhaFraca(senha)
    if (fraca) return setErro(fraca)
    if (senha !== conf) return setErro('As duas senhas não são iguais.')
    const r = acoes.criarSenhaPorConvite(token, senha)
    if (r) return setErro(r)
    window.location.hash = '#/conversas'
  }
  return (
    <Moldura>
      <form onSubmit={enviar} className="acesso-form">
        <h2>Olá, {u.nome.split(' ')[0]}!</h2>
        <p className="muted">Crie sua senha para acessar o sistema da Dan Lub.</p>
        <label className="campo">E-mail<input value={u.email} disabled /></label>
        <label className="campo">Nova senha
          <input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus />
        </label>
        <label className="campo">Repita a senha
          <input type="password" autoComplete="new-password" value={conf} onChange={(e) => setConf(e.target.value)} required />
        </label>
        <p className="dica">Mínimo de 8 caracteres, com letras e números.</p>
        {erro && <div className="erro">{erro}</div>}
        <button className="primario largo" type="submit">Criar senha e entrar</button>
      </form>
    </Moldura>
  )
}
