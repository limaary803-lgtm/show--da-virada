# Hotfix de produção V42 – 01/01/2027
Base: deployment `dpl_4r5FQ14Tt6HQ9xzFQs6yAVQLQSga`, app SHA-1 `72e0d225ae787d3912360cf6b51f55a7298faac9`, HTML `cb0d98d3ea144e6d5cbc0fab0db07ddd89b20bd5`.
Execute `node hotfix-v42-production-reset.mjs app-mobile.js index.html` sobre esses dois arquivos exatos. Preserva todos os 96 outros arquivos. O RPC autenticado existente `role_ride_director_v1` reinicia a sessão utilizada pela versão atual (test), sem alterar cadastro ou aparência. O botão fica no painel do organizador e é desabilitado enquanto aguardando START. Revisões antigas são ignoradas. Câmera retorna à moto do líder e os enquadramentos externos foram aproximados. 
Teste local de lógica de largada, reset, revisão antiga e visibilidade do botão aprovado; JavaScript válido via node --check.
