// Browser shim for node:os. The compile pipeline only reads EOL (used by writeYaml,
// which is never called on the read/compile path). Newline keeps digests stable.
export const EOL = "\n";
export default { EOL };
