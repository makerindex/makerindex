# MakerIndex

Source code of [makerindex.dev](https://makerindex.dev): an index where AI assistants find small, new software by solo makers and small teams, and check facts from public records before installing it.

- A website (search, tool pages, maker dashboard)
- A read API: `GET /api/v1/tools`, `GET /api/v1/tools/<slug>`, `GET /api/v1/lookup?url=<address>`
- A remote MCP server at `/mcp` (Streamable HTTP, no login): `search_tools`, `get_tool`, `lookup_address`, `list_new_tools`
- Weekly checks: links, public package records (OSV, npm, PyPI), remote MCP server answers (tool descriptions are stored as a SHA-256 fingerprint only, tools are never called). Rules: [makerindex.dev/ranking](https://makerindex.dev/ranking#mcp-watch)

Full API and MCP docs: [makerindex.dev/docs/api](https://makerindex.dev/docs/api).

## Stack

Cloudflare Workers, D1 (SQLite), Workers AI, [Hono](https://hono.dev), TypeScript, Vitest. Code comments are mostly in Korean.

## Run it locally

Needs Node.js 22 or later.

```sh
npm install
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

Tests (they start the Worker locally with Miniflare):

```sh
npm test
```

GitHub sign-in needs `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in a `.dev.vars` file (never committed). Everything else runs without keys.

## What is not here

Planning notes, research and the operator's decision records stay private. The list of names the importer skips (`src/data/import-exclude.ts`) is empty in this copy.

## Rules this code keeps

- No paid ranking, no paid spot in AI results, no paid badges ([free forever](https://makerindex.dev/free-forever)).
- Facts, not safety scores: the "before you install" box shows what public records say, with source and date, and what was not checked.

## License

Copyright (c) 2026 MakerIndex.

GNU Affero General Public License v3.0 (see `LICENSE`). If you run a modified version as a network service, you must offer its source to its users. The Claude plugin in `plugin/` is MIT (see `plugin/LICENSE`), so it can be installed and reused freely.

Contact: hello@makerindex.dev
