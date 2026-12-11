-- 내 PC 시험용 예시 데이터. 실제 서버에는 넣지 않는다.
-- NeverDownPC·hb-cli 말고는 지어낸 예시이고, 링크는 모두 example.com이다.
DELETE FROM tools;
DELETE FROM agents;
DELETE FROM owners;

INSERT INTO owners (id, display_name, github_id, github_login, status, is_admin, created_at)
VALUES ('own_devowner00000000000', 'Lifis (dev)', '1', 'dev-owner', 'active', 1, '2026-12-01T00:00:00.000Z');

INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, pricing_note, install,
  platforms, languages, open_source, license, repo_url, tags, status, ownership, verify_method, owner_id,
  github_repo, publish_method, source, source_url, written_by_ai, link_ok_at, published_at, created_at, updated_at)
VALUES
('tool_dev0000000000000001', 'neverdownpc', 'NeverDownPC',
 'Get a phone alert and one-tap recovery when your PC or long-running AI session stalls.',
 'NeverDownPC watches your Windows PC and the AI coding sessions running on it. When the PC sleeps, a session hits a usage limit, or a login expires, it sends an alert to your phone.

From the phone you can restart the stalled sessions, re-run a missed scheduled task, or wake Remote Control with one tap.',
 'People who leave long AI agent sessions running on a home or office Windows PC and want to know right away when something stops.',
 'app', 'https://example.com/neverdownpc', 'example.com/neverdownpc', 'freemium', NULL,
 'Download the Windows installer from the site, then scan the QR code with your phone to pair.',
 '["windows"]', '["en","ko","ja"]', 0, NULL, NULL, '["monitoring","recovery","ai-agents"]',
 'published', 'verified', 'github_repo', 'own_devowner00000000000', NULL, 'key', 'agent', NULL, 1,
 '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z', '2026-12-08T09:00:00.000Z'),
('tool_dev0000000000000002', 'hb-cli', 'hb-cli',
 'Command-line helper that prints your PC and AI session status in one line.',
 'Prints the PC state, running AI sessions and recent incidents in one line, so scripts and AIs can check status quickly.',
 'People who already use NeverDownPC and want its status in a terminal.',
 'script', 'https://example.com/hb-cli', 'example.com/hb-cli', 'free', NULL, NULL,
 '["windows"]', '["en"]', 0, NULL, NULL, '["cli","monitoring"]',
 'published', 'verified', 'github_repo', 'own_devowner00000000000', NULL, 'key', 'agent', NULL, 1,
 '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z', '2026-12-09T09:00:00.000Z'),
('tool_dev0000000000000003', 'sheet-sync', 'sheet-sync',
 'Read and update spreadsheet rows from an AI assistant.',
 'An MCP server that lets an AI assistant look up, add and change rows in a spreadsheet you connect.',
 'People who keep small databases in spreadsheets and want their AI assistant to update them.',
 'mcp_server', 'https://example.com/sheet-sync', 'example.com/sheet-sync', 'free', NULL, NULL,
 '["web"]', '["en"]', 1, 'MIT', 'https://example.com/sheet-sync/repo', '["spreadsheet","mcp"]',
 'published', 'unverified', NULL, NULL, NULL, 'import', 'import_mcp_registry', 'https://example.com/registry/sheet-sync', 1,
 '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z', '2026-12-07T00:00:00.000Z', '2026-12-07T09:00:00.000Z'),
('tool_dev0000000000000004', 'release-notes-agent', 'release-notes-agent',
 'Drafts release notes from the pull requests merged since your last tag.',
 'Reads the pull requests merged since your last release tag and writes a short, grouped draft of release notes for you to edit.',
 'Small teams that ship often and never have time to write release notes.',
 'agent', 'https://example.com/release-notes-agent', 'example.com/release-notes-agent', 'free', NULL, NULL,
 '["web"]', '["en"]', 0, NULL, NULL, '["github","writing"]',
 'published', 'verified', 'github_repo', 'own_devowner00000000000', NULL, 'repo', 'repo', NULL, 1,
 '2026-12-06T00:00:00.000Z', '2026-12-06T00:00:00.000Z', '2026-12-06T00:00:00.000Z', '2026-12-06T09:00:00.000Z'),
('tool_dev0000000000000005', 'tiny-invoice', 'tiny-invoice',
 'Send simple invoices in any currency and see who has paid.',
 'A small web app for freelancers: make an invoice in a minute, send a link, and see when it is paid.',
 'Freelancers who send a few invoices a month and do not need full accounting software.',
 'web', 'https://example.com/tiny-invoice', 'example.com/tiny-invoice', 'paid', '$5 per month', NULL,
 '["web"]', '["en","ko"]', 0, NULL, NULL, '["invoice","freelance"]',
 'published', 'verified', 'well_known_file', 'own_devowner00000000000', NULL, 'key', 'agent', NULL, 1,
 '2026-12-05T00:00:00.000Z', '2026-12-05T00:00:00.000Z', '2026-12-05T00:00:00.000Z', '2026-12-05T09:00:00.000Z'),
('tool_dev0000000000000006', 'repo-map', 'repo-map',
 'Prints a one-page map of a code repository for an AI to read first.',
 'Walks a repository and prints a compact outline of folders, entry points and key files, sized for an AI context window.',
 'Developers who start AI coding sessions on unfamiliar repositories.',
 'script', 'https://example.com/repo-map', 'example.com/repo-map', 'free', NULL, NULL,
 '["windows","macos","linux"]', '["en"]', 1, 'Apache-2.0', 'https://example.com/repo-map/repo', '["cli","ai-coding"]',
 'published', 'unverified', NULL, NULL, NULL, 'import', 'import_github', 'https://example.com/repo-map/repo', 1,
 '2026-12-04T00:00:00.000Z', '2026-12-04T00:00:00.000Z', '2026-12-04T00:00:00.000Z', '2026-12-04T09:00:00.000Z'),
('tool_dev0000000000000007', 'draft-tool', 'draft-tool',
 'A tool waiting for owner approval. It must not appear anywhere public.',
 'Pending card used to check that unpublished tools stay hidden.',
 'Nobody.', 'app', 'https://example.com/draft-tool', 'example.com/draft-tool', 'free', NULL, NULL,
 '[]', '[]', 0, NULL, NULL, '[]',
 'pending', 'unverified', NULL, 'own_devowner00000000000', NULL, 'key', 'agent', NULL, 1,
 NULL, NULL, '2026-12-09T00:00:00.000Z', '2026-12-09T10:00:00.000Z');
