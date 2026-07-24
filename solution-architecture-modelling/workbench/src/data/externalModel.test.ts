import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseModelPayload } from "./externalModel";

const here = path.dirname(fileURLToPath(import.meta.url));
const preset = (key: string) =>
  JSON.parse(fs.readFileSync(path.join(here, "models", `${key}.json`), "utf-8"));

describe("parseModelPayload", () => {
  it("accepts a compiled preset payload (the shape generate writes to model.json)", () => {
    const payload = parseModelPayload(preset("tenant-repairs"));
    expect(typeof payload.model.id).toBe("string");
    expect(Array.isArray(payload.views)).toBe(true);
    expect(payload.views.length).toBeGreaterThan(0);
  });

  it("unwraps an ESM default export", () => {
    const payload = parseModelPayload({ default: preset("community-grants") });
    expect(typeof payload.model.id).toBe("string");
  });

  it("rejects values that are not a compiled payload", () => {
    expect(() => parseModelPayload({ hello: "world" })).toThrow(/payload/);
    expect(() => parseModelPayload(null)).toThrow();
    expect(() => parseModelPayload("nope")).toThrow();
    expect(() => parseModelPayload({ model: { id: "x" }, views: "not-an-array" })).toThrow();
    expect(() => parseModelPayload({ views: [] })).toThrow();
  });
});
