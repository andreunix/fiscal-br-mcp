# FiscalBR MCP

[Português](README.md) · **English** · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

Search Brazilian tax references from an AI agent using the Model Context Protocol. Choose a local catalogue for research or deploy a two-document demo to test remote integration. Verify each result against the applicable official text and effective date before making tax decisions.

## Local catalogue

Use Python 3.11+, curl and Bun 1.4.5. From the repository root, run the following commands on macOS or Linux.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
.venv/bin/python scripts/update.py
bun scripts/mcp.mjs out/catalog.json
```

The last command starts a read-only stdio server. In an MCP client, set the command to bun and supply the absolute paths to scripts/mcp.mjs and out/catalog.json as separate arguments. Open out/FiscalBR.html for offline browsing.

The collector downloads the IBGE list of 27 federative units, Siscomex NCM codes, Receita Federal TIPI and SVRS tax classifications. State rules require separate review. The CONFAZ page is collected for manual review when available. See the [collector guide in Portuguese](scripts/README.md).

Call `buscar` with `{"q":"3815.12.10","uf":"RO"}`. State filters include national records. Pass the numeric ID returned by the current catalogue to `ler` as `{"id":123}`. IDs may change after each rebuild. Restart the server after updating.

## Cloudflare demo

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/andreunix/fiscal-br-mcp)

The Worker bundles two sample Markdown files. [Download the offline demo](https://github.com/andreunix/fiscal-br-mcp/raw/refs/heads/main/demo.html) to explore the interface without a Cloudflare account.

1. Use the button or run `bun install --frozen-lockfile`, `bun test` and `bun run deploy` after signing into Wrangler.
2. Run `bunx wrangler secret put MCP_TOKEN` and enter a random secret of at least 32 characters. Keep it out of Git.
3. Configure the client for HTTP POST with JSON responses at your Worker URL plus `/mcp`. Send `Authorization: Bearer YOUR_TOKEN` using a secure client setting. The demo uses MCP revision 2025-06-18 and requires custom headers. OAuth and SSE are unsupported.
4. Call `buscar` with `{"q":"3815.12.10"}`, then `ler` with `{"q":"catalisadores"}`. Follow the link to `fontes`.

HTTP 401 indicates invalid credentials. Check the secret length for 503 and use POST for 405. The Cloudflare account owner manages usage and expenses.

## License

The original code and documentation use the [MIT License](LICENSE). Review the [data policy](DATA.md) before redistributing source material or generated files.
