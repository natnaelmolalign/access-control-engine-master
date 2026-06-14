# Access Control & Permission Engine

Multi-tenant authorization service with role inheritance, resource-level overrides, conditional policies, and an append-only audit trail.

## Features

- **Roles & permissions** — grant/deny with explicit precedence
- **Inheritance** — parent/child role chains with circular detection
- **Evaluation engine** — ordered checks: resource deny → resource grant → role deny → role grant → policies
- **Tenant isolation** — enforced on every API route
- **Policies** — time windows (tenant timezone), IP ranges, attribute matching
- **Audit log** — tamper-evident SHA-256 checksum per entry

## Stack

- TypeScript, Node.js 20, Express
- PostgreSQL, Knex migrations
- Jest, supertest

## Quick start

```bash
cp .env.example .env
npm ci
npm run migrate
npm run dev
```

## Tests

```bash
npm test
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Backend roadmap (12 phases)](docs/ROADMAP.md)
- [Permission model](docs/PERMISSION_MODEL.md)
- [Evaluation order](docs/EVALUATION_ORDER.md)
- [Inheritance rules](docs/INHERITANCE_RULES.md)

## Advanced API (phases 1–12)

| Endpoint | Purpose |
|----------|---------|
| `POST /api/evaluate` | Allow/deny decision |
| `POST /api/evaluate/batch` | Up to 100 checks per request |
| `POST /api/explain` | Decision + step-by-step trace |
| `GET /api/audit/verify` | Verify hash-chained audit log |
| `GET/POST /api/constraints` | SoD and role caps |
| `POST /api/snapshots` | Capture point-in-time role state |
