# Permission Model

## Entities

- **Permission** — `action` on `resourceType` (e.g. `read` on `invoice`)
- **Role permission** — grant or deny attached to a role
- **Resource permission** — grant or deny for a user on a specific resource instance
- **Policy** — conditional grant/deny with time, IP, or attribute constraints

## Effective permissions

A user's roles expand through inheritance. Direct assignments on a role override inherited entries for the same action/resource pair on that role's chain position.

Deny always beats grant at the same evaluation stage.

## Multi-role users

When multiple roles apply, `ConflictResolver` uses role `priority` to break ties among grants; any deny from an applicable role wins the deny stage.
