# Architecture

## Layers

1. **Routes** — HTTP API (`/api/users`, `/api/roles`, `/api/permissions`, `/api/resources`, `/api/policies`, `/api/evaluate`)
2. **Middleware** — tenant isolation (`x-tenant-id` header), auth (`x-user-id`), validation
3. **Services** — domain logic and persistence
4. **Evaluation engine** — pure decision pipeline with reason codes
5. **PostgreSQL** — tenants, users, roles, permissions, resources, policies, audit log

## Key services

| Service | Responsibility |
|---------|----------------|
| `EvaluationEngine` | Allow/deny decisions |
| `InheritanceResolver` | Role chain expansion, effective permissions |
| `ConflictResolver` | Multi-role grant/deny precedence |
| `AuditService` | Append-only access and admin events |
| `PolicyService` | Conditional rules |

## Request flow (evaluate)

```
POST /api/evaluate
  → tenantIsolation
  → requireUser
  → EvaluationContextLoader.load()
  → EvaluationEngine.evaluate()
  → AuditService.logAccessDecision()  (hash-chained)
```

## Advanced modules

- **Repositories** — `src/repositories/` (Knex implementations)
- **Container** — `src/container/AppContainer.ts`
- **DSL** — `src/dsl/` for policy expressions
- **Attributes** — `src/attributes/AttributeProviderRegistry.ts`
- **Constraints** — `ConstraintEngine` + `tenant_constraints`
- **Cache** — `EffectivePermissionCache` + version bumps on mutations

See [ROADMAP.md](ROADMAP.md) for the full 12-phase plan.
