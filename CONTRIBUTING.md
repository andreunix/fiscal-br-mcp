# Como contribuir

Aceitamos contribuições em português e inglês. Para falhas de segurança, siga [SECURITY.md](SECURITY.md).

1. Abra uma issue com o comportamento esperado, o resultado observado e uma consulta reproduzível com dados fictícios.
2. Crie um fork e uma branch curta. Para alterações fiscais, cite o órgão, a URL oficial, a UF, o dispositivo e as datas de vigência conhecidas. Identifique dúvidas de interpretação.
3. Na raiz, execute `bun install --frozen-lockfile` e `bun test`. Para alterações no coletor, siga [o guia local](scripts/README.md), gere um catálogo temporário e verifique a busca e a leitura de um registro.
4. No pull request, descreva o que mudou, os testes realizados e eventuais lacunas. Inclua um caso de regressão sempre que corrigir uma busca.

Use exemplos sintéticos. Não inclua credenciais, XMLs de clientes, cópias privadas de bases ou artefatos gerados. Consulte [DATA.md](DATA.md). Envie apenas código que possa compartilhar sob a licença MIT.

## Contributing

Open an issue with a reproducible example, work on a fork, run the tests above and submit a pull request describing results and limitations. Cite the official source and applicable dates for tax changes. Keep credentials and private records out of submissions.
