// Browser shim for node:crypto, covering only what the compile pipeline uses:
// crypto.createHash("sha256").update(text, "utf8").digest("hex").
import { sha256Hex } from "./sha256.js";

class Sha256Hash {
  private buffer = "";
  update(content: string, _encoding?: string): this {
    this.buffer += content;
    return this;
  }
  digest(_encoding: string): string {
    return sha256Hex(this.buffer);
  }
}

export function createHash(algorithm: string): Sha256Hash {
  if (algorithm !== "sha256") {
    throw new Error(`browser crypto shim only supports sha256, not ${algorithm}`);
  }
  return new Sha256Hash();
}

export default { createHash };
