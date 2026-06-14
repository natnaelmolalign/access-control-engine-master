# Evaluation Order

The engine evaluates in this order:

1. **Tenant / user / resource guards** — wrong tenant, deleted resource → deny
2. **Resource-level explicit deny**
3. **Resource-level explicit grant**
4. **Role assignments** — scoped vs global
5. **Role-level deny** (after inheritance expansion + conflict resolution)
6. **Role-level grant** (then policy checks on allow path)
7. **Policy deny** on conditional match
8. **Default deny** if no grant matched

Every decision includes a human-readable `reason` and optional `matchedRule` code.
