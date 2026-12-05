# Dan Lub · Sistema Comercial (protótipo navegável)

Rascunho funcional do sistema descrito na **Especificação Técnica — Sistema Comercial Dan Lub**.
Roda só no navegador, com **dados fictícios**, para validar telas e regras com o dono antes do desenvolvimento real.

## Como rodar

```powershell
npm install
npm run dev
```

Abra http://localhost:5173

## O que dá para testar

| Módulo | No protótipo |
|---|---|
| WhatsApp | Caixa de entrada com conversas, envio de mensagens, simulação de mensagem do cliente e de lead novo (com origem do anúncio detectada pelo texto). Tela de conexão com QR Code ilustrativo e simulação de queda. |
| Jornada (Kanban) | 6 colunas, arrastar e soltar, motivo obrigatório na venda perdida, filtros por vendedor, serviço, origem e período, alerta de lead sem resposta há mais de 5 min. |
| Agenda | Visões dia, semana e mês, só horários livres ao agendar (2 elevadores), reagendar arrastando (avisa o cliente), etiquetas Hoje/Amanhã/data/Reagendado/Faltou. |
| Notas de serviço | Rascunho criado ao agendar, kit sugerido do serviço, custo e lucro automáticos, custo gravado na linha da nota, impressão/PDF. Fechar a nota conclui o card e lança no financeiro. |
| Financeiro | Dia/semana/mês, indicadores, gráfico de faturamento por dia, serviços por tipo, origem do lead, DRE, funil comercial, custo por agendamento, despesas e exportação CSV. Visível só para o dono. |
| Templates | T1–T12 editáveis com variáveis e prévia preenchida; painel da conversa mostra só os da etapa. Follow-ups T4/T5/T6 programados ao enviar o T3, cancelados quando o cliente responde, segurados fora de 8h–19h. |

> Os textos T1–T12 são os oficiais do documento "Templates Comerciais Dan Lub — WhatsApp". Os campos entre colchetes do documento viraram variáveis entre chaves (`[nome]` → `{nome}`), preenchidas sozinhas com os dados do card. Valores em dinheiro já saem com "R$".

Os dados ficam no `localStorage` do navegador. **Restaurar dados de exemplo** (menu lateral) volta ao estado inicial.

## O que NÃO está no protótipo (fase de desenvolvimento real)

- Conexão real com WhatsApp (Evolution API ou WhatsApp Cloud API), webhooks e mídia
- Banco PostgreSQL/Supabase, login com senha e permissões
- Fila de follow-ups no servidor (BullMQ/Redis ou cron)
- Integração com Google Agenda (OAuth)
- PDF enviado pelo WhatsApp e exportação em Excel nativo

## Estrutura

```
src/
  data.js        dados de exemplo (gerados em relação à data de hoje)
  store.jsx      estado, regras de negócio e automações (o "backend" do protótipo)
  utils.js       datas, moeda, etiquetas, preenchimento de templates
  components.jsx modal, etiquetas, card do kanban, agendar, motivo de perda
  pages/         uma tela por módulo
```
