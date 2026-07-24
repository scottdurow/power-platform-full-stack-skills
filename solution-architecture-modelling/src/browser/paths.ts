// Browser replacement for src/paths.ts. Instead of locating package assets on disk, the
// browser build seeds these virtual paths into the vfs (see studio-entry.ts). The values
// only need to be stable, unique virtual locations.
export const ROOT = "/engine";
export const SCHEMA_PATH = "/engine/semantic-model.schema.json";
export const PACKAGE_JSON_PATH = "/engine/package.json";
