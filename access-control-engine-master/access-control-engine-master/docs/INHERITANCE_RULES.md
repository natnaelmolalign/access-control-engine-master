# Inheritance Rules

- Roles may declare a `parentRoleId` forming a DAG (tree in normal use).
- **Circular inheritance** is rejected at role create time (including 3+ node cycles).
- **Diamond inheritance** — shared ancestors are visited once when merging role IDs.
- Child **direct** permissions override inherited permissions for the same action/resource on that role's expansion chain.
- Revoking a parent role permission affects descendants on next evaluation (no stale allow from removed inheritance).

## Precedence summary

| Level | Deny vs grant |
|-------|----------------|
| Resource instance | Deny before grant |
| Role (inherited + direct) | Deny stage before grant stage |
| Policy | Applied after role grant candidate; deny policies block |
