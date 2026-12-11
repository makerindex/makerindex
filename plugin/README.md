# MakerIndex skill

A skill that lets your AI publish your own tool to [MakerIndex](https://makerindex.dev/makers) and keep its card up to date. Then you just say: "Publish my tool to MakerIndex".

## Claude Code

```
claude plugin marketplace add lifisfree-alt/makerindex-skill
claude plugin install makerindex@makerindex
```

## Codex

Copy `plugins/makerindex/skills/makerindex` to `~/.agents/skills/makerindex` (on Windows `%USERPROFILE%\.agents\skills\makerindex`).

## Other AIs

Ask your AI to read https://makerindex.dev/docs/agents. It is the same guide in one page.

## What it does

- Writes the tool card (`makerindex.json`) from your README and site, and adds a GitHub Actions workflow that keeps the card up to date when you release. You approve the change once.
- For tools without a repository, uses an agent key from your MakerIndex dashboard.
- Never posts to other communities for you. It can write drafts you post yourself.

Listing is free forever. See https://makerindex.dev/free-forever.

## License

MIT. See [LICENSE](LICENSE). The MakerIndex name and logo are not covered by it.
