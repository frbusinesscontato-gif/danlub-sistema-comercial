import { useState } from 'react'
import { useStore } from '../store.jsx'
import { Etiqueta, Modal } from '../components.jsx'
import { fmtData } from '../utils.js'
import { senhaFraca } from './Acesso.jsx'
import { SECOES } from '../data.js'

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
          <thead><tr><th>Nome</th><th>E-mail (login)</th><th>Perfil de acesso</th><th>Situação</th><th /></tr></thead>
          <tbody>
            {s.usuarios.map((u) => {
              const eu = u.id === s.usuarioAtualId
              return (
                <tr key={u.id} className={u.ativo ? '' : 'inativo'}>
                  <td><b>{u.nome}</b>{eu && <small className="muted"> (você)</small>}</td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.perfilId} disabled={eu} title={eu ? 'Você não pode mudar o próprio perfil' : ''}
                      onChange={(e) => acoes.atualizarLista('usuarios', { ...u, perfilId: e.target.value })}>
                      {s.perfis.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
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
      <Permissoes />
      {novo && <ModalNovo onFechar={() => setNovo(false)} onLink={setLink} />}
      {link && <ModalLink link={link} onFechar={() => setLink(null)} />}
      {senhaDe && <ModalSenha u={senhaDe} onFechar={() => setSenhaDe(null)} />}
    </div>
  )
}

/** Matriz perfil × seção: marcar libera a seção no menu de quem tem o perfil */
function Permissoes() {
  const { s, acoes, avisar } = useStore()
  const [novo, setNovo] = useState(null)
  const meuPerfil = s.usuarios.find((u) => u.id === s.usuarioAtualId)?.perfilId

  return (
    <div className="cartao">
      <div className="cartao-topo">
        <div>
          <h3>Permissões por perfil</h3>
          <p className="muted">Marque as seções que cada setor pode abrir. Vale na hora para todas as pessoas daquele perfil.</p>
        </div>
        <button onClick={() => setNovo({ nome: '', copiarDe: 'vendedor' })}>+ Novo perfil</button>
      </div>
      <div className="matriz-rolagem">
        <table className="tabela matriz">
          <thead>
            <tr>
              <th>Perfil</th>
              {SECOES.map((x) => <th key={x.id} className="col-secao"><span aria-hidden>{x.icone}</span>{x.nome}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {s.perfis.map((p) => {
              const qtd = s.usuarios.filter((u) => u.perfilId === p.id).length
              const travado = p.fixo || p.id === meuPerfil
              return (
                <tr key={p.id}>
                  <td className="perfil-nome">
                    {p.fixo ? <b>{p.nome}</b> : (
                      <input defaultValue={p.nome} aria-label="Nome do perfil"
                        onBlur={(e) => e.target.value.trim() !== p.nome && acoes.renomearPerfil(p.id, e.target.value)} />
                    )}
                    <small className="muted">{qtd} {qtd === 1 ? 'pessoa' : 'pessoas'}{p.fixo ? ' · acesso total' : ''}</small>
                  </td>
                  {SECOES.map((x) => (
                    <td key={x.id} className="centro">
                      <input type="checkbox" aria-label={`${p.nome}: ${x.nome}`}
                        checked={p.secoes.includes(x.id)}
                        disabled={p.fixo || (travado && x.id === 'equipe')}
                        onChange={() => acoes.alternarSecao(p.id, x.id)} />
                    </td>
                  ))}
                  <td>
                    {!p.fixo && (
                      <button className="pequeno link" disabled={qtd > 0} title={qtd ? 'Mude as pessoas deste perfil antes de remover' : ''}
                        onClick={() => { if (confirm(`Remover o perfil "${p.nome}"?`)) { acoes.removerPerfil(p.id); avisar('Perfil removido') } }}>
                        remover
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="dica">Gerência e administração sempre vê tudo, para ninguém ficar trancado fora. Quem tem “Equipe” marcado consegue mudar estas permissões.</p>
      {novo && (
        <Modal titulo="Novo perfil de acesso" onFechar={() => setNovo(null)} largura={420}>
          <label className="campo">Nome do perfil<input value={novo.nome} placeholder="Ex.: Recepção" onChange={(e) => setNovo({ ...novo, nome: e.target.value })} autoFocus /></label>
          <label className="campo">Começar com as permissões de
            <select value={novo.copiarDe} onChange={(e) => setNovo({ ...novo, copiarDe: e.target.value })}>
              {s.perfis.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          <footer>
            <button onClick={() => setNovo(null)}>Cancelar</button>
            <button className="primario" disabled={!novo.nome.trim()} onClick={() => { acoes.criarPerfil(novo.nome, novo.copiarDe); avisar(`Perfil ${novo.nome.trim()} criado`); setNovo(null) }}>Criar</button>
          </footer>
        </Modal>
      )}
    </div>
  )
}

function ModalNovo({ onFechar, onLink }) {
  const { s, acoes, avisar } = useStore()
  const [f, setF] = useState({ nome: '', email: '', perfilId: 'vendedor', modo: 'link', senha: '' })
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
      <label className="campo">Perfil de acesso
        <select value={f.perfilId} onChange={(e) => setF({ ...f, perfilId: e.target.value })}>
          {s.perfis.map((p) => (
            <option key={p.id} value={p.id}>{p.nome} — {p.secoes.map((id) => SECOES.find((x) => x.id === id)?.nome).join(', ')}</option>
          ))}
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
