import { useState } from 'react'
import { useStore } from '../store.jsx'
import { brl, pct, uid } from '../utils.js'

const CATEGORIAS = ['Óleo', 'Filtro', 'Fluido', 'Pneu', 'Peça', 'Off-road']
const UNIDADES = ['Litro', 'Unidade', 'Jogo']

export default function Catalogo() {
  const { s, acoes, avisar } = useStore()
  const [aba, setAba] = useState('produtos')
  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Catálogo</h1>
          <p className="muted">Ao escolher um item na nota, custo e preço entram sozinhos. Alterar aqui não muda notas antigas.</p>
        </div>
        <div className="segmentado">
          <button className={aba === 'produtos' ? 'sel' : ''} onClick={() => setAba('produtos')}>Peças e óleos</button>
          <button className={aba === 'servicos' ? 'sel' : ''} onClick={() => setAba('servicos')}>Serviços</button>
          <button className={aba === 'config' ? 'sel' : ''} onClick={() => setAba('config')}>Dados da oficina</button>
        </div>
      </header>
      {aba === 'produtos' && (
        <div className="cartao">
          <table className="tabela editavel">
            <thead><tr><th>Nome</th><th>Categoria</th><th>Unidade</th><th className="num">Custo (R$)</th><th className="num">Venda (R$)</th><th className="num">Margem</th><th /></tr></thead>
            <tbody>
              {s.produtos.map((p) => (
                <tr key={p.id}>
                  <td><input value={p.nome} onChange={(e) => acoes.atualizarLista('produtos', { ...p, nome: e.target.value })} /></td>
                  <td><select value={p.categoria} onChange={(e) => acoes.atualizarLista('produtos', { ...p, categoria: e.target.value })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></td>
                  <td><select value={p.unidade} onChange={(e) => acoes.atualizarLista('produtos', { ...p, unidade: e.target.value })}>{UNIDADES.map((c) => <option key={c}>{c}</option>)}</select></td>
                  <td className="num"><input type="number" value={p.custo} onChange={(e) => acoes.atualizarLista('produtos', { ...p, custo: Number(e.target.value) })} /></td>
                  <td className="num"><input type="number" value={p.preco} onChange={(e) => acoes.atualizarLista('produtos', { ...p, preco: Number(e.target.value) })} /></td>
                  <td className="num">{p.preco ? pct((p.preco - p.custo) / p.preco) : '—'}</td>
                  <td><button className="link" onClick={() => acoes.removerDaLista('produtos', p.id)}>remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={() => acoes.atualizarLista('produtos', { id: uid('p'), nome: 'Novo produto', categoria: 'Peça', unidade: 'Unidade', custo: 0, preco: 0 })}>+ Adicionar produto</button>
        </div>
      )}
      {aba === 'servicos' && (
        <div className="cartao">
          <table className="tabela editavel">
            <thead><tr><th>Serviço</th><th className="num">Mão de obra (R$)</th><th className="num">Duração (min)</th><th>Cor</th><th>Kit sugerido</th><th className="num">Total com kit</th></tr></thead>
            <tbody>
              {s.servicos.map((sv) => {
                const kitTotal = sv.kit.reduce((a, k) => a + k.qtd * (s.produtos.find((p) => p.id === k.produtoId)?.preco ?? 0), 0)
                return (
                  <tr key={sv.id}>
                    <td><input value={sv.nome} onChange={(e) => acoes.atualizarLista('servicos', { ...sv, nome: e.target.value })} /></td>
                    <td className="num"><input type="number" value={sv.preco} onChange={(e) => acoes.atualizarLista('servicos', { ...sv, preco: Number(e.target.value) })} /></td>
                    <td className="num"><input type="number" step="30" value={sv.duracao} onChange={(e) => acoes.atualizarLista('servicos', { ...sv, duracao: Number(e.target.value) })} /></td>
                    <td><input type="color" value={sv.cor} onChange={(e) => acoes.atualizarLista('servicos', { ...sv, cor: e.target.value })} /></td>
                    <td className="kit">
                      {sv.kit.map((k) => {
                        const p = s.produtos.find((x) => x.id === k.produtoId)
                        return (
                          <span key={k.produtoId} className="chip">
                            <input type="number" min="0" step="0.5" value={k.qtd} onChange={(e) => acoes.atualizarLista('servicos', { ...sv, kit: sv.kit.map((x) => x.produtoId === k.produtoId ? { ...x, qtd: Number(e.target.value) } : x) })} />
                            {p?.nome}
                            <button className="link" onClick={() => acoes.atualizarLista('servicos', { ...sv, kit: sv.kit.filter((x) => x.produtoId !== k.produtoId) })}>×</button>
                          </span>
                        )
                      })}
                      <select value="" onChange={(e) => acoes.atualizarLista('servicos', { ...sv, kit: [...sv.kit, { produtoId: e.target.value, qtd: 1 }] })}>
                        <option value="">+ item</option>
                        {s.produtos.filter((p) => !sv.kit.some((k) => k.produtoId === p.id)).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                      </select>
                    </td>
                    <td className="num">{brl(sv.preco + kitTotal)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <button onClick={() => acoes.atualizarLista('servicos', { id: uid('s'), nome: 'Novo serviço', preco: 0, duracao: 60, cor: '#64748b', kit: [] })}>+ Adicionar serviço</button>
        </div>
      )}
      {aba === 'config' && (
        <div className="cartao grade-form largo">
          {[['chavePix', 'Chave Pix'], ['favorecido', 'Favorecido'], ['endereco', 'Endereço da oficina'], ['valorSinalPadrao', 'Valor padrão do sinal (R$)']].map(([k, r]) => (
            <label key={k} className="campo">{r}
              <input value={s.config[k]} onChange={(e) => acoes.config({ [k]: k === 'valorSinalPadrao' ? Number(e.target.value) : e.target.value })} onBlur={() => avisar('Salvo')} />
            </label>
          ))}
          <p className="dica">Esses dados preenchem as variáveis {'{chave_pix}'}, {'{favorecido}'}, {'{endereco}'} e {'{valor_sinal}'} dos templates.</p>
        </div>
      )}
    </div>
  )
}
