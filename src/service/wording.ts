import type { SymbolDisplayPart } from "typescript";
import { KEYWORDS } from "../keywords";

const KEPT = new Set(["void", "in", "of", "console", "get", "set"]);

const NULLSCRIPT_WORDS = new Map(
  KEYWORDS.filter(({ javascript }) => /^[a-z]+$/.test(javascript))
    .filter(({ javascript }) => !KEPT.has(javascript))
    .map(({ javascript, nullscript }) => [javascript, nullscript]),
);

export function nullscriptWord(word: string): string {
  return NULLSCRIPT_WORDS.get(word) ?? word;
}

export function signatureText(parts: SymbolDisplayPart[] = []): string {
  return parts
    .map(({ kind, text }) => (kind === "keyword" ? nullscriptWord(text) : text))
    .join("")
    .replace(/^\(alias\) /, "")
    .replace(/\nimporting [^\n]*$/, "")
    .replace(/^\(local (var|function|class)\) /, "")
    .replace(/(["'])([^"']+)\.ns\.js\1/g, "$1$2.ns$1");
}
