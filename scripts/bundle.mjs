import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const root = path.join(import.meta.dirname, "..");
const output = path.join(root, "dist");
const modules = path.join(root, "node_modules");

rmSync(output, { recursive: true, force: true });
await build({
  entryPoints: [path.join(root, "src/extension.ts")],
  outfile: path.join(output, "extension.js"),
  bundle: true,
  minify: true,
  platform: "node",
  target: "node16",
  external: ["vscode"],
  logLevel: "warning",
});

const libraries = path.join(modules, "typescript/lib");
mkdirSync(path.join(output, "lib"));
for (const file of readdirSync(libraries)) {
  if (/^lib\..*d\.ts$/.test(file)) {
    cpSync(path.join(libraries, file), path.join(output, "lib", file));
  }
}
for (const file of ["LICENSE.txt", "ThirdPartyNoticeText.txt"]) {
  cpSync(path.join(modules, "typescript", file), path.join(output, "lib", file));
}
const declarationsOnly = (source) =>
  !path.extname(source) || /\.d\.ts$|package\.json$|LICENSE$/.test(source);
for (const [name, folder] of [
  ["@types/node", "node"],
  ["undici-types", "undici-types"],
]) {
  cpSync(path.join(modules, name), path.join(output, "types", folder), {
    recursive: true,
    filter: declarationsOnly,
  });
}
cpSync(path.join(root, "compiler"), path.join(output, "compiler"), {
  recursive: true,
});
