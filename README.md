# FiscalBR MCP

**Português** · [English](README.en.md) · [Guia de contribuição](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Versões](CHANGELOG.md)

Base de conhecimento fiscal brasileira para agentes de IA. Markdown interligado, pesquisa indexada e MCP.

## Catálogo local com dados públicos

[Gerar a base, atualizar as fontes e conectar o MCP local](scripts/README.md). O coletor processa NCM, TIPI, cClassTrib e as 27 UFs. Regras estaduais exigem curadoria adicional. O catálogo funciona offline com Bun e não depende de banco de dados.

## Worker de demonstração

**Protótipo 0.1.0** · Dois documentos de demonstração. Sem validação de vigência, cobertura nacional ou cálculo fiscal. Não use para decisões tributárias.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/andreunix/fiscal-br-mcp)

O botão exige que o repositório acima esteja publicado. Se usar outro endereço, ajuste o link antes de implantar.

## Como usar o MCP

[Baixe a demonstração](https://github.com/andreunix/fiscal-br-mcp/raw/refs/heads/main/demo.html) e abra o HTML no navegador. Em **Como usar o MCP**, copie o endereço de exemplo, o cabeçalho e a mensagem para o agente. A prévia contém uma cópia local dos dois documentos e não testa sua implantação remota.

## Instância individual

1. Crie uma cópia na sua conta Cloudflare com o botão ou instale Bun 1.4.5 e rode `bun install`, `bun test` e `bun run deploy`.
2. Configure o segredo MCP_TOKEN com um valor aleatório próprio de pelo menos 32 caracteres. Pela CLI use `bunx wrangler secret put MCP_TOKEN`. Sem esse segredo o serviço devolve 503. Nunca versione chaves.
3. No cliente MCP com suporte a cabeçalhos personalizados, indique a URL do Worker seguida de `/mcp` e o cabeçalho `Authorization: Bearer SEU_TOKEN`. Transporte HTTP sem estado, POST com respostas JSON, revisão 2025-06-18. Sem OAuth ou SSE.
4. Chame `buscar` com `{"q":"3815.12.10"}` e depois `ler` com `{"q":"catalisadores"}`. A leitura inclui links de saída e referências inversas.

## Editar a base

Adicione arquivos em docs com nomes em minúsculas, números e hífens. Use links relativos como [exemplo](docs/catalisadores.md) dentro da pasta, apontando diretamente para o nome do arquivo. Rode `bun test` e publique novamente. O índice é gerado na compilação e acompanha o Worker. A busca exige todos os termos e retorna até 20 identificadores. UF_PADRAO é apenas contexto na resposta. Não filtra documentos.

O exemplo dispensa D1 e R2. Para bases maiores, planeje dividir o índice por UF e armazenar os documentos em R2. Cada cópia tem seus próprios custos e exige atualização independente. Não inclua dados pessoais ou segredos na base pública.

## Licença e dados

O código original está sob a [licença MIT](LICENSE). Consulte [Fontes e condições de uso dos dados](DATA.md) antes de redistribuir um catálogo gerado. Os dados de terceiros mantêm suas próprias condições.

## Teste no agente

> Busque o NCM 3815.12.10 no FiscalBR. Leia o primeiro documento e siga o link até a fonte. Informe se os dados já foram validados.

O resultado de exemplo é Catalisadores → Fontes oficiais → Portal Único Siscomex. Os registros não têm validação fiscal.

Se receber HTTP 401, confira o cabeçalho Bearer. Para 503, confira se o segredo possui pelo menos 32 caracteres. Abrir /mcp no navegador envia GET e pode devolver 405 porque o servidor aceita POST.

