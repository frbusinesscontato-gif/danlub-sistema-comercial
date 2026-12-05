# Dan Lub · Sistema Comercial (protótipo navegável)

Rascunho funcional do sistema descrito na **Especificação Técnica — Sistema Comercial Dan Lub**.
Roda só no navegador, com **dados fictícios**, para validar telas e regras com o dono antes do desenvolvimento real.

**Online:** https://frbusinesscontato-gif.github.io/danlub-sistema-comercial/

> É uma demonstração: os dados ficam no navegador de cada pessoa (cada uma vê os próprios dados de exemplo, nada é compartilhado entre o time).

## Publicar uma nova versão

```powershell
npm run publicar
```

Gera o site e envia para o ramo `gh-pages`; o GitHub Pages atualiza em 1 ou 2 minutos.

## Como rodar

```powershell
npm install
npm run dev
```

Abra http://localhost:5173

## Acesso de demonstração

Todas as contas de exemplo usam a senha `danlub123` (definida em `src/data.js`, `SENHA_DEMO`):

| Conta | Função |
|---|---|
| gabriel@danlub.com.br | Gerência e administração (vê tudo) |
| ana@danlub.com.br, lucas@danlub.com.br | Vendedor (conversas, jornada e notas) |
| financeiro@danlub.com.br | Financeiro (notas e financeiro) |
| ze@danlub.com.br, paulo@danlub.com.br | Mecânico (agenda e notas) |

Na tela de login há o botão "preencher acesso de demonstração do dono".

## O que dá para testar

| Módulo | No protótipo |
|---|---|
| WhatsApp | Caixa de entrada com conversas, envio de mensagens, simulação de mensagem do cliente e de lead novo (com origem do anúncio detectada pelo texto). Tela de conexão com QR Code ilustrativo e simulação de queda. |
| Jornada (Kanban) | 6 colunas, arrastar e soltar, motivo obrigatório na venda perdida, filtros por vendedor, serviço, origem e período, alerta de lead sem resposta há mais de 5 min. |
| Agenda | Visões dia, semana e mês, só horários livres ao agendar (2 elevadores), reagendar arrastando (avisa o cliente), etiquetas Hoje/Amanhã/data/Reagendado/Faltou. |
| Notas de serviço | Rascunho criado ao agendar, kit sugerido do serviço, custo e lucro automáticos, custo gravado na linha da nota, impressão/PDF. Fechar a nota conclui o card e lança no financeiro. |
| Financeiro | Dia/semana/mês, indicadores, gráfico de faturamento por dia, serviços por tipo, origem do lead, DRE, perdas, custo por agendamento, despesas e exportação CSV. Visível para quem tem a seção liberada no perfil. |
| Permissões por perfil | Em **Equipe e acessos**, uma tabela de perfis × seções: marque o que cada setor pode abrir. Dá para criar, renomear e remover perfis. Gerência e administração sempre vê tudo. |
| Meta Ads | Cada lead de anúncio guarda campanha, anúncio e `ctwa_clid` (referral do clique para o WhatsApp, ou reconhecido pelo texto pronto do anúncio). Tela cruza campanha/anúncio com leads, orçamentos, agendados, vendas ganhas, valor ganho, custo por lead, custo por venda e ROAS. Eventos Lead, Agendamento e Compra (com valor) registrados para a API de Conversões do Meta. |
| Login e equipe | Login por e-mail e senha. O administrador cadastra pessoas e define a senha ou gera um link (7 dias, uso único) para a pessoa criar a própria. Funções: administrador, vendedor, mecânico. |
| Templates | T1–T12 editáveis com variáveis e prévia preenchida; painel da conversa mostra só os da etapa. Follow-ups T4/T5/T6 programados ao enviar o T3, cancelados quando o cliente responde, segurados fora de 8h–19h. |

> Os textos T1–T12 são os oficiais do documento "Templates Comerciais Dan Lub — WhatsApp". Os campos entre colchetes do documento viraram variáveis entre chaves (`[nome]` → `{nome}`), preenchidas sozinhas com os dados do card. Valores em dinheiro já saem com "R$".

Os dados ficam no `localStorage` do navegador. **Restaurar dados de exemplo** (menu lateral) volta ao estado inicial.

## O que NÃO está no protótipo (fase de desenvolvimento real)

- Conexão real com WhatsApp (Evolution API ou WhatsApp Cloud API), webhooks e mídia
- Banco PostgreSQL/Supabase e login de verdade no servidor (no protótipo a senha é conferida no navegador, o que **não é seguro** para uso real)
- Envio real dos eventos à API de Conversões do Meta (token guardado no servidor) e leitura do investimento pela API de Marketing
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
