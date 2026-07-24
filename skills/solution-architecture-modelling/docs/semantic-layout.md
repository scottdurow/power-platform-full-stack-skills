# Semantic layout

## Filesystem principle

Use folders for collections, not for ceremony.

A folder is useful when it contains several files that a person will browse as a group, such as scenarios, component collections, data definitions, or views. A folder containing one generically named YAML file adds navigation without adding meaning.

Prefer:

```text
model/
  profile.yaml
  realizations.yaml
  data/
    schemas.yaml
    choices.yaml
    flows.yaml
```

Avoid:

```text
model/
  profile/
    profile.yaml
  realizations/
    stage-realizations.yaml
```

## Semantic hierarchy

Filesystem paths do not define parent-child relationships. Use nested `components` for a cohesive aggregate:

```yaml
components:
  - id: solution-repairs
    type: solution
    components:
      - id: app-repair-operations
        type: modelDrivenApp
```

Use an explicit `parent` when a child is maintained in another file:

```yaml
components:
  - id: shared-telemetry
    type: telemetry
    parent: solution-repairs
```

## Splitting rule

Create another file when an element or collection:

- is independently authored or reviewed
- contains several meaningful children
- is becoming difficult to navigate
- represents a reusable or separately deployable unit
- forms a collection people regularly browse on its own

Do not split merely because a schema permits it.
