import * as vscode from "vscode";
import { isInsideTextOrComment } from "./context";
import { KeywordMapping } from "./interface";
import { KEYWORDS } from "./keywords";

const KEYWORDS_BY_NAME = new Map(
  KEYWORDS.map((keyword) => [keyword.nullscript, keyword]),
);

export class NullScriptHoverProvider implements vscode.HoverProvider {
  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.Hover | undefined {
    const config = vscode.workspace.getConfiguration("nullscript", document);
    if (!config.get<boolean>("hover.enabled", true)) {
      return undefined;
    }

    const range = document.getWordRangeAtPosition(position, /[\w$]+/);
    if (!range) {
      return undefined;
    }
    const keyword = KEYWORDS_BY_NAME.get(document.getText(range));
    if (!keyword) {
      return undefined;
    }

    const beforeWord = document
      .lineAt(range.start)
      .text.slice(0, range.start.character);
    const isProperty = /(?:^|[^.])\.\s*$/.test(beforeWord);
    if (
      isProperty ||
      isInsideTextOrComment(document.getText(), document.offsetAt(range.start))
    ) {
      return undefined;
    }

    return new vscode.Hover(describe(keyword), range);
  }
}

function describe(keyword: KeywordMapping): vscode.MarkdownString {
  return new vscode.MarkdownString(
    `**\`${keyword.nullscript}\`** is \`${keyword.javascript}\` in JavaScript\n\n` +
      `${keyword.description}. Remember it as: ${keyword.hint}.\n\n`,
  )
    .appendCodeblock(keyword.syntax, "nullscript")
    .appendCodeblock(keyword.example, "nullscript");
}
