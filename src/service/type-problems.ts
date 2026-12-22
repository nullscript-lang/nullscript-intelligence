import * as ts from "typescript";
import { NullScriptService, virtualName } from "./language-service";
import { Span } from "./positions";
import { nullscriptWord } from "./wording";

export interface TypeProblem extends Span {
  severity: "error" | "warning";
  code: string;
  message: string;
  help: string;
}

type Rule = (
  quoted: string[],
  text: string,
) => Omit<TypeProblem, "start" | "length">;

const warning = (code: string, message: string, help: string) => ({
  severity: "warning" as const,
  code,
  message,
  help,
});
const error = (code: string, message: string, help: string) => ({
  severity: "error" as const,
  code,
  message,
  help,
});

const isLocal = (specifier: string) => specifier.startsWith(".");
const shown = (specifier: string) => specifier.replace(/\.js$/, ".ns");

const missingModule: Rule = ([name]) =>
  isLocal(name)
    ? warning(
        "missing-file",
        `There is no file '${shown(name)}'.`,
        "Check the path. It starts from the folder of this file.",
      )
    : warning(
        "missing-package",
        `The package '${name}' is not installed.`,
        `Run 'npm install ${name}'.`,
      );

const wrongCount: Rule = (_, text) => {
  const [wanted = "", given = ""] = text.match(/\d+(?:-\d+)?/g) ?? [];
  const values = wanted === "1" ? "1 value" : `${wanted.replace("-", " to ")} values`;
  return warning(
    "wrong-value-count",
    `This takes ${values}, but you give it ${given}.`,
    "Hover over the name to see what it takes.",
  );
};

const notNumber: Rule = () =>
  warning(
    "not-a-number",
    "Calculations need numbers, and this is something else.",
    "Convert it with 'Number(value)'.",
  );

const missingExport: Rule = ([module, name, similar]) =>
  error(
    "missing-export",
    `'${shown(module.replace(/"/g, ""))}' does not export '${name}'.`,
    similar
      ? `Did you mean '${similar}'?`
      : "Check the spelling, or put 'exporting' in front of it in that file.",
  );

const RULES: Record<number, Rule> = {
  2305: missingExport,
  2307: missingModule,
  2349: () =>
    warning(
      "not-a-function",
      "This is not a function, so it cannot be called.",
      "Hover over it to see what it is, or remove the parentheses.",
    ),
  2351: () =>
    warning(
      "not-a-class",
      "This is not a class, so 'anew' does not work with it.",
      "Call it without 'anew', or check the name.",
    ),
  2362: notNumber,
  2363: notNumber,
  2367: ([left, right]) =>
    warning(
      "never-equal",
      `These can never be equal: one is ${left}, the other is ${right}.`,
      "Convert one side, or compare with something else.",
    ),
  2551: ([name, , similar]) =>
    warning(
      "unknown-property",
      `This has no '${name}'.`,
      `Did you mean '${similar}'?`,
    ),
  2554: wrongCount,
  2555: wrongCount,
  2724: missingExport,
  2882: missingModule,
};

export function typeProblems(
  service: NullScriptService,
  file: string,
): TypeProblem[] {
  const { positions, problems } = service.open(file);
  if (problems.some(({ code }) => /syntax|bracket|unterminated/.test(code))) {
    return [];
  }
  return service.typescript
    .getSemanticDiagnostics(virtualName(file))
    .flatMap(({ code, messageText, start, length }) => {
      const rule = RULES[code];
      if (!rule || start === undefined) {
        return [];
      }
      const text = ts.flattenDiagnosticMessageText(messageText, "\n");
      const quoted = [...text.matchAll(/'([^']*)'/g)].map(([, value]) =>
        nullscriptWord(value),
      );
      return [
        {
          ...rule(quoted, text),
          ...positions.toSourceSpan({ start, length: length ?? 1 }),
        },
      ];
    });
}
