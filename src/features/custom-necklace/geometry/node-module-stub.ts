// Browser stand-in for Node's built-in "module". harfbuzzjs only imports it on its Node.js code path,
// but the bundler still has to resolve the import (see turbopack.resolveAlias in next.config.ts).
export function createRequire(): never {
  throw new Error("node:module is not available in the browser");
}
