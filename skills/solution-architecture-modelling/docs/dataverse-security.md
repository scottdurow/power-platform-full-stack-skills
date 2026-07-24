# Dataverse security model

Model the security **scopes** in business-domain terms, and the tool derives the Microsoft Dataverse security implementation from them. Modelling security is required, not optional: any solution that stores access-controlled data declares its scopes. It favours the modern Dataverse security behaviours:

- **Modern business-unit (matrix) security.** A record's **owning business unit** governs access, independent of the owner user's business unit. A security role that has privileges to the owning business unit grants access; the accessing user's own business unit is no longer relevant.
- **Microsoft Entra ID group teams that carry roles.** Prefer teams whose membership is governed by a Microsoft Entra ID security group, with a business-unit-scoped role assigned to the team. Team membership then governs record access, instead of assigning roles to individual users.

## Constructs

Model the constructs the solution needs. At minimum declare the root business unit, the role that grants baseline access, and record ownership; add teams and further roles as the access model requires.

### `businessUnits`

The business-unit hierarchy. Each business unit is a security boundary. Exactly one root (no `parent`).

```yaml
businessUnits:
  - id: bu-housing-root
    name: Housing Provider
    purpose: Root business unit and top-level security boundary.
    isRoot: true
    entraGroup: sg-housing-all
    businessDomain: Corporate
  - id: bu-repairs-operations
    name: Repairs Operations
    purpose: Owns day-to-day repair records.
    parent: bu-housing-root
    entraGroup: sg-repairs-operations
    businessDomain: Repairs
```

### `securityRoles`

A role declares the access **depth** it grants per table for each privilege. Depths follow Dataverse: `none`, `user`, `businessUnit`, `parentChildBusinessUnit`, `organization`. The eight privileges are `create`, `read`, `write`, `delete`, `append`, `appendTo`, `assign`, `share`. Any privilege you omit defaults to `none`.

```yaml
securityRoles:
  - id: role-repair-operations
    name: Repair Operations
    purpose: Operational access within the owning business unit.
    tablePrivileges:
      - schema: schema-repair-request
        read: businessUnit
        create: businessUnit
        write: businessUnit
        append: businessUnit
        appendTo: businessUnit
        assign: user
```

`schema` references a `dataSchemas` entry (an entity table).

### `teams`

A team is preferably an **owner** team whose membership comes from an Entra ID group. Each `roleAssignments` entry assigns a role **scoped to a specific business unit** — members then receive that role's depths against records owned in that business unit. A team may hold several assignments to reach across business units.

```yaml
teams:
  - id: team-safeguarding-officers
    name: Safeguarding Officers
    purpose: Manages safeguarding cases and reviews repair context.
    teamType: owner
    membership:
      source: entraGroup
      entraGroup: sg-safeguarding
      businessDomain: Safeguarding
    roleAssignments:
      - role: role-safeguarding-case-management
        businessUnit: bu-safeguarding
      - role: role-repair-context-reader
        businessUnit: bu-repairs-operations
```

`teamType: access` teams must not carry `roleAssignments` (access teams get access through sharing, not roles). Teams whose `membership.source` is not `entraGroup` are allowed but flagged as a recommendation to prefer Entra group teams.

### Record ownership on `dataSchemas`

Declare how each entity table's records are owned, so ownership can be reconciled with the roles that reach it.

```yaml
dataSchemas:
  - id: schema-safeguarding-case
    # ... existing schema ...
    ownershipType: team          # user | team | organization
    owningBusinessUnit: bu-safeguarding
    owningTeam: team-safeguarding-officers
```

- `ownershipType: organization` records have no owning business unit or team (organization-owned tables are all-or-nothing).
- `ownershipType: team` records must declare an `owningTeam`.
- `owningBusinessUnit` is the business unit whose scoped roles grant access under modern business-unit security.

## Derivation

When any of these constructs is present, generation emits `security-model.json` and `security-model.md` containing:

- the **business-unit hierarchy** (with a Mermaid diagram),
- the **team → role → business-unit** assignment matrix (highlighting Entra ID group membership),
- each role's **per-table privilege depths**,
- the **record-ownership** table (ownership type, owning business unit, owning team),
- the **effective team access** matrix — the highest depth each team receives per table through its assigned roles, and
- **derived findings** — for example, a table owned in a business unit that no team can read there, or a team that is not backed by an Entra ID group.

## Validation

Validation (when the constructs are present) checks that: business units form a single-rooted, acyclic hierarchy; role privileges reference known tables; team role assignments reference known roles and business units; access teams carry no roles; Entra group teams name their group; and record ownership references resolve and is internally consistent. Absent constructs are simply skipped, so existing models are unaffected.

## Worked example

See [`examples/tenant-repairs`](../examples/tenant-repairs/README.md) — `model/security/business-units.yaml`, `security-roles.yaml`, and `teams.yaml`, with record ownership declared on `model/data/schemas.yaml`, deriving `generated/security-model.md` when you run `generate`.
