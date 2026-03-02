# CLAUDE.md — n8n-nodes-webinarjam

> Questo file viene letto automaticamente da Claude Code ad ogni sessione.
> Comunicazione: ITALIANO (tra Ivan e Claude).
> Codice/file: ENGLISH.

## Project Overview

**Package:** `@ivanlaomarketing/n8n-nodes-webinarjam`
**Author:** Ivan Lao (info@laoivan.com) — https://laoivan.com
**npm org:** @ivanlaomarketing
**GitHub:** https://github.com/ivanlaomarketing/n8n-nodes-webinarjam
**Purpose:** n8n community node for WebinarJam (live & automated webinars)
**Version:** See package.json

## Key Commands

```bash
# Install
npm install

# Build
npm run build

# Dev (watch)
npm run dev

# Lint
npm run lint

# Lint + fix
npm run lintfix

# Format
npm run format

# Pre-publish
npm run prepublishOnly

# Publish
npm publish --access public

# Test locally
# 1. npm run build
# 2. npm link
# 3. In n8n dir: npm link @ivanlaomarketing/n8n-nodes-webinarjam
# 4. n8n start
```

## Architecture

### Node Style: PROGRAMMATIC
Reason: WebinarJam always returns HTTP 200 even for errors — we must check
`response.status === 'error'` in body. We also need to unwrap response fields
(`webinars[]`, `webinar{}`, `user{}`, `registrants[]`) and apply retry logic
for HTTP 429. All of this requires programmatic execute() control.

### Encoding: URLSearchParams (NOT qs)
WebinarJam uses standard application/x-www-form-urlencoded.
NOT PHP-style nested arrays like Kartra. Use `new URLSearchParams()` natively.
Do NOT add the `qs` package as a dependency.

### Files
- `nodes/WebinarJam/WebinarJam.node.ts` — Main node (INodeType, programmatic)
- `nodes/WebinarJam/WebinarJamTrigger.node.ts` — Polling trigger (IPollFunctions)
- `nodes/WebinarJam/GenericFunctions.ts` — Shared API helper
- `credentials/WebinarJamApi.credentials.ts` — Single api_key field

### Authentication
- api_key passed in POST body (NOT in headers)
- Injected in GenericFunctions.ts via URLSearchParams.set('api_key', ...)
- Endpoint: https://api.webinarjam.com/webinarjam/{action}
- SSL required, HTTP 200 always, check response.status === 'error'
- Rate limit: 20 calls/sec → HTTP 429 catch → retry after 1000ms (max 3)

### Critical Workflow Note
To register a person, the user MUST first call Get a Webinar to obtain
the schedule ID. This is documented clearly in the field descriptions.

### No Native Webhooks
WebinarJam has NO outbound webhook system. The trigger uses POLLING:
- `polling: true` in INodeTypeDescription
- `poll()` method with `IPollFunctions`
- `getWorkflowStaticData('node')` to persist lastPollTime between polls
- Calls /registrants with date_range=1 (today), filters by signup_date

### Critical TypeScript Notes
- Trigger `outputs: ['main'] as never` — use string literal, not NodeConnectionTypes.Main
- `NodeConnectionTypes.Main` (plural) is correct for the main action node inputs/outputs
- `IPollFunctions` does NOT take item index in getNodeParameter() calls
- continueOnFail() + pairedItem pattern in execute() loop (same as Kartra)

## Implemented Operations

### Resource: Webinar
| Operation  | n8n value | Endpoint  | Required params | Returns         |
|------------|-----------|-----------|-----------------|-----------------|
| Get Many   | list      | /webinars | (none)          | webinars[]      |
| Get        | get       | /webinar  | webinar_id      | webinar{}       |

### Resource: Registrant
| Operation  | n8n value | Endpoint     | Required params                      | Returns         |
|------------|-----------|--------------|--------------------------------------|-----------------|
| Register   | register  | /register    | webinar_id, schedule, first_name, email | user{}       |
| Get Many   | getAll    | /registrants | webinar_id                           | registrants[]   |

### Trigger
| Trigger              | Type    | Description                       |
|----------------------|---------|-----------------------------------|
| Watch New Registrants| Polling | New registrants since last poll   |

## Important Notes

1. **schedule ID**: critical. Get from "Get a Webinar" → schedules[].schedule
   BEFORE the webinar ends. Required for Register and Trigger filter.
2. **Series webinars**: register only to first schedule; API auto-registers
   to all subsequent schedules in the series.
3. **Pagination**: Get Registrants supports `page` filter parameter.
4. **signup_date format**: may be Unix timestamp (integer seconds) or ISO string.
   GenericFunctions handles both formats in the trigger filter.
5. **API approval required**: user must apply at Profile → API (up to 2 days).
6. **npm provenance**: required from May 2026. GitHub Actions workflow handles this.
7. **Lint command**: `eslint nodes credentials` (NO package.json — TypeScript parser chokes on JSON).

## Known ESLint Rules
- `n8n-nodes-base/cred-class-field-documentation-url-miscased: off` — rule disabled

## Branding

Ivan Lao branding in: README.md, docs/index.html, package.json,
CLAUDE.md, all code file headers (JSDoc @author), CHANGELOG.md, LICENSE.

Social: LinkedIn, YouTube, Instagram, WhatsApp, Telegram, Facebook — all prominent.

## Links

- WebinarJam API Docs: https://support.webinarjam.com/support/solutions/153000174610
- n8n Node Building: https://docs.n8n.io/integrations/creating-nodes/build/
- npm Package: https://www.npmjs.com/package/@ivanlaomarketing/n8n-nodes-webinarjam
- Author: https://laoivan.com
- GitHub: https://github.com/ivanlaomarketing/n8n-nodes-webinarjam
