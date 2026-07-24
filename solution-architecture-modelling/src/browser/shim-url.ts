// Browser shim for node:url. paths.ts is replaced wholesale in the browser build, and the
// CLI entrypoint is never bundled, so these are defensive stubs.
export function fileURLToPath(url: string): string {
  return String(url).replace(/^file:\/\//, "");
}

export function pathToFileURL(path: string): { href: string } {
  return { href: `file://${path}` };
}

export default { fileURLToPath, pathToFileURL };
