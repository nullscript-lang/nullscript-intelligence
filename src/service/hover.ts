import * as ts from "typescript";
import { KeywordMapping } from "../interface";
import { KEYWORDS } from "../keywords";
import { NullScriptService, virtualName } from "./language-service";
import { Span } from "./positions";
import { SYMBOLS } from "./symbols";
import { signatureText } from "./wording";

export interface HoverContent extends Span {
  signature?: string;
  text: string[];
  examples: string[];
}

const KEYWORDS_BY_NAME = new Map(
  KEYWORDS.map((keyword) => [keyword.nullscript, keyword]),
);

const FLAGS: Record<string, string> = {
  d: "report positions",
  g: "find every match",
  i: "ignore upper and lower case",
  m: "`^` and `$` match at every line",
  s: "`.` also matches line breaks",
  u: "full Unicode",
  v: "Unicode sets",
  y: "match only at `lastIndex`",
};

export function hoverAt(
  service: NullScriptService,
  file: string,
  offset: number,
): HoverContent | undefined {
  const name = virtualName(file);
  const { source, positions } = service.open(file);
  const generated = positions.toGenerated(offset);
  const tree = service.typescript.getProgram()?.getSourceFile(name);
  const token = tree && tokenAt(tree, generated);
  if (!tree || !token) {
    return undefined;
  }
  const start = token.getStart(tree);
  const span = positions.toSourceSpan({ start, length: token.end - start });
  const word = source.slice(span.start, span.start + span.length);
  if (offset < span.start || offset > span.start + span.length) {
    return undefined;
  }
  const keyword = isKeywordUse(token, word) && KEYWORDS_BY_NAME.get(word);
  const details = service.typescript.getQuickInfoAtPosition(name, generated);
  const signature = signatureText(details?.displayParts) || undefined;
  if (keyword) {
    return { ...span, signature, ...describeKeyword(keyword) };
  }
  if (details && signature) {
    return { ...span, signature, text: documentation(details), examples: [] };
  }
  const text = describeLiteral(token, tree) ?? describeSymbol(token, tree);
  return text ? { ...span, text: [text], examples: [] } : undefined;
}

function isKeywordUse(token: ts.Node, word: string): boolean {
  if (!ts.isIdentifier(token)) {
    return true;
  }
  const isMember =
    (ts.isPropertyAccessExpression(token.parent) &&
      token.parent.name === token) ||
    (ts.isPropertyAssignment(token.parent) && token.parent.name === token) ||
    ts.isJsxAttribute(token.parent);
  return !isMember && token.text !== word;
}

function tokenAt(tree: ts.SourceFile, offset: number): ts.Node | undefined {
  const contains = (node: ts.Node) =>
    node.getStart(tree) <= offset && offset < node.end;
  let node: ts.Node | undefined = tree;
  for (;;) {
    const children: readonly ts.Node[] = node.getChildren(tree);
    const next: ts.Node | undefined = children.find(contains);
    if (!next) {
      return children.length === 0 && node !== tree ? node : undefined;
    }
    node = next;
  }
}

function describeKeyword(keyword: KeywordMapping) {
  return {
    text: [
      `**\`${keyword.nullscript}\`** is \`${keyword.javascript}\` in JavaScript`,
      `${keyword.description}. Remember it as: ${keyword.hint}.`,
    ],
    examples: [keyword.syntax, keyword.example],
  };
}

export function documentation(details: {
  documentation?: ts.SymbolDisplayPart[];
  tags?: ts.JSDocTagInfo[];
}): string[] {
  const plain = (parts?: ts.SymbolDisplayPart[]) =>
    (parts ?? []).map((part) => part.text).join("");
  const tags = (details.tags ?? []).map((tag) => {
    const [name, ...rest] = plain(tag.text).split(" ");
    switch (tag.name) {
      case "param":
        return `\`${name}\` ${rest.join(" ")}`;
      case "example":
        return `\`\`\`js\n${plain(tag.text)}\n\`\`\``;
      case "returns":
      case "return":
        return `Returns ${plain(tag.text)}`;
      case "deprecated":
        return `**Deprecated.** ${plain(tag.text)}`;
      default:
        return "";
    }
  });
  return [plain(details.documentation), ...tags].filter(Boolean);
}

function describeLiteral(
  token: ts.Node,
  tree: ts.SourceFile,
): string | undefined {
  if (ts.isNumericLiteral(token)) {
    const value = Number(token.text);
    const forms = Number.isSafeInteger(value)
      ? `\n\nHexadecimal \`0x${value.toString(16)}\`, binary \`0b${value.toString(2)}\``
      : "";
    return `**Number** \`${value.toLocaleString("en-US", { maximumFractionDigits: 20 })}\`${forms}`;
  }
  if (ts.isBigIntLiteral(token)) {
    return "**BigInt**, a whole number of any size. It cannot be mixed with ordinary numbers.";
  }
  if (ts.isStringLiteralLike(token)) {
    const length = [...token.text].length;
    return `**Text**, ${length} character${length === 1 ? "" : "s"}`;
  }
  if (ts.isTemplateHead(token) || ts.isTemplateMiddleOrTemplateTail(token)) {
    return "**Template text**. Each `${...}` is replaced by its value.";
  }
  if (ts.isRegularExpressionLiteral(token)) {
    const text = token.getText(tree);
    const flags = [...text.slice(text.lastIndexOf("/") + 1)]
      .map((flag) => `- \`${flag}\` ${FLAGS[flag] ?? "unknown flag"}`)
      .join("\n");
    return `**Regular expression**, a pattern that text can be tested against${flags && `\n\n${flags}`}`;
  }
  return undefined;
}

function describeSymbol(
  token: ts.Node,
  tree: ts.SourceFile,
): string | undefined {
  const symbol = SYMBOLS[token.getText(tree)];
  if (!symbol || ts.isJsxText(token)) {
    return undefined;
  }
  const word = symbol.word ? ` In NullScript, write \`${symbol.word}\`.` : "";
  return `**${symbol.name}**\n\n${symbol.description}${word}`;
}
