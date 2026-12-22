import { readFileSync } from "fs";

export interface Problem {
  severity: "error" | "warning";
  line: number;
  column: number;
  length: number;
  code: string;
  message: string;
  help: string;
}

export interface Inspection {
  code: string;
  mappings: number[];
  diagnostics: Problem[];
}

export type Compiler = (source: string) => Inspection;

interface CompilerExports {
  memory: { buffer: ArrayBuffer };
  allocate(length: number): number;
  release(pointer: number, length: number): void;
  inspect_source(pointer: number, length: number): bigint;
}

interface WebAssemblyModule {
  Module: new (bytes: Uint8Array) => object;
  Instance: new (module: object) => { exports: unknown };
}

declare const WebAssembly: WebAssemblyModule;

export function loadCompiler(file: string): Compiler {
  const module = new WebAssembly.Module(readFileSync(file));
  const { exports } = new WebAssembly.Instance(module);
  const { memory, allocate, release, inspect_source } =
    exports as CompilerExports;

  return (source) => {
    const input = Buffer.from(source, "utf8");
    const pointer = allocate(input.length);
    new Uint8Array(memory.buffer, pointer, input.length).set(input);
    const packed = BigInt.asUintN(64, inspect_source(pointer, input.length));
    release(pointer, input.length);

    const outputPointer = Number(packed >> BigInt(32));
    const outputLength = Number(packed & BigInt(0xffffffff));
    const output = Buffer.from(
      memory.buffer,
      outputPointer,
      outputLength,
    ).toString("utf8");
    release(outputPointer, outputLength);
    return JSON.parse(output);
  };
}
