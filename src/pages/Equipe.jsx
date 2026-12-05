import { useState } from 'react'
import { useStore } from '../store.jsx'
import { Etiqueta, Modal } from '../components.jsx'
import { fmtData } from '../utils.js'
import { senhaFraca } from './Acesso.jsx'

const PAPEIS = [
  ['vendedor', 'Vendedor', 'Conversas, jornada, agenda, notas e templates'],
  ['mecânico', 'Mecânico', 'Agenda e notas de serviço'],
  ['dono', 'Administrador', 'Tudo, inclusive financeiro, Meta Ads e equipe'],
]
const linkConvite = (token) => `${window.location.origin}${window.location.pathname}#/convite/${token}`

export default function Equipe() {
  const { s, acoes, avisar } = useStore()
  const [novo, setNovo] = useState(false)
  const [link, setLink] = useState(null)
  const [senhaDe, setSenhaDe] = useState(null)

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Equipe e acessos</h1>
          <p className="muted">Cada pessoa entra com o próprio e-mail e senha. Você define a senha ou manda um link para a pessoa criar a dela.</p>
        </div>
        <button className="primario" onClick={() => setNovo(true)}>+ Adicionar pessoa</button>
      </header>
      <div className="cartao">
        <table className="tabela">
          <thead><tr><th>Nome</th><th>E-mail (login)</th><th>Função</th><th>Acesso</th><th /></tr></thead>
          <tbody>
            {s.usuarios.map((u) => {
              const eu = u.id === s.usuarioAtualId
              return (
                <tr key={u.id} className={u.ativo ? '' : 'inativo'}>
                  <td><b>{u.nome}</b>{eu && <small className="muted"> (você)</small>}</td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.papel} disabled={eu} onChange={(e) => acoes.atualizarLista('usuarios', { ...u, papel: e.target.value })}>
                      {PAPEIS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                    </select>
                  </td>
                  <td>
                    {!u.ativo ? <Etiqueta cor="cinza">Desativado</Etiqueta>
                      : u.senhaHash ? <Etiqueta cor="verde">Ativo</Etiqueta>
                      : <Etiqueta cor="amarelo">Convite enviado · vence {fmtData(u.convite?.expira)}</Etiqueta>}
                  </td>
                  <td className="acoes-linha">
                    <button className="pequeno" onClick={() => setLink({ nome: u.nome, url: linkConvite(acoes.gerarConvite(u.id)) })}>
                      {u.senhaHash ? 'Link para trocar senha' : 'Novo link'}
                    </button>
                    <button className="pequeno" onClick={() => setSenhaDe(u)}>Definir senha</button>
                    {!eu && (
                      <button className="pequeno link" onClick={() => { acoes.atualizarLista('usuarios', { ...u, ativo: !u.ativo }); avisar(u.ativo ? `${u.nome} não consegue mais entrar` : `${u.nome} reativado`) }}>
                        {u.ativo ? 'desativar' : 'reativar'}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="cartao">
        <h3>O que cada função vê</h3>
        <table className="tabela"><tbody>{PAPEIS.map(([v, r, d]) => <tr key={v}><td><b>{r}</b></td><td>{d}</td></tr>)}</tbody></table>
      </div>
      {novo && <ModalNovo onFechar={() => setNovo(false)} onLink={setLink} />}
      {link && <ModalLink link={link} onFechar={() => setLink(null)} />}
      {senhaDe && <ModalSenha u={senhaDe} onFechar={() => setSenhaDe(null)} />}
    </div>
  )
}

function ModalNovo({ onFechar, onLink }) {
  const { acoes, avisar } = useStore()
  const [f, setF] = useState({ nome: '', email: '', papel: 'vendedor', modo: 'link', senha: '' })
  const [erro, setErro] = useState(null)
  const salvar = () => {
    if (!f.nome.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) return setErro('Preencha nome e um e-mail válido.')
    if (f.modo === 'senha') { const fr = senhaFraca(f.senha); if (fr) return setErro(fr) }
    const r = acoes.criarUsuario({ ...f, senha: f.modo === 'senha' ? f.senha : null })
    if (r.erro) return setErro(r.erro)
    onFechar()
    if (r.token) onLink({ nome: f.nome, url: linkConvite(r.token) })
    else avisar(`${f.nome} já pode entrar com ${f.email}`)
  }
  return (
    <Modal titulo="Adicionar pessoa" onFechar={onFechar}>
      <div className="grade-form">
        <label className="campo">Nome<input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} autoFocus /></label>
        <label className="campo">E-mail (será o login)<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      </div>
      <label className="campo">Função
        <select value={f.papel} onChange={(e) => setF({ ...f, papel: e.target.value })}>
          {PAPEIS.map(([v, r, d]) => <option key={v} value={v}>{r} — {d}</option>)}
        </select>
      </label>
      <div className="opcoes">
        <label className="opcao"><input type="radio" checked={f.modo === 'link'} onChange={() => setF({ ...f, modo: 'link' })} />
          <span><b>A pessoa cria a própria senha</b><br /><small className="muted">Gera um link (vale 7 dias) para você mandar a ela.</small></span></label>
        <label className="opcao"><input type="radio" checked={f.modo === 'senha'} onChange={() => setF({ ...f, modo: 'senha' })} />
          <span><b>Eu defino a senha agora</b><br /><small className="muted">Você passa o e-mail e a senha para a pessoa.</small></span></label>
      </div>
      {f.modo === 'senha' && (
        <label className="campo">Senha<input type="password" autoComplete="new-password" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} /></label>
      )}
      {erro && <div className="erro">{erro}</div>}
      <footer>
        <button onClick={onFechar}>Cancelar</button>
        <button className="primario" onClick={salvar}>Adicionar</button>
      </footer>
    </Modal>
  )
}

function ModalLink({ link, onFechar }) {
  const { avisar } = useStore()
  return (
    <Modal titulo={`Link de acesso · ${link.nome}`} onFechar={onFechar}>
      <p className="muted">Mande este link para {link.nome.split(' ')[0]}. Ao abrir, a pessoa cria a própria senha e já entra. Vale por 7 dias e só pode ser usado uma vez.</p>
      <div className="link-convite">
        <input readOnly value={link.url} onFocus={(e) => e.target.select()} />
        <button className="primario" onClick={() => { navigator.clipboard?.writeText(link.url); avisar('Link copiado') }}>Copiar</button>
      </div>
      <p className="dica">No protótipo o link só funciona neste navegador. No sistema publicado ele funciona em qualquer celular ou computador.</p>
      <footer><button onClick={onFechar}>Fechar</button></footer>
    </Modal>
  )
}

function ModalSenha({ u, onFechar }) {
  const { acoes, avisar } = useStore()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(null)
  return (
    <Modal titulo={`Definir senha · ${u.nome}`} onFechar={onFechar} largura={420}>
      <label className="campo">Nova senha<input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus /></label>
      <p className="dica">Mínimo de 8 caracteres, com letras e números.</p>
      {erro && <div className="erro">{erro}</div>}
      <footer>
        <button onClick={onFechar}>Cancelar</button>
        <button className="primario" onClick={() => {
          const fr = senhaFraca(senha); if (fr) return setErro(fr)
          acoes.definirSenha(u.id, senha); avisar(`Senha de ${u.nome} atualizada`); onFechar()
        }}>Salvar senha</button>
      </footer>
    </Modal>
  )
}
