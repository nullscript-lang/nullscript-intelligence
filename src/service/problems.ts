import { NullScriptService } from "./language-service";
import { TypeProblem, typeProblems } from "./type-problems";

export function problemsIn(
  service: NullScriptService,
  file: string,
  checksTypes: boolean,
): TypeProblem[] {
  const { source, problems } = service.open(file);
  const lines = source.split("\n");
  const starts = [0];
  for (const line of lines) {
    starts.push(starts[starts.length - 1] + line.length + 1);
  }
  const found = problems.map(
    ({ line, column, length, severity, code, message, help }) => ({
      start: starts[line - 1] + column - 1,
      length,
      severity,
      code,
      message,
      help,
    }),
  );
  const types = checksTypes ? typeProblems(service, file) : [];
  return [
    ...found,
    ...types.filter(
      ({ start }) =>
        !found.some(
          (problem) => problem.start === start && problem.severity === "error",
        ),
    ),
  ];
}

export function replacementFor(message: string): string | undefined {
  const [, similar] = /Did you mean '([^']+)'\?/.exec(message) ?? [];
  const [, keyword] =
    /^Use '([^']+)' instead of the JavaScript keyword/.exec(message) ?? [];
  return similar ?? keyword;
}
