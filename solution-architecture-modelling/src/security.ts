import { Dict, safe, esc } from "./core.js";
import { indexModel } from "./model.js";

const SECURITY_PRIVILEGES = ["create", "read", "write", "delete", "append", "appendTo", "assign", "share"];
const SECURITY_DEPTH_RANK: Record<string, number> = {
  none: 0,
  user: 1,
  businessUnit: 2,
  parentChildBusinessUnit: 3,
  organization: 4,
};

export function depthShort(depth: string | null | undefined): string {
  const labels: Record<string, string> = {
    none: "—",
    user: "User",
    businessUnit: "BU",
    parentChildBusinessUnit: "BU+Child",
    organization: "Org",
  };
  const key = depth || "none";
  return key in labels ? labels[key] : depth || "—";
}

function depthRank(depth: string | null | undefined): number {
  return SECURITY_DEPTH_RANK[depth ?? "none"] ?? 0;
}

export function securityModel(document: Dict): Dict {
  const semantic = document.semanticModel;
  const index = indexModel(semantic);
  const businessUnits = index.businessUnits;
  const roles = index.securityRoles;
  const teams = index.teams;
  const schemas = index.dataSchemas;

  const unitName = (unitId: string | null | undefined): string =>
    (unitId != null && unitId in businessUnits ? businessUnits[unitId].name : undefined) ?? unitId ?? "";
  const roleName = (roleId: string | null | undefined): string =>
    (roleId != null && roleId in roles ? roles[roleId].name : undefined) ?? roleId ?? "";
  const schemaName = (schemaId: string | null | undefined): string =>
    (schemaId != null && schemaId in schemas ? schemas[schemaId].name : undefined) ?? schemaId ?? "";
  const teamName = (teamId: string | null | undefined): string =>
    (teamId != null && teamId in teams ? teams[teamId].name : undefined) ?? teamId ?? "";

  const unitPath = (unitId: string | null | undefined): string[] => {
    const path: string[] = [];
    let cursor: any = unitId;
    let guard = 0;
    while (cursor && guard < 64) {
      path.push(cursor);
      cursor = cursor in businessUnits ? businessUnits[cursor].parent : undefined;
      guard += 1;
    }
    return path.reverse();
  };

  const hierarchy: Dict[] = [];
  for (const unit of Object.values(businessUnits)) {
    const parent = unit.parent;
    hierarchy.push({
      id: unit.id,
      name: unit.name,
      parent: parent ?? null,
      parentName: parent ? unitName(parent) : null,
      purpose: unit.purpose ?? "",
      entraGroup: unit.entraGroup ?? null,
      businessDomain: unit.businessDomain ?? null,
      isRoot: !parent,
      depth: Math.max(0, unitPath(unit.id).length - 1),
      path: unitPath(unit.id).map((item) => unitName(item)),
    });
  }
  hierarchy.sort((a, b) => a.depth - b.depth || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  const rolesOut: Dict[] = [];
  for (const role of Object.values(roles)) {
    const privileges: Dict[] = [];
    for (const privilege of role.tablePrivileges ?? []) {
      const entry: Dict = { schema: privilege.schema ?? null, schemaName: schemaName(privilege.schema) };
      for (const name of SECURITY_PRIVILEGES) entry[name] = privilege[name] ?? "none";
      privileges.push(entry);
    }
    rolesOut.push({ id: role.id, name: role.name, purpose: role.purpose ?? "", privileges });
  }

  const teamsOut: Dict[] = [];
  for (const team of Object.values(teams)) {
    const membership = team.membership ?? {};
    const assignments = (team.roleAssignments ?? []).map((item: Dict) => ({
      role: item.role ?? null,
      roleName: roleName(item.role),
      businessUnit: item.businessUnit ?? null,
      businessUnitName: unitName(item.businessUnit),
    }));
    teamsOut.push({
      id: team.id,
      name: team.name,
      purpose: team.purpose ?? "",
      teamType: team.teamType ?? null,
      membershipSource: membership.source ?? null,
      entraGroup: membership.entraGroup ?? null,
      businessDomain: membership.businessDomain ?? null,
      assignments,
    });
  }

  const ownership: Dict[] = [];
  for (const schema of Object.values(schemas)) {
    if (schema.ownershipType || schema.owningBusinessUnit || schema.owningTeam) {
      ownership.push({
        schema: schema.id,
        schemaName: schema.name ?? null,
        table: schema.dataverse?.logicalName ?? null,
        ownershipType: schema.ownershipType ?? null,
        owningBusinessUnit: schema.owningBusinessUnit ?? null,
        owningBusinessUnitName: schema.owningBusinessUnit ? unitName(schema.owningBusinessUnit) : null,
        owningTeam: schema.owningTeam ?? null,
        owningTeamName: schema.owningTeam ? teamName(schema.owningTeam) : null,
      });
    }
  }

  const accessMatrix: Dict[] = [];
  const readScope = new Map<any, Set<string>>();
  for (const team of Object.values(teams)) {
    const assigned = (team.roleAssignments ?? [])
      .map((item: Dict) => (item.role != null && item.role in roles ? roles[item.role] : undefined))
      .filter((role: Dict | undefined) => role);
    const scopedUnits = [
      ...new Set((team.roleAssignments ?? []).map((item: Dict) => unitName(item.businessUnit))),
    ].sort();
    const perSchema: Record<string, Record<string, string>> = {};
    for (const role of assigned) {
      for (const privilege of role.tablePrivileges ?? []) {
        const schemaId = privilege.schema;
        if (!(schemaId in perSchema)) {
          perSchema[schemaId] = Object.fromEntries(SECURITY_PRIVILEGES.map((name) => [name, "none"]));
        }
        const current = perSchema[schemaId];
        for (const name of SECURITY_PRIVILEGES) {
          if (depthRank(privilege[name] ?? "none") > depthRank(current[name])) {
            current[name] = privilege[name] ?? "none";
          }
        }
      }
    }
    for (const item of team.roleAssignments ?? []) {
      const role = item.role != null && item.role in roles ? roles[item.role] : {};
      for (const privilege of role.tablePrivileges ?? []) {
        if ((privilege.read ?? "none") !== "none") {
          if (!readScope.has(item.businessUnit)) readScope.set(item.businessUnit, new Set());
          readScope.get(item.businessUnit)!.add(privilege.schema);
        }
      }
    }
    const rows = Object.entries(perSchema)
      .map(([schemaId, privs]) => ({ schema: schemaId, schemaName: schemaName(schemaId), ...privs }))
      .sort((a, b) => (a.schemaName < b.schemaName ? -1 : a.schemaName > b.schemaName ? 1 : 0));
    accessMatrix.push({ team: team.id, teamName: team.name, businessUnits: scopedUnits, tables: rows });
  }

  const findings: Dict[] = [];
  for (const team of Object.values(teams)) {
    if ((team.membership ?? {}).source !== "entraGroup") {
      findings.push({
        severity: "recommendation",
        subject: team.id,
        message: `Team '${team.name}' is not backed by a Microsoft Entra ID group. Prefer Entra group teams so membership governs record access.`,
      });
    }
  }
  for (const schema of Object.values(schemas)) {
    const owningUnit = schema.owningBusinessUnit;
    if (owningUnit && !(readScope.get(owningUnit) ?? new Set<string>()).has(schema.id)) {
      findings.push({
        severity: "gap",
        subject: schema.id,
        message: `Records of '${schema.name}' are owned in business unit '${unitName(owningUnit)}' but no team carries a role with read access scoped to that unit.`,
      });
    }
  }

  return {
    hierarchy,
    roles: rolesOut,
    teams: teamsOut,
    ownership,
    accessMatrix,
    findings,
    counts: {
      businessUnits: Object.keys(businessUnits).length,
      roles: Object.keys(roles).length,
      teams: Object.keys(teams).length,
      ownedTables: ownership.length,
    },
  };
}

export function securityModelMarkdown(result: Dict): string {
  const counts = result.counts ?? {};
  const lines: string[] = [
    "# Dataverse security model",
    "",
    "Derived from the modelled business units, security roles, teams, and record ownership. It favours " +
      "modern business-unit security, where a record's owning business unit governs access independent of the " +
      "owner's business unit, and Microsoft Entra ID group teams that carry business-unit-scoped roles, so team " +
      "membership governs record access.",
    "",
    `Business units: ${counts.businessUnits ?? 0} · Security roles: ${counts.roles ?? 0} · ` +
      `Teams: ${counts.teams ?? 0} · Owned tables: ${counts.ownedTables ?? 0}`,
    "",
  ];

  const hierarchy = result.hierarchy ?? [];
  if (hierarchy.length) {
    lines.push("## Business unit hierarchy", "");
    for (const unit of hierarchy) {
      const indent = "  ".repeat(unit.depth ?? 0);
      const group = unit.entraGroup ? ` · Entra group \`${unit.entraGroup}\`` : "";
      const root = unit.isRoot ? " (root)" : "";
      lines.push(`${indent}- **${unit.name}**${root}${group} — ${unit.purpose ?? ""}`);
    }
    lines.push("", "```mermaid", "flowchart TD");
    for (const unit of hierarchy) {
      lines.push(`  ${safe(unit.id)}["${esc(unit.name)}"]`);
    }
    for (const unit of hierarchy) {
      if (unit.parent) {
        lines.push(`  ${safe(unit.parent)} --> ${safe(unit.id)}`);
      }
    }
    lines.push("```", "");
  }

  const teams = result.teams ?? [];
  if (teams.length) {
    lines.push(
      "## Teams, roles, and business-unit scope",
      "",
      "| Team | Membership | Type | Role → business unit |",
      "| --- | --- | --- | --- |",
    );
    for (const team of teams) {
      const member = team.entraGroup
        ? `Entra group \`${team.entraGroup}\``
        : team.membershipSource || "manual";
      const assignments =
        (team.assignments ?? [])
          .map((item: Dict) => `${item.roleName} → ${item.businessUnitName}`)
          .join("<br>") || "—";
      lines.push(`| ${team.name} | ${member} | ${team.teamType ?? ""} | ${assignments} |`);
    }
    lines.push("");
  }

  const roles = result.roles ?? [];
  if (roles.length) {
    lines.push(
      "## Security role privilege depths",
      "",
      "Depths: User, BU (business unit), BU+Child (parent:child business unit), Org (organization).",
      "",
    );
    for (const role of roles) {
      lines.push(
        `### ${role.name}`,
        "",
        role.purpose ?? "",
        "",
        "| Table | Create | Read | Write | Delete | Append | Append To | Assign | Share |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      );
      for (const privilege of role.privileges ?? []) {
        lines.push(
          `| ${privilege.schemaName} | ${depthShort(privilege.create)} | ${depthShort(privilege.read)} | ` +
            `${depthShort(privilege.write)} | ${depthShort(privilege.delete)} | ${depthShort(privilege.append)} | ` +
            `${depthShort(privilege.appendTo)} | ${depthShort(privilege.assign)} | ${depthShort(privilege.share)} |`,
        );
      }
      lines.push("");
    }
  }

  const ownership = result.ownership ?? [];
  if (ownership.length) {
    lines.push(
      "## Record ownership",
      "",
      "| Table | Ownership | Owning business unit | Owning team |",
      "| --- | --- | --- | --- |",
    );
    for (const entry of ownership) {
      lines.push(
        `| ${entry.schemaName} | ${entry.ownershipType || "—"} | ` +
          `${entry.owningBusinessUnitName || "—"} | ${entry.owningTeamName || "—"} |`,
      );
    }
    lines.push("");
  }

  const matrix = (result.accessMatrix ?? []).filter((entry: Dict) => entry.tables && entry.tables.length);
  if (matrix.length) {
    lines.push(
      "## Effective team access",
      "",
      "Highest privilege depth each team receives per table through its assigned roles.",
      "",
    );
    for (const entry of matrix) {
      const scope = (entry.businessUnits ?? []).join(", ") || "—";
      lines.push(
        `### ${entry.teamName}`,
        "",
        `Scoped to: ${scope}`,
        "",
        "| Table | Create | Read | Write | Delete | Append | Append To | Assign | Share |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      );
      for (const row of entry.tables) {
        lines.push(
          `| ${row.schemaName} | ${depthShort(row.create)} | ${depthShort(row.read)} | ` +
            `${depthShort(row.write)} | ${depthShort(row.delete)} | ${depthShort(row.append)} | ` +
            `${depthShort(row.appendTo)} | ${depthShort(row.assign)} | ${depthShort(row.share)} |`,
        );
      }
      lines.push("");
    }
  }

  const findings = result.findings ?? [];
  lines.push("## Derived findings", "");
  if (findings.length) {
    for (const finding of findings) {
      lines.push(`- **${finding.severity}** — ${finding.message}`);
    }
  } else {
    lines.push(
      "- No gaps or deviations detected. Every owned table has a team carrying a read-scoped role in its owning business unit, and all teams are Entra ID group teams.",
    );
  }
  lines.push("");
  return lines.join("\n") + "\n";
}
