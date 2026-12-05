import { useEffect, useState } from 'react'
import { useStore } from '../store.jsx'
import { fmtData, fmtHora } from '../utils.js'

/** QR Code ilustrativo (no sistema real vem de GET /instance/connect/{instancia} da Evolution API) */
function QrFalso({ semente }) {
  const n = 29
  let x = semente
  const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648 }
  const cel = []
  const marco = (i, j) => {
    for (const [a, b] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
      if (i >= a && i < a + 7 && j >= b && j < b + 7) {
        const di = i - a, dj = j - b
        return di === 0 || di === 6 || dj === 0 || dj === 6 || (di >= 2 && di <= 4 && dj >= 2 && dj <= 4) ? 1 : 0
      }
    }
    return null
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const m = marco(i, j)
    if (m ?? r() > 0.52) cel.push(<rect key={`${i}-${j}`} x={j} y={i} width="1" height="1" />)
  }
  return <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className="qr" aria-label="QR Code de exemplo">{cel}</svg>
}

export default function Conexao() {
  const { s, acoes, avisar } = useStore()
  const [semente, setSemente] = useState(7)
  const [seg, setSeg] = useState(30)
  const st = s.conexao.status

  useEffect(() => {
    if (st !== 'aguardando') return
    const t = setInterval(() => setSeg((v) => {
      if (v <= 1) { setSemente((x) => x + 1); return 30 }
      return v - 1
    }), 1000)
    return () => clearInterval(t)
  }, [st])

  return (
    <div className="pagina">
      <header className="pag-topo">
        <div>
          <h1>Conexão do WhatsApp</h1>
          <p className="muted">O número da Dan Lub é conectado por QR Code, como no WhatsApp Web (Evolution API).</p>
        </div>
      </header>
      <div className="conexao">
        <div className="cartao">
          <div className={`status-con ${st}`}>
            <span className="ponto" />
            {st === 'conectado' && <>Conectado · {s.conexao.numero} desde {fmtData(s.conexao.desde)} {fmtHora(s.conexao.desde)}</>}
            {st === 'aguardando' && <>Aguardando leitura do QR Code…</>}
            {st === 'desconectado' && <>Desconectado</>}
          </div>
          {st === 'conectado' && (
            <button onClick={() => { acoes.conexao({ status: 'desconectado' }); avisar('Simulação: conexão caiu (webhook CONNECTION_UPDATE)') }}>
              Simular queda da conexão
            </button>
          )}
          {st === 'desconectado' && (
            <button className="primario" onClick={() => { acoes.conexao({ status: 'aguardando' }); setSeg(30) }}>Conectar WhatsApp</button>
          )}
          {st === 'aguardando' && (
            <>
              <QrFalso semente={semente} />
              <p className="muted">O QR atualiza em {seg} s.</p>
              <ol className="passos">
                <li>Abra o WhatsApp no celular da oficina</li>
                <li>Toque em <b>Mais opções › Aparelhos conectados</b></li>
                <li>Toque em <b>Conectar um aparelho</b> e aponte para esta tela</li>
              </ol>
              <button className="primario" onClick={() => { acoes.conexao({ status: 'conectado', desde: new Date().toISOString() }); avisar('WhatsApp conectado') }}>
                Simular leitura do QR
              </button>
            </>
          )}
        </div>
        <div className="cartao aviso-risco">
          <h3>⚠️ Risco a combinar com o dono</h3>
          <p>A Evolution API usa a conexão do WhatsApp Web, que <b>não é a API oficial da Meta</b>. Disparo em massa pode bloquear o número.</p>
          <ul>
            <li>Regra no sistema: sem envio em massa.</li>
            <li>Follow-ups com intervalo e só para quem já conversou.</li>
            <li>Envios só entre 8h e 19h.</li>
          </ul>
          <p className="muted">Alternativa oficial: WhatsApp Cloud API (sem risco de bloqueio, sem QR Code, templates aprovados pela Meta e custo por conversa fora da janela de 24 h).</p>
        </div>
      </div>
    </div>
  )
}
