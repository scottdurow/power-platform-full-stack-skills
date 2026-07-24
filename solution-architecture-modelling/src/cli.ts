// Command-line entry point for the solution architecture modelling engine.
import fs from "node:fs";
import path from "node:path";
import { EOL } from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
import { pyStringify, type Dict } from "./core.js";
import { ID_PATTERN } from "./constants.js";
import { loadModel, readProfileDocument, writeYaml } from "./model.js";
import { validate } from "./validate.js";
import { recordOriginMap, lintReport, lintMarkdown, lintSarif } from "./lint.js";
import { usefulnessAssessment, usefulnessAssessmentMarkdown } from "./reports.js";
import { ensureSafeGenerationOutput, generate } from "./generate.js";
import { architectureBrowserPayload, BrowserModelValidationError } from "./browser.js";
import { impact, impactMarkdown } from "./impact.js";

const PROG = "solution-architecture";

interface FlagSpec {
  takesValue: boolean;
  choices?: string[];
  isInt?: boolean;
  default?: unknown;
}

interface CommandSpec {
  positionals: string[];
  flags: Record<string, FlagSpec>;
}

const COMMANDS: Record<string, CommandSpec> = {
  validate: { positionals: ["model_dir"], flags: {} },
  build: { positionals: ["model_dir"], flags: { "--out": { takesValue: true } } },
  compile: { positionals: ["model_dir"], flags: { "--out": { takesValue: true } } },
  generate: {
    positionals: ["model_dir"],
    flags: { "--out": { takesValue: true }, "--render-images": { takesValue: false } },
  },
  assess: {
    positionals: ["model_dir"],
    flags: {
      "--format": { takesValue: true, choices: ["text", "json"], default: "text" },
      "--out": { takesValue: true },
      "--strict": { takesValue: false },
    },
  },
  lint: {
    positionals: ["model_dir"],
    flags: {
      "--strict": { takesValue: false },
      "--format": { takesValue: true, choices: ["text", "json", "sarif"], default: "text" },
      "--out": { takesValue: true },
    },
  },
  impact: {
    positionals: ["model_dir", "target"],
    flags: { "--out": { takesValue: true } },
  },
};

class ArgparseError extends Error {
  constructor(public prog: string, public detail: string) {
    super(detail);
    this.name = "ArgparseError";
  }
}

class HelpRequested extends Error {
  constructor(public text: string) {
    super("help");
    this.name = "HelpRequested";
  }
}

interface ParsedArgs {
  command: string;
  modelDir: string;
  target?: string;
  out?: string;
  host?: string;
  port?: number;
  format?: string;
  strict?: boolean;
  renderImages?: boolean;
}

function flagKey(flag: string): string {
  return flag.replace(/^--/, "").replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function writeOut(text: string): void {
  process.stdout.write(text);
}

function writeErr(text: string): void {
  process.stderr.write(text);
}

// Mirror Python Path.write_text: translate "\n" to the platform line separator.
function writeTextEol(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  fs.writeFileSync(filePath, EOL === "\n" ? content : content.replace(/\n/g, EOL), "utf8");
}

function parseInteger(flag: string, value: string, prog: string): number {
  if (!/^[+-]?\d+$/.test(value)) {
    throw new ArgparseError(prog, `argument ${flag}: invalid int value: '${value}'`);
  }
  return Number.parseInt(value, 10);
}

export function parseArgs(argv: string[]): ParsedArgs {
  const commandNames = Object.keys(COMMANDS);
  if (argv.length === 0) {
    throw new ArgparseError(PROG, "the following arguments are required: command");
  }
  const command = argv[0];
  if (command === "-h" || command === "--help") {
    throw new HelpRequested(`usage: ${PROG} [-h] {${commandNames.join(",")}} ...\n`);
  }
  if (!(command in COMMANDS)) {
    const choices = commandNames.map((name) => `'${name}'`).join(", ");
    throw new ArgparseError(PROG, `argument command: invalid choice: '${command}' (choose from ${choices})`);
  }

  const spec = COMMANDS[command];
  const prog = `${PROG} ${command}`;
  const result: Record<string, unknown> = { command };
  for (const [flag, flagSpec] of Object.entries(spec.flags)) {
    if ("default" in flagSpec) result[flagKey(flag)] = flagSpec.default;
    else if (!flagSpec.takesValue) result[flagKey(flag)] = false;
  }

  const positionals: string[] = [];
  const unrecognized: string[] = [];
  let index = 1;
  while (index < argv.length) {
    const token = argv[index];
    if (token === "-h" || token === "--help") {
      throw new HelpRequested(`usage: ${prog} [-h] ${spec.positionals.join(" ")}\n`);
    }
    if (token.startsWith("--")) {
      let name = token;
      let inlineValue: string | undefined;
      const equals = token.indexOf("=");
      if (equals !== -1) {
        name = token.slice(0, equals);
        inlineValue = token.slice(equals + 1);
      }
      const flagSpec = spec.flags[name];
      if (!flagSpec) {
        unrecognized.push(token);
        index += 1;
        continue;
      }
      if (flagSpec.takesValue) {
        let value = inlineValue;
        if (value === undefined) {
          value = argv[index + 1];
          if (value === undefined || value.startsWith("--")) {
            throw new ArgparseError(prog, `argument ${name}: expected one argument`);
          }
          index += 1;
        }
        if (flagSpec.choices && !flagSpec.choices.includes(value)) {
          const choices = flagSpec.choices.map((choice) => `'${choice}'`).join(", ");
          throw new ArgparseError(prog, `argument ${name}: invalid choice: '${value}' (choose from ${choices})`);
        }
        result[flagKey(name)] = flagSpec.isInt ? parseInteger(name, value, prog) : value;
      } else {
        result[flagKey(name)] = true;
      }
      index += 1;
    } else {
      positionals.push(token);
      index += 1;
    }
  }

  if (positionals.length < spec.positionals.length) {
    const missing = spec.positionals.slice(positionals.length).join(", ");
    throw new ArgparseError(prog, `the following arguments are required: ${missing}`);
  }
  spec.positionals.forEach((name, position) => {
    const key = name === "model_dir" ? "modelDir" : name;
    result[key] = positionals[position];
  });

  const extras = positionals.slice(spec.positionals.length);
  const leftover = [...unrecognized, ...extras];
  if (leftover.length) {
    throw new ArgparseError(prog, `unrecognized arguments: ${leftover.join(" ")}`);
  }

  return result as unknown as ParsedArgs;
}

function runCommand(args: ParsedArgs): number {
  const { model: document, loadedDocs } = loadModel(args.modelDir);
  const semantic = document.semanticModel as Dict;
  const profileDocument = readProfileDocument(args.modelDir, semantic);
  const { errors, warnings } = validate(document, profileDocument, loadedDocs, args.modelDir);
  const origins = recordOriginMap(semantic, loadedDocs, args.modelDir);

  if (args.command === "lint") {
    const report = lintReport(semantic, errors, warnings, origins);
    let content: string;
    if (args.format === "json") content = pyStringify(report, 2) + "\n";
    else if (args.format === "sarif") content = pyStringify(lintSarif(report), 2) + "\n";
    else content = lintMarkdown(report);
    if (args.out) {
      writeTextEol(args.out, content);
      writeOut(`Wrote lint report to ${args.out}\n`);
    } else {
      writeOut(content);
    }
    return errors.length || (args.strict && warnings.length) ? 1 : 0;
  }

  if (args.command === "validate") {
    writeOut(`Validated ${semantic.name}\n`);
    writeOut(
      `Requirements: ${semantic.requirements.length} | Components: ${semantic.components.length} | ` +
        `Relationships: ${semantic.relationships.length} | Schemas: ${semantic.dataSchemas.length} | ` +
        `Choice sets: ${semantic.choiceSets.length} | Data flows: ${semantic.dataFlows.length} | ` +
        `Screens: ${semantic.uiScreens.length} | Views: ${semantic.views.length}\n`,
    );
    for (const warning of warnings) writeOut(`WARNING: ${warning}\n`);
    for (const error of errors) writeOut(`ERROR: ${error}\n`);
    if (errors.length) return 1;
    writeOut("Validation passed with 0 errors.\n");
    return 0;
  }

  if (errors.length) {
    for (const error of errors) writeOut(`ERROR: ${error}\n`);
    return 1;
  }

  if (args.command === "assess") {
    const result = usefulnessAssessment(document);
    const content =
      args.format === "json" ? pyStringify(result, 2) + "\n" : usefulnessAssessmentMarkdown(result);
    if (args.out) {
      writeTextEol(args.out, content);
      writeOut(`Wrote structural usefulness assessment to ${args.out}\n`);
    } else {
      writeOut(content);
    }
    return args.strict && result.status !== "strong-structural-baseline" ? 1 : 0;
  }

  if (args.command === "build") {
    const output = args.out || "semantic-model.yaml";
    writeYaml(output, document);
    writeOut(`Built ${output}\n`);
    return 0;
  }

  if (args.command === "compile") {
    // Emit ONLY the browser payload (model.json) that the model explorer loads — the lightweight
    // review-link path. Reserve `generate` for the full committed artifact pack (diagrams, reports,
    // manifest). The payload is byte-identical to the model.json `generate` writes.
    const target = (args.out as string) || "model.json";
    let outputFile = path.resolve(target);
    const looksLikeDir =
      /[\\/]$/.test(target) || (fs.existsSync(outputFile) && fs.statSync(outputFile).isDirectory());
    if (looksLikeDir) outputFile = path.join(outputFile, "model.json");
    const relToSource = path.relative(path.resolve(args.modelDir), outputFile);
    if (relToSource && !relToSource.startsWith("..") && !path.isAbsolute(relToSource)) {
      throw new Error(
        `Refusing to write the payload inside the model source directory (${args.modelDir}); it would be re-read as source. Choose an --out path outside it.`,
      );
    }
    let payload: Dict;
    try {
      payload = architectureBrowserPayload(document, profileDocument, loadedDocs, args.modelDir);
    } catch (error: any) {
      if (error instanceof BrowserModelValidationError) {
        writeOut(`ERROR: ${error.message}\n`);
        return 1;
      }
      throw error;
    }
    writeTextEol(outputFile, pyStringify(payload));
    writeOut(`Compiled model payload to ${outputFile}\n`);
    return 0;
  }

  if (args.command === "generate") {
    const output = args.out || "generated";
    ensureSafeGenerationOutput(args.modelDir, output);
    const manifest = generate(
      document,
      profileDocument,
      loadedDocs,
      args.modelDir,
      output,
      Boolean(args.renderImages),
    );
    writeOut(`Generated ${manifest.length} curated Mermaid view definitions in ${output}\n`);
    return 0;
  }

  // impact
  let result: Dict;
  try {
    result = impact(document, args.target as string);
  } catch (error: any) {
    if (error && error.isKeyError) {
      throw new Error(`Unknown impact target: ${error.message}`);
    }
    throw error;
  }
  if (args.out) {
    fs.mkdirSync(args.out, { recursive: true });
    if (!ID_PATTERN.test(args.target as string)) {
      throw new Error(`Unsafe impact target ID: ${args.target}`);
    }
    const outputDir = path.resolve(args.out);
    const jsonPath = path.resolve(outputDir, `impact-${args.target}.json`);
    const markdownPath = path.resolve(outputDir, `impact-${args.target}.md`);
    if (path.dirname(jsonPath) !== outputDir || path.dirname(markdownPath) !== outputDir) {
      throw new Error(`Impact output escaped requested directory: ${args.target}`);
    }
    writeTextEol(jsonPath, pyStringify(result, 2));
    writeTextEol(markdownPath, impactMarkdown(result));
    writeOut(`Wrote structural impact analysis to ${args.out}\n`);
  } else {
    writeOut(pyStringify(result, 2) + "\n");
  }
  return 0;
}

export function main(argv: string[]): number {
  let args: ParsedArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if (error instanceof HelpRequested) {
      writeOut(error.text);
      return 0;
    }
    if (error instanceof ArgparseError) {
      writeErr(`usage: ${error.prog}\n${error.prog}: error: ${error.detail}\n`);
      return 2;
    }
    throw error;
  }

  try {
    return runCommand(args);
  } catch (error: any) {
    writeErr(`ERROR: ${error?.message ?? String(error)}\n`);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv.slice(2));
}
