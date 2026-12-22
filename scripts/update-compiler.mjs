import { execFileSync } from "node:child_process";
import { copyFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const compiler = path.resolve(process.argv[2] ?? path.join(root, "../nullscript"));
const options = { cwd: compiler, encoding: "utf8" };

execFileSync("npm", ["run", "build:wasm"], {
  ...options,
  stdio: "inherit",
  shell: process.platform === "win32",
});
copyFileSync(
  path.join(compiler, "target/wasm32-unknown-unknown/wasm/nullscript.wasm"),
  path.join(root, "compiler/nullscript.wasm"),
);
writeFileSync(
  path.join(root, "test/fixtures/keywords.json"),
  execFileSync(
    "cargo",
    ["run", "--quiet", "--", "keywords", "--format", "json"],
    options,
  ),
);
