# Changelog

All notable changes to `@ivanlaomarketing/n8n-nodes-webinarjam` will be documented in this file.

Maintained by [Ivan Lao](https://laoivan.com) — Marketing Automation Specialist.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-03-02

### Added

- **WebinarJam** main node with 4 operations across 2 resources:
  - **Webinar → Get Many** — List all webinars in the account
  - **Webinar → Get** — Fetch webinar details including session schedule IDs
  - **Registrant → Register** — Register a person for a specific webinar session
  - **Registrant → Get Many** — Query registrants with filters (date, attendance, purchase, session)
- **WebinarJam Trigger** polling node:
  - Polls `/registrants` endpoint on a configurable schedule
  - Emits only NEW registrants since last poll (no duplicates)
  - Persists state via `getWorkflowStaticData('node')`
  - Supports filtering by webinar ID and optional schedule ID
- **WebinarJamApi** credentials with single API Key field
- Standard `URLSearchParams` form encoding (not PHP-style)
- Automatic retry on rate limit (HTTP 429) — up to 3 retries with 1000ms delay
- `usableAsTool: true` — node usable by n8n AI agents
- GitHub Actions CI/CD with npm provenance (`npm publish --provenance`)
- Professional WebinarJam SVG logo (purple→blue gradient, W lettermark)
- Standalone documentation page (`docs/index.html`) — zero external dependencies

### Technical Notes

- Programmatic node style (`execute()` method) for full response control
- `api_key` injected in POST body via `URLSearchParams` (not headers)
- Business errors detected via `response.status === 'error'` (API always returns HTTP 200)
- Response fields unwrapped: `webinars[]`, `webinar{}`, `user{}`, `registrants[]`
- Each registrant / webinar returned as a separate n8n item for easy downstream processing

---

## Author

**Ivan Lao** — [laoivan.com](https://laoivan.com) | [info@laoivan.com](mailto:info@laoivan.com)

LinkedIn: [@ivanlaomarketing](https://linkedin.com/in/ivanlaomarketing) |
YouTube: [@IvanLaoMarketing](https://youtube.com/@IvanLaoMarketing) |
Telegram: [@IvanLaoMarketingAutomation](https://t.me/IvanLaoMarketingAutomation)
