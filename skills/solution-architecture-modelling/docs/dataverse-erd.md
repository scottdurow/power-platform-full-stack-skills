# Dataverse ERD contract

A Dataverse-backed model requires one curated `dataverseErd` view containing every persistent entity schema.

Message contracts do not appear in the ERD. They belong in the data dictionary and data-flow views.

## Entity example

```yaml
dataSchemas:
  - id: schema-work-order
    name: Work Order
    kind: entity
    component: table-work-order
    classification: personal-sensitive
    dataverse:
      logicalName: nsh_workorder
      ownership: organization
      primaryNameField: workOrderNumber
      auditing: true
    fields:
      - id: workOrderId
        type: guid
        required: true
        key: primary
      - id: workOrderNumber
        type: string
        required: true
        key: alternate
      - id: repairRequestId
        type: guid
        required: true
        key: foreign
    relationships:
      - id: rel-work-order-repair-request
        to: schema-repair-request
        cardinality: many-to-one
        sourceField: repairRequestId
        targetField: repairRequestId
        label: fulfils
```

## ERD view example

```yaml
views:
  - id: view-dataverse-erd
    type: dataverseErd
    name: Repairs Dataverse ERD
    purpose: Show every persistent Dataverse table, key, lookup join, and cardinality.
    required: true
    schemas:
      - schema-repair-request
      - schema-work-order
```

## Checked semantics

The linter checks:

- table-to-schema one-to-one mapping
- unique logical table names
- table parentage under a Dataverse component
- one primary key per entity
- valid text primary-name field
- alternate-key requiredness
- Dataverse-compatible field types
- declared choice sets
- relationship IDs
- source and target field existence
- key roles and field-type compatibility
- foreign keys used by relationships
- valid cardinality
- complete required ERD coverage
