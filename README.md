# MakerIndex

Source code of the software index and MCP connector at [makerindex.dev](https://makerindex.dev).

MakerIndex is an index of apps, web services, MCP servers and AI agents that AI assistants can search:

- A website (search, tool pages, collections, maker dashboard)
- A read API: `GET /api/v1/tools`, `GET /api/v1/tools/<slug>`, `GET /api/v1/lookup?url=<address>`
- A remote MCP server at `/mcp` (Streamable HTTP, no login): `search_tools`, `get_tool`, `lookup_address`, `list_new_tools`
- Weekly checks: links, public package records (OSV, npm, PyPI), remote MCP server answers (tool descriptions are stored as a SHA-256 fingerprint only, tools are never called). Rules: [makerindex.dev/ranking](https://makerindex.dev/ranking#mcp-watch)

Full API and MCP docs: [makerindex.dev/docs/api](https://makerindex.dev/docs/api).

## What is in this repository

- `src/`: the index (search, tool cards, publishing, owner verification, the "before you install" facts, weekly checks), the read API, the MCP server, and the site frame they share (routing, layout, policy pages)
- `plugin/`: the Claude plugin makers use to publish a tool
- `migrations/` and `seeds/`: the index's database tables and sample data
- `test/`: tests for the parts above

## What is not here

makerindex.dev also sells an AI visibility report and runs a free site check. Their code is not in this repository. Neither are planning notes, research data or the operator's decision records.

A few shared files, such as `src/index.ts` and `src/routes/web.ts`, import modules that are left out. This copy is here to be read: it does not build or run on its own, and the tests do not run without the missing files.

The list of names the importer skips (`src/data/import-exclude.ts`) is empty in this copy.

## Stack

Cloudflare Workers, D1 (SQLite), Workers AI, [Hono](https://hono.dev), TypeScript, Vitest. Code comments are mostly in Korean.

## Rules this code keeps

- No paid ranking, no paid spot in AI results, no paid badges ([free forever](https://makerindex.dev/free-forever)).
- Facts, not safety scores: the "before you install" box shows what public records say, with source and date, and what was not checked.

## License

Copyright (c) 2026 MakerIndex.

GNU Affero General Public License v3.0 (see `LICENSE`). If you run a modified version as a network service, you must offer its source to its users. The Claude plugin in `plugin/` is MIT (see `plugin/LICENSE`), so it can be installed and reused freely.

Contact: hello@makerindex.dev
