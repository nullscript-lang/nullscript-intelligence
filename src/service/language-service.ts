import * as path from "path";
import * as ts from "typescript";
import { Assets } from "./assets";
import { Compiler, loadCompiler, Problem } from "./compiler";
import { PositionMap } from "./positions";

const SUFFIX = ".js";

interface VirtualFile {
  version: string;
  source: string;
  code: string;
  problems: Problem[];
  positions: PositionMap;
}

export interface SourceReader {
  version(file: string): string | undefined;
  text(file: string): string | undefined;
}

const diskReader: SourceReader = {
  version: (file) => ts.sys.getModifiedTime?.(file)?.getTime().toString(),
  text: (file) => ts.sys.readFile(file),
};

export function isNullScript(file: string): boolean {
  return file.endsWith(".ns");
}

export function virtualName(file: string): string {
  return file.replace(/\\/g, "/") + SUFFIX;
}

export function realName(file: string): string {
  return file.endsWith(`.ns${SUFFIX}`) ? file.slice(0, -SUFFIX.length) : file;
}

export class NullScriptService {
  readonly typescript: ts.LanguageService;
  private readonly compile: Compiler;
  private readonly files = new Map<string, VirtualFile>();
  private roots: string[] = [];

  constructor(
    private readonly assets: Assets,
    private readonly reader: SourceReader = diskReader,
  ) {
    this.compile = loadCompiler(assets.compiler);
    this.typescript = ts.createLanguageService(this.host());
  }

  open(file: string): VirtualFile {
    const root = virtualName(file);
    const hasOwnTypes = ts.findConfigFile(
      path.dirname(file),
      (name) => ts.sys.fileExists(name),
      "node_modules/@types/node/package.json",
    );
    const nodeTypes = hasOwnTypes
      ? path.join(path.dirname(hasOwnTypes), "index.d.ts")
      : this.assets.nodeTypes;
    this.roots = [root, nodeTypes];
    const opened = this.file(root);
    if (!opened) {
      throw new Error(`${file} cannot be read`);
    }
    return opened;
  }

  file(name: string): VirtualFile | undefined {
    const real = realName(name);
    if (real === name) {
      return undefined;
    }
    const version =
      this.reader.version(real) ?? diskReader.version(real) ?? "missing";
    const known = this.files.get(real);
    if (known?.version === version) {
      return known;
    }
    const source = this.reader.text(real) ?? diskReader.text(real);
    if (source === undefined) {
      this.files.delete(real);
      return undefined;
    }
    const { code, mappings, diagnostics } = this.compile(source);
    const file = {
      version,
      source,
      code,
      problems: diagnostics,
      positions: new PositionMap(source, code, mappings),
    };
    this.files.set(real, file);
    return file;
  }

  private exists(name: string): boolean {
    const real = realName(name);
    return real === name
      ? ts.sys.fileExists(name)
      : this.reader.version(real) !== undefined || ts.sys.fileExists(real);
  }

  private host(): ts.LanguageServiceHost {
    const options: ts.CompilerOptions = {
      allowJs: true,
      checkJs: true,
      strict: true,
      noImplicitAny: false,
      noEmit: true,
      skipLibCheck: true,
      noUncheckedSideEffectImports: true,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      moduleDetection: ts.ModuleDetectionKind.Force,
      jsx: ts.JsxEmit.Preserve,
      maxNodeModuleJsDepth: 1,
      types: [],
    };
    const resolved = (file: string): ts.ResolvedModuleWithFailedLookupLocations => ({
      resolvedModule: {
        resolvedFileName: file,
        extension: ts.Extension.Js,
        isExternalLibraryImport: false,
      },
    });
    const resolve = (specifier: string, importer: string) => {
      if (/^\.\.?\//.test(specifier) && /\.(js|ns)$/.test(specifier)) {
        const stem = specifier.replace(/\.(js|ns)$/, "");
        const target = virtualName(
          path.join(path.dirname(importer), `${stem}.ns`),
        );
        if (this.exists(target)) {
          return resolved(target);
        }
      }
      if (specifier === "undici-types") {
        const file = path.join(this.assets.undiciTypes, "index.d.ts");
        return {
          resolvedModule: {
            resolvedFileName: file,
            extension: ts.Extension.Dts,
            isExternalLibraryImport: true,
          },
        };
      }
      return ts.resolveModuleName(specifier, importer, options, ts.sys);
    };
    return {
      getCompilationSettings: () => options,
      getScriptFileNames: () => this.roots,
      getScriptVersion: (name) => this.file(name)?.version ?? "1",
      getScriptSnapshot: (name) => {
        const text = this.file(name)?.code ?? ts.sys.readFile(name);
        return text === undefined
          ? undefined
          : ts.ScriptSnapshot.fromString(text);
      },
      getCurrentDirectory: () => path.dirname(this.roots[0] ?? process.cwd()),
      getDefaultLibFileName: () =>
        path.join(this.assets.libraries, "lib.esnext.full.d.ts"),
      fileExists: (name) => this.exists(name),
      readFile: (name) => this.file(name)?.code ?? ts.sys.readFile(name),
      directoryExists: ts.sys.directoryExists,
      getDirectories: ts.sys.getDirectories,
      resolveModuleNameLiterals: (literals, importer) =>
        literals.map((literal) => resolve(literal.text, importer)),
    };
  }
}
