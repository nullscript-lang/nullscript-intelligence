export type CompletionContext =
  | { kind: "none" }
  | { kind: "member"; object: string }
  | { kind: "imported-names" }
  | { kind: "import-clause" }
  | { kind: "module" }
  | { kind: "statement" };

type Mode = "code" | "'" | '"' | "`";

export function isInsideTextOrComment(text: string, offset: number): boolean {
  const modes: Mode[] = ["code"];
  const depths: number[] = [0];
  let index = 0;

  while (index < offset) {
    const mode = modes[modes.length - 1];
    const character = text[index];
    const pair = text.slice(index, index + 2);

    if (mode !== "code") {
      if (character === "\\") {
        index += 2;
        continue;
      }
      if (mode === "`" && pair === "${") {
        modes.push("code");
        depths.push(0);
        index += 2;
        continue;
      }
      if (character === mode || (mode !== "`" && character === "\n")) {
        modes.pop();
      }
      index += 1;
      continue;
    }

    if (pair === "//" || pair === "/*") {
      const terminator = pair === "//" ? "\n" : "*/";
      const found = text.indexOf(terminator, index + 2);
      const end = found === -1 ? text.length : found + terminator.length;
      if (end > offset || found === -1) {
        return true;
      }
      index = end;
      continue;
    }
    if (character === "'" || character === '"' || character === "`") {
      modes.push(character);
    } else if (character === "{") {
      depths[depths.length - 1] += 1;
    } else if (character === "}") {
      if (depths[depths.length - 1] === 0 && modes.length > 1) {
        modes.pop();
        depths.pop();
      } else {
        depths[depths.length - 1] -= 1;
      }
    }
    index += 1;
  }

  return modes[modes.length - 1] !== "code";
}

export function completionContext(beforeCursor: string): CompletionContext {
  const member = /(?:^|[^\w$.])([\w$]+)\s*\??\.\s*[\w$]*$/.exec(beforeCursor);
  if (member) {
    return { kind: "member", object: member[1] };
  }
  if (/(?:^|[^.])\.\s*[\w$]*$/.test(beforeCursor)) {
    return { kind: "none" };
  }

  const clause = /^\s*(?:importing|exporting)\b(.*)$/.exec(beforeCursor);
  if (!clause) {
    return { kind: "statement" };
  }
  const rest = clause[1];
  if (/\bfrom\s*['"]?[^'"]*$/.test(rest)) {
    return { kind: "module" };
  }
  if (!/^\s*importing\b/.test(beforeCursor)) {
    return { kind: "statement" };
  }
  if (rest.includes("{") && !rest.includes("}")) {
    return { kind: "imported-names" };
  }
  return /^\s+[\w$]*$/.test(rest)
    ? { kind: "import-clause" }
    : { kind: "none" };
}
