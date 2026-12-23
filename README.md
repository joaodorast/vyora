# vyora.

[Site](https://vyora-kohl.vercel.app/) · [Editor web](https://vyora-kohl.vercel.app/app/) · [Android 0.1.0](https://github.com/joaodorast/vyora/releases/tag/v0.1.0)

## Versão de testes

Escreva e salve um rascunho, escolha a data no calendário, filtre por palavra ou dia e compartilhe o texto manualmente. A data não dispara envios. Os textos são locais e não têm criptografia adicional. Limpar dados do navegador ou remover o aplicativo apaga esses registros. Cada domínio e cada aplicativo têm armazenamento independente.

No iPhone, abra o **editor** no Safari e selecione Compartilhar e Adicionar à Tela de Início. No Android 7 ou superior, use o APK assinado da pré-versão para ARM. O arquivo intermediário do Actions usa certificado de desenvolvimento e não deve ser distribuído. Confira o SHA-256 da pré-versão antes de instalar.

## Desenvolvimento

Use Node 24, npm e Python 3.10 ou superior. Na raiz, execute npm ci e npm run check. Para o site, execute npm ci --prefix site e npm run build --prefix site. Para o editor, npm run web gera dist na raiz. O vercel.json define conjuntamente a página inicial e o editor em /app/. O manifesto e o service worker pertencem ao editor.

| Verificação | Comando |
| --- | --- |
| Banco PostgreSQL embarcado | node tests/database.mts |
| Adaptador do LinkedIn e processador | node --test tests/*.test.mts |
| Auditoria em histórico descartável | python -m unittest |
| Relatório Git | python audit_git.py |
| Navegador, dentro de site | npx playwright install chromium e depois npx playwright test editor.spec.ts |

O teste de navegador usa um perfil temporário contra a Vercel, sem publicar textos. O relatório Git retorna código 1 enquanto a meta estiver pendente. A contagem de commits não substitui revisão humana.

## Serviços pendentes

As migrações em supabase/migrations devem ser aplicadas em ordem em ambiente isolado antes de produção. O processador em server/worker.mts usa chamadas RPC, estado OAuth descartável e credenciais cifradas por perfil. O agendamento aceita somente uma conexão com validade posterior à data escolhida. Reconectar invalida tarefas pendentes do perfil anterior. A resposta perdida fica em reconciliação para prevenir duplicidade.

Nenhuma integração de produção foi configurada. O editor ainda não usa o servidor. Mantenha ENABLE_PUBLISH desligado até validar a autenticação, a autorização, o provisionamento de segredos, o consentimento de cada publicação e o retorno real do LinkedIn. Não publique chaves de assinatura ou credenciais no Git ou no pacote web.
