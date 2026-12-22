# VYORA · Desenvolvimento

A versão 0.1.0 é um editor local. Os rascunhos ficam no armazenamento do navegador ou aplicativo, sem criptografia adicional. Limpar os dados do dispositivo remove os textos. Não use dados confidenciais. O editor não envia conteúdo a redes sociais.

## Execução e conferência

Use Node 24, npm e Python 3.10 ou superior. Execute npm ci, npm run check e npm run web. Sirva dist na raiz de uma origem HTTPS ou em localhost. O cache offline exige uma primeira visita conectada. O ícone é provisório.

Para testar o banco, instale @electric-sql/pglite@0.6.4 em ambiente de testes com npm install --no-save --package-lock=false e execute node tests/database.mjs. O teste cria papéis de teste e simula auth.uid em memória. Não usa produção. Execute node --test tests/linkedin.test.mjs para validar o adaptador com respostas simuladas e python -m unittest para conferir a auditoria. O comando python audit_git.py gera GIT_AUDIT.md e retorna código 1 enquanto a meta estiver pendente.

## Limites operacionais

Não habilite o envio em produção. As migrações ainda não foram aplicadas ao Supabase. Falta vincular cada agendamento à conexão autorizada, implementar o processamento Cron e persistir o resultado oficial. Um texto agendado é uma cópia da revisão escolhida. Remover o rascunho não cancela a tarefa.

A integração exige cadastro do aplicativo, retorno HTTPS, estado descartável vinculado à sessão, cofre de tokens e autorização expressa do titular. Não há upload de mídia. A assinatura de desenvolvimento do fluxo Android não substitui uma chave de distribuição protegida.
