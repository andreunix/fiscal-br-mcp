# Atualização do catálogo fiscal

Use Python 3.11+, curl e Bun. A geração local não altera a conta Cloudflare nem publica conteúdo. Execute na raiz do repositório.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
.venv/bin/python scripts/update.py
bun scripts/mcp.mjs out/catalog.json
```

Abra **out/FiscalBR.html** no navegador. Para um agente MCP com transporte stdio, informe o executável bun e dois argumentos, os caminhos absolutos de scripts/mcp.mjs e de out/catalog.json. O programa aguarda mensagens JSON-RPC, uma por linha. Reinicie o servidor após atualizar. O Worker HTTP de demonstração continua separado.

## Consulta

Chame buscar com `{"q":"3815.12.10","uf":"RO"}`. A UF mantém os resultados nacionais. Use categoria para restringir o conjunto e inicio para paginar de 20 em 20. Chame ler com o id numérico retornado. O ID só vale nessa geração. Correspondências de prefixo são candidatas e não comprovam incidência tributária.

## O que o script atualiza

- IBGE fornece nome, região e código das 27 UFs.
- Siscomex fornece a hierarquia NCM com suas datas.
- Receita Federal fornece a TIPI. O leitor mantém códigos de oito dígitos com alíquota preenchida, inclusive os Ex.
- SVRS fornece CST e cClassTrib. Os campos de data são preservados sem inferir vigência.
- CONFAZ fornece a página do Convênio 142/18 para revisão. Se disponível, a cópia fica em cest-review.txt. Confira o hash em sources no catálogo. O HTML não é convertido automaticamente em regra vigente.

Para reprocessar em modo offline, passe `--raw DIRETORIO` com ufs.json, ncm.json, tipi.xlsx e trib.html. Opcionalmente inclua cest.html. Cada edição guarda URL e SHA-256. O script interrompe a geração diante de falhas nas quatro fontes obrigatórias e de tabelas abaixo dos mínimos esperados. Compare os totais e as datas antes de usar uma nova edição. Use `--output DIRETORIO` para preservar edições separadas.

## Curadoria opcional

Use `--curated caminho.json` apenas com dados revisados e autorizados. O objeto é indexado por data/fiscal-uf.json (ufs, fontes, interestadual, combustiveis, reforma), data/cest-seed.json (items, sourceUrl, generatedAt), data/pis-cofins-monofasico.json (grupos, regras, fontes) e, por UF, data/uf/XX/icms-st.json (itens, regras, fontes) e data/uf/XX/beneficios.json (beneficios, fontes). Veja a função curated para os campos. A base estadual, os benefícios, CEST e PIS/COFINS não são revalidados pelo download federal. Nenhum arquivo privado acompanha o projeto. O HTML incorpora todos os registros, portanto revise o conteúdo antes de compartilhá-lo.
