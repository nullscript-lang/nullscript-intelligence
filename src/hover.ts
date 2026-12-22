import * as vscode from "vscode";
import { isInsideTextOrComment } from "./context";
import { KeywordCategory, KeywordMapping } from "./interface";
import { KEYWORDS } from "./keywords";

const KEYWORDS_BY_NAME = new Map(
  KEYWORDS.map((keyword) => [keyword.nullscript, keyword]),
);

const BEST_PRACTICES: Record<string, string> = {
  test: "Always pair with `grab` for comprehensive error handling",
  run: "Use descriptive function names and consider async patterns",
  model: "Follow single responsibility principle and encapsulation",
  let: "Prefer `fixed` for values that never change",
  fixed: "Use for immutable values and configuration",
  since: "Prefer `since (fixed item part items)` when working with arrays",
  use: "Group related imports and organize by source (built-in, npm, local)",
  share: "Export only what's necessary to maintain clean APIs",
  runcode: "Avoid it: running text as code is a security risk",
};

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
    const isConsoleMethod =
      keyword.category === KeywordCategory.CONSOLE &&
      keyword.nullscript !== "speak";
    const isApplicable = isConsoleMethod
      ? /(?:^|[^\w$.])speak\s*\.\s*$/.test(beforeWord)
      : !/(?:^|[^.])\.\s*$/.test(beforeWord);
    if (
      !isApplicable ||
      isInsideTextOrComment(document.getText(), document.offsetAt(range.start))
    ) {
      return undefined;
    }

    return new vscode.Hover(describe(keyword), range);
  }
}

function describe(keyword: KeywordMapping): vscode.MarkdownString {
  const markdown = new vscode.MarkdownString(
    `**\`${keyword.nullscript}\`** - ${keyword.description}\n\n` +
      `🎯 **Category:** ${keyword.category}\n\n` +
      `📝 **JavaScript Equivalent:** \`${keyword.javascript}\`\n\n`,
  );
  if (keyword.syntax) {
    markdown.appendMarkdown("**Syntax:**\n");
    markdown.appendCodeblock(keyword.syntax, "nullscript");
  }
  if (keyword.example) {
    markdown.appendMarkdown("**Example:**\n");
    markdown.appendCodeblock(keyword.example, "nullscript");
  }

  const related = KEYWORDS.filter(
    (other) => other.category === keyword.category && other !== keyword,
  )
    .slice(0, 4)
    .map((other) => `\`${other.nullscript}\``);
  if (related.length > 0) {
    markdown.appendMarkdown(`\n**Related Keywords:** ${related.join(", ")}\n\n`);
  }
  const practice = BEST_PRACTICES[keyword.nullscript];
  if (practice) {
    markdown.appendMarkdown(`💡 **Best Practice:** ${practice}`);
  }
  return markdown;
}
