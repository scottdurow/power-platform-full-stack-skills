// Generation pipeline (transactional emit) for the solution architecture modelling engine.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { EOL } from "node:os";
import { Dict, canonicalDigest, toolVersion, pyStringify } from "./core.js";
import { GENERATED_TABLE_MARKDOWN_HEADER } from "./constants.js";
import { writeYaml, type LoadedDoc } from "./model.js";
import { validate } from "./validate.js";
import { recordOriginMap, lintReport, lintMarkdown } from "./lint.js";
import {
  traceability,
  traceabilityMarkdown,
  raciMatrix,
  raciMatrixMarkdown,
  planSummary,
  planSummaryMarkdown,
  technologyInventory,
  technologyInventoryMarkdown,
  dataDictionary,
  dataDictionaryMarkdown,
  uiTraceability,
  uiTraceabilityMarkdown,
  reviewReadiness,
  reviewReadinessMarkdown,
  verificationPlan,
  verificationPlanMarkdown,
  usabilityPlan,
  usabilityPlanMarkdown,
  implementationPlan,
  implementationPlanMarkdown,
  usefulnessAssessment,
  usefulnessAssessmentMarkdown,
  logicDeterminismInventory,
  logicDeterminismInventoryMarkdown,
} from "./reports.js";
import { architectureBrowserPayload, BrowserModelValidationError } from "./browser.js";
import { resolve, renderMermaid, markdownFor, renderImage } from "./mermaid.js";
import { securityModel, securityModelMarkdown } from "./security.js";

function toEol(content: string): string {
  return EOL === "\n" ? content : content.replace(/\n/g, EOL);
}

function relPosix(from: string, to: string): string {
  return path.relative(from, to).split(path.sep).join("/");
}

function sha256File(filePath: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

// Python str.title(): each maximal run of letters is titlecased (first upper, rest lower),
// non-letters reset the word boundary.
function pyTitle(value: string): string {
  let result = "";
  let previousCased = false;
  for (const ch of value) {
    if (/[A-Za-z]/.test(ch)) {
      result += previousCased ? ch.toLowerCase() : ch.toUpperCase();
      previousCased = true;
    } else {
      result += ch;
      previousCased = false;
    }
  }
  return result;
}

function isStrictAncestor(ancestor: string, descendant: string): boolean {
  const rel = path.relative(ancestor, descendant);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

// Python truthiness: an empty list/dict/string is falsy, unlike JavaScript where [] and {} are truthy.
function pyTruthy(value: any): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") return Object.keys(value).length > 0;
  return Boolean(value);
}

export function ensureSafeGenerationOutput(modelDir: string, outputDir: string): void {
  const modelRoot = path.resolve(modelDir);
  const outputRoot = path.resolve(outputDir);
  if (
    outputRoot === modelRoot ||
    isStrictAncestor(outputRoot, modelRoot) ||
    isStrictAncestor(modelRoot, outputRoot)
  ) {
    throw new Error(
      `Generation output ${outputRoot} must not overlap canonical model source ${modelRoot}`,
    );
  }
}

export type GenerateDeps = { renderMermaid: typeof renderMermaid };

export function generateIntoDirectory(
  document: Dict,
  profileDocument: Dict,
  loadedDocs: LoadedDoc[],
  modelDir: string,
  outputDir: string,
  renderImages: boolean,
  report: Dict,
  deps: GenerateDeps = { renderMermaid },
): Dict[] {
  ensureSafeGenerationOutput(modelDir, outputDir);
  const semantic = document.semanticModel;
  const profile = profileDocument.profile;
  const emittedFiles = new Set<string>();

  const emitText = (filePath: string, content: string): void => {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, toEol(content), "utf-8");
    emittedFiles.add(filePath);
  };

  const semanticPath = path.join(outputDir, "semantic-model.yaml");
  writeYaml(semanticPath, document);
  emittedFiles.add(semanticPath);
  emitText(path.join(outputDir, "lint-report.json"), pyStringify(report, 2));
  emitText(path.join(outputDir, "lint-report.md"), lintMarkdown(report));
  for (const directory of ["views", "mermaid", "markdown", "svg", "png"]) {
    const dir = path.join(outputDir, directory);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  for (const directory of ["views", "mermaid", "markdown"]) {
    fs.mkdirSync(path.join(outputDir, directory), { recursive: true });
  }
  const trace = traceability(document);
  emitText(path.join(outputDir, "traceability.json"), pyStringify(trace, 2));
  emitText(path.join(outputDir, "traceability.md"), GENERATED_TABLE_MARKDOWN_HEADER + traceabilityMarkdown(trace));
  const raci = raciMatrix(trace);
  const plan = planSummary(document);
  const tech = technologyInventory(document);
  const data = dataDictionary(document);
  const ui = uiTraceability(document);
  const review = reviewReadiness(document);
  const verification = verificationPlan(document);
  const usability = usabilityPlan(document);
  const implementation = implementationPlan(document);
  const usefulness = usefulnessAssessment(document);
  const logic = logicDeterminismInventory(document);
  const browserPayload = architectureBrowserPayload(document, profileDocument, loadedDocs, modelDir);
  emitText(path.join(outputDir, "model.json"), pyStringify(browserPayload));
  const reports: Array<[string, Dict, string]> = [
    ["plan-summary", plan, planSummaryMarkdown(plan)],
    ["raci-matrix", raci, raciMatrixMarkdown(raci)],
    ["review-dashboard", review, reviewReadinessMarkdown(review)],
    ["usefulness-assessment", usefulness, usefulnessAssessmentMarkdown(usefulness)],
    ["implementation-plan", implementation, implementationPlanMarkdown(implementation)],
    ["verification-plan", verification, verificationPlanMarkdown(verification)],
    ["usability-test-plan", usability, usabilityPlanMarkdown(usability)],
    ["technology-inventory", tech, technologyInventoryMarkdown(tech)],
    ["logic-determinism", logic, logicDeterminismInventoryMarkdown(logic)],
    ["data-dictionary", data, dataDictionaryMarkdown(data)],
    ["ui-traceability", ui, uiTraceabilityMarkdown(ui)],
  ];
  if (pyTruthy(semantic.businessUnits) || pyTruthy(semantic.securityRoles) || pyTruthy(semantic.teams)) {
    const security = securityModel(document);
    reports.push(["security-model", security, securityModelMarkdown(security)]);
  }
  for (const [name, value, markdown] of reports) {
    emitText(path.join(outputDir, `${name}.json`), pyStringify(value, 2));
    emitText(path.join(outputDir, `${name}.md`), GENERATED_TABLE_MARKDOWN_HEADER + markdown);
  }
  const manifest: Dict[] = [];
  const indexLines: string[] = [
    `# ${semantic.name} architecture`,
    "",
    "Canonical YAML compiled into planning, review, build, verification, UI, data, and Mermaid artifacts.",
    "",
    "## Start review here",
    "",
    "- [Planning review dashboard](review-dashboard.md)",
    "- [Structural usefulness assessment](usefulness-assessment.md)",
    "- [Plan summary](plan-summary.md)",
    "- [RACI matrix](raci-matrix.md)",
    "- [Prototype usability test plan](usability-test-plan.md)",
    "- [Verification plan](verification-plan.md)",
    "- [Coding-agent implementation handoff](implementation-plan.md)",
    "- [Full solution traceability](traceability.md)",
    "- [Technology inventory and rationale](technology-inventory.md)",
    "- [Deterministic and probabilistic logic](logic-determinism.md)",
    "- [Data dictionary and flows](data-dictionary.md)",
    "- [UI and storyboard traceability](ui-traceability.md)",
    "- [Model lint report](lint-report.md)",
    "",
    "## Diagrams",
    "",
  ];
  for (const view of semantic.views) {
    const resolved = resolve(view, semantic);
    const viewJson = path.join(outputDir, "views", `${view.id}.view.json`);
    emitText(viewJson, pyStringify(resolved, 2));
    const outputs: string[] = [relPosix(outputDir, viewJson)];
    for (const [outputName, mermaid] of deps.renderMermaid(resolved, profile)) {
      const mermaidPath = path.join(outputDir, "mermaid", `${outputName}.mmd`);
      const markdownPath = path.join(outputDir, "markdown", `${outputName}.md`);
      emitText(mermaidPath, mermaid);
      const title = outputName === view.id ? resolved.name : pyTitle(outputName.replace(/-/g, " "));
      emitText(markdownPath, markdownFor(title, resolved.purpose, mermaid));
      outputs.push(relPosix(outputDir, mermaidPath), relPosix(outputDir, markdownPath));
      indexLines.push(`## [${title}](markdown/${outputName}.md)`, "", resolved.purpose, "");
      if (renderImages) {
        for (const extension of ["svg", "png"]) {
          const imagePath = path.join(outputDir, extension, `${outputName}.${extension}`);
          fs.mkdirSync(path.dirname(imagePath), { recursive: true });
          renderImage(mermaidPath, imagePath);
          emittedFiles.add(imagePath);
          outputs.push(relPosix(outputDir, imagePath));
        }
      }
    }
    manifest.push({ view: view.id, kind: view.type, ir: relPosix(outputDir, viewJson), outputs });
  }
  if (pyTruthy(semantic.businessUnits) || pyTruthy(semantic.securityRoles) || pyTruthy(semantic.teams)) {
    const lintAnchor = "- [Model lint report](lint-report.md)";
    const anchorIndex = indexLines.indexOf(lintAnchor);
    if (anchorIndex !== -1) {
      indexLines.splice(anchorIndex, 0, "- [Dataverse security model](security-model.md)");
    }
  }
  emitText(path.join(outputDir, "index.md"), indexLines.join("\n"));

  const managedFiles = [...emittedFiles].sort((a, b) => {
    const ka = process.platform === "win32" ? a.toLowerCase() : a;
    const kb = process.platform === "win32" ? b.toLowerCase() : b;
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  const manifestDocument: Dict = {
    formatVersion: 2,
    tool: { name: "solution-architecture-modelling", version: toolVersion() },
    source: {
      model: semantic.id,
      schemaVersion: semantic.schemaVersion ?? null,
      profile: semantic.profile ?? {},
      canonicalSha256: canonicalDigest(document),
      profileSha256: canonicalDigest(profileDocument),
      prototypeSha256: browserPayload.model.prototypeSha256,
      browserRevisionSha256: browserPayload.model.browserRevisionSha256,
      generationInputSha256: canonicalDigest({
        model: document,
        profile: profileDocument,
        prototypes: browserPayload.model.prototypeSha256,
        toolVersion: toolVersion(),
      }),
      reviewStatus: (semantic.provenance ?? {}).reviewStatus ?? null,
      reviewedAt: (semantic.provenance ?? {}).reviewedAt ?? null,
    },
    files: managedFiles.map((filePath) => ({
      path: relPosix(outputDir, filePath),
      sha256: sha256File(filePath),
    })),
    views: manifest,
  };
  fs.writeFileSync(path.join(outputDir, "diagram-manifest.json"), toEol(pyStringify(manifestDocument, 2)), "utf-8");
  return manifest;
}

export function generate(
  document: Dict,
  profileDocument: Dict,
  loadedDocs: LoadedDoc[],
  modelDir: string,
  outputDir: string,
  renderImages: boolean,
  deps: GenerateDeps = { renderMermaid },
): Dict[] {
  ensureSafeGenerationOutput(modelDir, outputDir);
  const finalOutput = path.resolve(outputDir);
  const parent = path.dirname(finalOutput);
  fs.mkdirSync(parent, { recursive: true });
  const staging = fs.mkdtempSync(path.join(parent, `.${path.basename(finalOutput)}.staging-`));
  const backup = path.join(parent, `.${path.basename(finalOutput)}.backup`);
  const semantic = document.semanticModel;
  try {
    const { errors, warnings } = validate(document, profileDocument, loadedDocs, modelDir);
    if (errors.length) {
      throw new BrowserModelValidationError(errors);
    }
    const origins = recordOriginMap(semantic, loadedDocs, modelDir);
    const report = lintReport(semantic, errors, warnings, origins);
    const manifest = generateIntoDirectory(
      document,
      profileDocument,
      loadedDocs,
      modelDir,
      staging,
      renderImages,
      report,
      deps,
    );
    if (fs.existsSync(finalOutput)) {
      for (const supplemental of fs.readdirSync(finalOutput)) {
        if (
          /^impact-.*\.json$/.test(supplemental) ||
          /^impact-.*\.md$/.test(supplemental) ||
          supplemental === "model-lint.sarif"
        ) {
          fs.copyFileSync(path.join(finalOutput, supplemental), path.join(staging, supplemental));
        }
      }
    }
    if (fs.existsSync(backup)) {
      fs.rmSync(backup, { recursive: true, force: true });
    }
    if (fs.existsSync(finalOutput)) {
      fs.renameSync(finalOutput, backup);
    }
    try {
      fs.renameSync(staging, finalOutput);
    } catch (renameError: any) {
      if (renameError?.code === "EPERM" || renameError?.code === "EACCES" || renameError?.code === "EXDEV") {
        try {
          fs.cpSync(staging, finalOutput, { recursive: true });
        } catch (copyError) {
          if (fs.existsSync(finalOutput)) {
            fs.rmSync(finalOutput, { recursive: true, force: true });
          }
          if (fs.existsSync(backup)) {
            fs.renameSync(backup, finalOutput);
          }
          throw copyError;
        }
      } else {
        if (fs.existsSync(backup) && !fs.existsSync(finalOutput)) {
          fs.renameSync(backup, finalOutput);
        }
        throw renameError;
      }
    }
    if (fs.existsSync(backup)) {
      fs.rmSync(backup, { recursive: true, force: true });
    }
    return manifest;
  } finally {
    if (fs.existsSync(staging)) {
      fs.rmSync(staging, { recursive: true, force: true });
    }
  }
}
