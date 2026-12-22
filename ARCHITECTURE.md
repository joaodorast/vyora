# VYORA · Arquitetura da primeira versão

O primeiro fluxo a validar é a publicação de um rascunho no LinkedIn com autorização do titular. O aplicativo Expo com TypeScript estrito usa Expo Router para navegação e TanStack Query para sincronização. O SecureStore guarda a sessão do aplicativo. Apenas o servidor recebe os tokens das redes sociais.

## Fronteiras de confiança

O Supabase Auth identifica o usuário. O PostgreSQL aplica RLS por associação ativa à empresa em rascunhos, mídias e agendamentos. O servidor confere a mesma associação antes de qualquer operação privilegiada. URLs de mídia privada expiram. O cliente nunca escolhe o identificador externo do autor sem validação no servidor.

O Worker inicia OAuth com estado aleatório de uso único vinculado à sessão, empresa e prazo de validade. No retorno, valida o estado, troca o código no servidor e associa a identidade confirmada pelo provedor. Revogar a conexão bloqueia novos envios e invalida tarefas pendentes.

## Publicação e recuperação

Ao agendar, uma transação fixa a revisão do texto, os anexos, a conexão, o fuso IANA e o instante UTC. Uma restrição única por empresa e chave de idempotência impede dois agendamentos por toque repetido. Editar exige uma nova revisão.

O Cron aciona o processamento sem depender do celular. O banco reserva tarefas vencidas com FOR UPDATE SKIP LOCKED e prazo de concessão. Antes do envio, o Worker revalida autorização, revisão e cancelamento. Registra o início da tentativa antes de chamar a API. Em caso de sucesso, persiste o identificador remoto. Se a resposta se perder após o envio, a tarefa fica em reconciliação para evitar publicação duplicada. Só falhas transitórias comprovadamente anteriores à aceitação permitem nova tentativa automática com limite e atraso progressivo.

## Critérios de validação

Testar isolamento entre duas empresas, revogação durante a espera, concorrência de dois processadores e perda de resposta. Confirmar em conta autorizada o identificador remoto e a publicação com o aplicativo fechado. A integração permanece pendente até essa confirmação.
