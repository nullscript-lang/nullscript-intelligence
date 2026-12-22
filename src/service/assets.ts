import * as path from "path";

export interface Assets {
  compiler: string;
  libraries: string;
  nodeTypes: string;
  undiciTypes: string;
}

export function bundledAssets(root: string): Assets {
  const file = (...parts: string[]) => path.join(root, "dist", ...parts);
  return {
    compiler: file("compiler", "nullscript.wasm"),
    libraries: file("lib"),
    nodeTypes: file("types", "node", "index.d.ts"),
    undiciTypes: file("types", "undici-types"),
  };
}
