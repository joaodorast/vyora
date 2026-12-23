# vyora.

[Site](https://vyora-kohl.vercel.app/) · [Editor web](https://vyora-kohl.vercel.app/app/) · [Android 0.1.0](https://github.com/joaodorast/vyora/releases/tag/v0.1.0)

## Versão de testes

Escreva e salve um rascunho, escolha a data no calendário, filtre por palavra ou dia e compartilhe o texto manualmente. A data não dispara envios. Os textos são locais e não têm criptografia adicional. Limpar dados do navegador ou remover o aplicativo apaga esses registros. Cada domínio e cada aplicativo têm armazenamento independente.

No iPhone, abra o **editor** no Safari e selecione Compartilhar e Adicionar à Tela de Início. No Android 7 ou superior, use o APK assinado da pré-versão para ARM. O arquivo intermediário do Actions usa certificado de desenvolvimento e não deve ser distribuído. Confira o SHA-256 da pré-versão antes de instalar.

## Criação e portabilidade

Em Minha marca, configure nome, logotipo e paleta. Em Criar arte, escolha o formato, ajuste uma foto e exporte o PNG. A arte é independente do rascunho. Em Cópia de segurança, exporte o JSON de textos e datas. Guarde esse arquivo em local privado. A importação local preserva versões diferentes e não transfere imagens, sessões nem o perfil da marca.

## Desenvolvimento

Use Node 24, npm e Python 3.10 ou superior. Na raiz, execute npm ci e npm run check. Para o site, execute npm ci --prefix site e npm run build --prefix site. Para o editor, npm run web gera dist na raiz. O vercel.json define conjuntamente a página inicial e o editor em /app/. O manifesto e o service worker pertencem ao editor.

| Verificação | Comando |
| --- | --- |
| Banco PostgreSQL embarcado | node tests/database.mts |
| Adaptador do LinkedIn e processador | node --test tests/*.test.mts |
| Auditoria em histórico descartável | python -m unittest |
| Relatório Git | python audit_git.py |
| Navegador, dentro de site | npx playwright install chromium e depois npx playwright test |

O teste de navegador usa um perfil temporário contra a Vercel, sem publicar textos. O relatório Git retorna código 1 enquanto a meta estiver pendente. A contagem de commits não substitui revisão humana.

## Serviços pendentes

As migrações em supabase/migrations devem ser aplicadas em ordem em ambiente isolado antes de produção. O processador em server/worker.mts usa chamadas RPC, estado OAuth descartável e credenciais cifradas por perfil. O agendamento aceita somente uma conexão com validade posterior à data escolhida. Reconectar invalida tarefas pendentes do perfil anterior. A resposta perdida fica em reconciliação para prevenir duplicidade.

Nenhuma integração de produção foi configurada. A distribuição pública funciona em modo local. Mantenha ENABLE_PUBLISH desligado até validar a autenticação, a autorização, o provisionamento de segredos, o consentimento de cada publicação e o retorno real do LinkedIn. Não publique chaves de assinatura ou credenciais no Git ou no pacote web.

## Integrações opcionais da versão web

- Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY com o endereço HTTPS do projeto e sua chave publicável. Configure e-mail com código de uso único. A sessão web termina ao recarregar a página.
- O Worker precisa de SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_KEY no servidor. WEB_ORIGIN deve coincidir com a origem da página, sem caminho. Configure as chaves privadas apenas no armazenamento de segredos do provedor.
- Para o LinkedIn, configure LINKEDIN_ID, LINKEDIN_SECRET, LINKEDIN_VERSION, VAULT_KEY de 32 bytes em base64 e LINKEDIN_CALLBACK com o retorno HTTPS em /app/linkedin.html. Registre a mesma URL no provedor. Defina EXPO_PUBLIC_LINKEDIN_WORKER com a origem do serviço apenas depois de validar a fila. A agenda aceita texto e exige nova autorização após troca de perfil.
- Para legendas, configure GEMINI_MODEL e GEMINI_KEY no servidor e EXPO_PUBLIC_CAPTION_WORKER no editor com a origem HTTPS do Worker. O limite técnico de 10 tentativas por conta por dia UTC inclui falhas após a reserva. Antes de ativar, defina limites de gasto no provedor e revise o tratamento de dados.
- A compilação Android 0.2.0 antecede a tela de agenda e o assistente. Nenhuma das duas integrações foi exercitada com contas reais.
