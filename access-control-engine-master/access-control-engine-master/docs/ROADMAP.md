# Backend Evolution Roadmap

Twelve phases that build on each other. All capabilities are self-contained in this repository (PostgreSQL, in-process logic, no third-party APIs).

| Phase | Name | Depends on | Delivers |
|-------|------|------------|----------|
| 1 | Repository layer | — | Persistence boundaries, testable data access |
| 2 | Composition & context loading | 1 | Single place to assemble evaluation inputs |
| 3 | Hierarchical resources | 2 | Parent/child resources, inherited overrides |
| 4 | Materialized effective permissions cache | 2, 3 | Versioned cache with deterministic invalidation |
| 5 | Internal policy DSL | 2 | Parse/evaluate expression trees in-process |
| 6 | ABAC attribute providers | 5 | Pluggable user/resource/environment attributes |
| 7 | Explain / decision trace | 2, 5, 6 | Step-by-step allow/deny reasoning |
| 8 | Constraint engine (SoD, caps) | 2 | Separation-of-duty and assignment limits |
| 9 | Delegation & impersonation scopes | 2, 8 | Time-bound delegated authority |
| 10 | Point-in-time role snapshots | 1, 2 | Evaluate permissions as-of a past instant |
| 11 | Batch evaluation API | 2, 4, 7 | High-throughput in-process batch checks |
| 12 | Hash-chained audit verification | 1 | Tamper-evident append-only audit chain |

## Phase 1 — Repository layer

**Goal:** Remove direct `knex` calls from domain services.

- `src/repositories/*` with interfaces
- Mappers for row → domain types
- Unit tests with in-memory fakes

## Phase 2 — Composition & context loading

**Goal:** One loader builds `EvaluationContext` for any request.

- `AppContainer` wires dependencies
- `EvaluationContextLoader` loads tenant, user, roles, policies, resource tree
- Routes receive context via middleware

## Phase 3 — Hierarchical resources

**Goal:** Permissions on parent resources flow to descendants unless overridden.

- `parent_resource_id` on resources
- `ResourceHierarchyService` resolves ancestor chain
- Evaluation walks root → leaf for resource grants/denies

## Phase 4 — Effective permission cache

**Goal:** Avoid recomputing inheritance on hot paths.

- `cache_invalidation_events` bumps tenant version
- `EffectivePermissionCache` keyed by `(tenantId, userId, version)`
- Invalidation on role/permission/assignment mutations

## Phase 5 — Internal policy DSL

**Goal:** Expressive conditional policies without external rule engines.

- Lexer/parser for expressions: comparisons, `&&`, `||`, `!`, literals
- `PolicyDslEvaluator` against attribute map
- Policies may store `expression` alongside JSON conditions

## Phase 6 — ABAC attribute providers

**Goal:** Extensible attribute resolution for DSL and policies.

- `AttributeProviderRegistry` (user, resource, environment, custom)
- Persisted `user_attributes` / `resource_attributes` tables
- Providers merged at evaluation time

## Phase 7 — Explain / decision trace

**Goal:** Debuggable, reviewer-friendly decision paths.

- `TracedEvaluationEngine` records ordered steps
- `GET/POST /api/explain` returns trace + final decision
- Each step: stage, input summary, outcome

## Phase 8 — Constraint engine

**Goal:** Prevent invalid role combinations before they take effect.

- `tenant_constraints` (mutually_exclusive_roles, max_roles_per_user, …)
- `ConstraintEngine.validateAssignment` on assign
- Evaluation-time check blocks allow if active assignment violates SoD

## Phase 9 — Delegation & impersonation scopes

**Goal:** Temporary, scoped transfer of authority.

- `delegations` table with delegator, delegatee, scope, expiry
- `DelegationService` merges delegated roles into context
- Impersonation header with audit metadata

## Phase 10 — Point-in-time snapshots

**Goal:** Historical compliance and “what did they have then?”

- `role_snapshots` + `role_snapshot_data` JSON blobs
- `SnapshotService.capture` / `evaluateAt(snapshotId)`
- Loader prefers snapshot data when `asOf` provided

## Phase 11 — Batch evaluation

**Goal:** Many checks in one request without N HTTP round-trips.

- `POST /api/evaluate/batch` (max 100 items)
- `BatchEvaluationService` with concurrency limit
- Shared context load per tenant/user where possible

## Phase 12 — Hash-chained audit

**Goal:** Detect tampering with audit history offline.

- Each audit row stores `previous_checksum`
- `AuditChainService.verify(tenantId)` walks chain
- `GET /api/audit/verify` for admins

---

## Implementation status

| Phase | Status |
|-------|--------|
| 1 Repository layer | Implemented — `src/repositories/` |
| 2 Composition & context loading | Implemented — `AppContainer`, `EvaluationContextLoader` |
| 3 Hierarchical resources | Implemented — `ResourceHierarchyService`, `parent_resource_id` |
| 4 Permission cache | Implemented — `EffectivePermissionCache`, invalidation events |
| 5 Policy DSL | Implemented — `src/dsl/` |
| 6 ABAC providers | Implemented — `AttributeProviderRegistry` |
| 7 Explain trace | Implemented — `evaluateWithTrace`, `/api/explain` |
| 8 Constraints | Implemented — `ConstraintEngine`, `/api/constraints` |
| 9 Delegation | Implemented — `delegations` table, loader merge |
| 10 Snapshots | Implemented — `SnapshotService`, `/api/snapshots` |
| 11 Batch evaluation | Implemented — `/api/evaluate/batch` |
| 12 Audit chain | Implemented — `AuditChainService`, `/api/audit/verify` |

Run `npm run migrate` then `npm test`.
