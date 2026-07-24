// Dataverse semantic validation.
import { DATAVERSE_FIELD_TYPES } from "./constants.js";
import { schemaFields, type Dict } from "./core.js";
import type { IndexMap } from "./model.js";

function sortedDifference(a: Set<string>, b: Set<string>): string[] {
  return [...a].filter((value) => !b.has(value)).sort();
}

export function validateDataverseSemantics(
  semantic: Dict,
  index: IndexMap,
  errors: string[],
  warnings: string[],
): void {
  const components = index.components;
  const schemas = index.dataSchemas;
  const choiceSets = index.choiceSets;
  const tables: Record<string, Dict> = {};
  for (const [itemId, item] of Object.entries(components)) {
    if (item.type === "table") tables[itemId] = item;
  }
  const entitySchemas: Record<string, Dict> = {};
  for (const [itemId, item] of Object.entries(schemas)) {
    if (item.kind === "entity") entitySchemas[itemId] = item;
  }
  const mappedByComponent: Record<string, string[]> = {};
  const logicalNames: Record<string, string> = {};
  const relationshipIds = new Set<string>();

  for (const [schemaId, schema] of Object.entries(entitySchemas)) {
    const componentId = schema.component;
    if (!(componentId in tables)) {
      errors.push(`Dataverse entity schema ${schemaId} must map to a table component, found ${componentId}`);
    } else {
      (mappedByComponent[componentId] ??= []).push(schemaId);
    }

    const dataverse = schema.dataverse ?? {};
    const logicalName = dataverse.logicalName;
    if (!logicalName) {
      errors.push(`Dataverse entity schema ${schemaId} missing dataverse.logicalName`);
    } else if (logicalName in logicalNames) {
      errors.push(`duplicate Dataverse logical name ${logicalName} in ${logicalNames[logicalName]} and ${schemaId}`);
    } else {
      logicalNames[logicalName] = schemaId;
    }
    if (dataverse.ownership !== "organization" && dataverse.ownership !== "user-or-team") {
      errors.push(`Dataverse entity schema ${schemaId} has invalid ownership ${dataverse.ownership}`);
    }
    if (typeof dataverse.auditing !== "boolean") {
      errors.push(`Dataverse entity schema ${schemaId} must explicitly set dataverse.auditing true or false`);
    }

    const fields = schemaFields(schema);
    const primaryKeys = Object.values(fields).filter((field) => field.key === "primary");
    if (primaryKeys.length !== 1) {
      errors.push(`Dataverse entity schema ${schemaId} must have exactly one primary key, found ${primaryKeys.length}`);
    }
    const primaryName = dataverse.primaryNameField;
    if (!(primaryName in fields)) {
      errors.push(`Dataverse entity schema ${schemaId} primaryNameField ${primaryName} does not exist`);
    } else if (fields[primaryName].type !== "string" && fields[primaryName].type !== "multiline") {
      errors.push(`Dataverse entity schema ${schemaId} primaryNameField ${primaryName} must be text`);
    } else if (!fields[primaryName].required) {
      warnings.push(`Dataverse entity schema ${schemaId} primaryNameField ${primaryName} is optional`);
    }

    const alternateKeys = new Set<string>();
    const foreignKeys = new Set<string>();
    for (const [fieldId, field] of Object.entries(fields)) {
      const fieldType = field.type;
      if (!DATAVERSE_FIELD_TYPES.has(fieldType)) {
        errors.push(`Dataverse entity schema ${schemaId} field ${fieldId} has unsupported type ${fieldType}`);
      }
      if (field.key === "alternate") {
        if (alternateKeys.has(fieldId)) {
          errors.push(`Dataverse entity schema ${schemaId} duplicate alternate key ${fieldId}`);
        }
        alternateKeys.add(fieldId);
        if (!field.required) {
          warnings.push(`Dataverse entity schema ${schemaId} alternate key ${fieldId} is optional`);
        }
      }
      if (field.key === "foreign") {
        foreignKeys.add(fieldId);
      }
      if (fieldType === "choice") {
        const choiceSet = field.choiceSet;
        const values = field.values;
        if (!choiceSet && !values) {
          errors.push(`Dataverse entity schema ${schemaId} choice field ${fieldId} has no choiceSet or values`);
        }
        if (choiceSet && !(choiceSet in choiceSets)) {
          errors.push(`Dataverse entity schema ${schemaId} choice field ${fieldId} references unknown choice set ${choiceSet}`);
        }
      }
    }

    const usedForeignKeys = new Set<string>();
    for (const relation of schema.relationships ?? []) {
      const relationId = relation.id;
      if (!relationId) {
        errors.push(`Dataverse entity schema ${schemaId} relationship missing id`);
      } else if (relationshipIds.has(relationId)) {
        errors.push(`duplicate Dataverse relationship id ${relationId}`);
      } else {
        relationshipIds.add(relationId);
      }
      const targetId = relation.to;
      if (!(targetId in entitySchemas)) {
        errors.push(`Dataverse entity schema ${schemaId} relationship ${relationId} targets unknown entity schema ${targetId}`);
        continue;
      }
      const sourceField = relation.sourceField;
      const targetField = relation.targetField;
      const targetFields = schemaFields(entitySchemas[targetId]);
      if (!(sourceField in fields)) {
        errors.push(`Dataverse relationship ${relationId} source field ${schemaId}.${sourceField} does not exist`);
      } else {
        usedForeignKeys.add(sourceField);
        if (fields[sourceField].key !== "foreign") {
          errors.push(`Dataverse relationship ${relationId} source field ${schemaId}.${sourceField} is not marked foreign`);
        }
      }
      if (!(targetField in targetFields)) {
        errors.push(`Dataverse relationship ${relationId} target field ${targetId}.${targetField} does not exist`);
      } else if (targetFields[targetField].key !== "primary" && targetFields[targetField].key !== "alternate") {
        errors.push(`Dataverse relationship ${relationId} target field ${targetId}.${targetField} is not a primary or alternate key`);
      }
      if (sourceField in fields && targetField in targetFields) {
        const sourceType = fields[sourceField].type;
        const targetType = targetFields[targetField].type;
        const compatible = sourceType === targetType
          || (["lookup", "customer", "owner"].includes(sourceType) && targetType === "guid");
        if (!compatible) {
          errors.push(`Dataverse relationship ${relationId} field types do not match: ${fields[sourceField].type} vs ${targetFields[targetField].type}`);
        }
      }
      if (!["many-to-one", "one-to-many", "one-to-one", "many-to-many"].includes(relation.cardinality)) {
        errors.push(`Dataverse relationship ${relationId} has invalid cardinality ${relation.cardinality}`);
      }
    }

    const unusedForeignKeys = sortedDifference(foreignKeys, usedForeignKeys);
    for (const fieldId of unusedForeignKeys) {
      errors.push(`Dataverse entity schema ${schemaId} foreign key ${fieldId} has no relationship`);
    }
  }

  for (const tableId of Object.keys(tables)) {
    const mapped = mappedByComponent[tableId] ?? [];
    if (mapped.length !== 1) {
      errors.push(`Dataverse table component ${tableId} must map to exactly one entity schema, found ${mapped.length}`);
    }
  }

  for (const [schemaId, schema] of Object.entries(schemas)) {
    if (schema.kind === "message" && schema.component) {
      errors.push(`message schema ${schemaId} must not map directly to persistent component ${schema.component}`);
    }
  }

  const erdViews = (semantic.views ?? []).filter((view: Dict) => view.type === "dataverseErd");
  const requiredErds = erdViews.filter((view: Dict) => view.required);
  if (Object.keys(tables).length && requiredErds.length !== 1) {
    errors.push(`Dataverse-backed model must contain exactly one required dataverseErd view, found ${requiredErds.length}`);
  }
  if (requiredErds.length) {
    const actual = new Set<string>(requiredErds[0].schemas ?? []);
    const expected = new Set<string>(Object.keys(entitySchemas));
    const missing = sortedDifference(expected, actual);
    const extra = sortedDifference(actual, expected);
    if (missing.length) {
      errors.push(`required Dataverse ERD missing entity schemas: ${missing.join(", ")}`);
    }
    if (extra.length) {
      errors.push(`required Dataverse ERD includes non-entity or unknown schemas: ${extra.join(", ")}`);
    }
  }
}
