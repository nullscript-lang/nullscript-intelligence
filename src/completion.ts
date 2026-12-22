import * as vscode from "vscode";
import { completionContext, isInsideTextOrComment } from "./context";
import { KeywordCategory, KeywordMapping } from "./interface";
import { KEYWORDS } from "./keywords";
import { KEYWORD_SNIPPETS, PATTERN_SNIPPETS } from "./snippets";

const CLOCK_METHODS = [
  {
    label: "now",
    detail: "Get current timestamp",
    documentation:
      "Returns the current timestamp in milliseconds, equivalent to Date.now() in JavaScript.",
    insertText: "now()",
  },
  {
    label: "parse",
    detail: "Parse date string",
    documentation:
      "Parses a date string and returns a timestamp, equivalent to Date.parse() in JavaScript.",
    insertText: "parse(${1:dateString})",
  },
];

const NODE_MODULES = [
  { name: "node:fs", description: "File system operations" },
  { name: "node:path", description: "Path manipulation utilities" },
  { name: "node:http", description: "HTTP server and client" },
  { name: "node:crypto", description: "Cryptographic functionality" },
  { name: "node:test", description: "Test runner" },
];

const COMPLETION_KINDS: Partial<
  Record<KeywordCategory, vscode.CompletionItemKind>
> = {
  [KeywordCategory.OPERATORS]: vscode.CompletionItemKind.Operator,
  [KeywordCategory.GLOBAL_OBJECTS]: vscode.CompletionItemKind.Class,
  [KeywordCategory.GLOBAL_FUNCTIONS]: vscode.CompletionItemKind.Function,
  [KeywordCategory.TIMING]: vscode.CompletionItemKind.Function,
  [KeywordCategory.BOOLEAN]: vscode.CompletionItemKind.Value,
};

export class NullScriptCompletionProvider
  implements vscode.CompletionItemProvider
{
  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.CompletionItem[] | undefined {
    const config = vscode.workspace.getConfiguration("nullscript", document);
    if (!config.get<boolean>("completion.enabled", true)) {
      return undefined;
    }

    const beforeCursor = document
      .lineAt(position)
      .text.slice(0, position.character);
    const context = completionContext(beforeCursor);
    if (context.kind === "module") {
      return moduleCompletions(/['"][^'"]*$/.test(beforeCursor));
    }
    if (isInsideTextOrComment(document.getText(), document.offsetAt(position))) {
      return undefined;
    }

    switch (context.kind) {
      case "member":
        return memberCompletions(context.object);
      case "import-clause":
        return importCompletions();
      case "statement":
        return [...keywordCompletions(), ...patternCompletions()];
      default:
        return undefined;
    }
  }
}

function isConsoleMethod(keyword: KeywordMapping): boolean {
  return (
    keyword.category === KeywordCategory.CONSOLE &&
    keyword.nullscript !== "speak"
  );
}

function keywordCompletions(): vscode.CompletionItem[] {
  return KEYWORDS.filter((keyword) => !isConsoleMethod(keyword)).map(
    (keyword) => {
      const completion = new vscode.CompletionItem(
        keyword.nullscript,
        COMPLETION_KINDS[keyword.category] ?? vscode.CompletionItemKind.Keyword,
      );
      completion.detail = keyword.description;
      completion.documentation = keywordDocumentation(keyword);
      const snippet = KEYWORD_SNIPPETS[keyword.nullscript];
      if (snippet) {
        completion.insertText = new vscode.SnippetString(snippet);
      }
      return completion;
    },
  );
}

function keywordDocumentation(keyword: KeywordMapping): vscode.MarkdownString {
  const markdown = new vscode.MarkdownString(
    `**JavaScript Equivalent:** \`${keyword.javascript}\`\n\n`,
  );
  if (keyword.syntax) {
    markdown.appendCodeblock(keyword.syntax, "nullscript");
  }
  if (keyword.example) {
    markdown.appendCodeblock(keyword.example, "nullscript");
  }
  return markdown;
}

function snippetCompletion(
  entry: {
    label: string;
    detail: string;
    documentation: string;
    insertText: string;
  },
  kind: vscode.CompletionItemKind,
): vscode.CompletionItem {
  const completion = new vscode.CompletionItem(entry.label, kind);
  completion.detail = entry.detail;
  completion.documentation = new vscode.MarkdownString(entry.documentation);
  completion.insertText = new vscode.SnippetString(entry.insertText);
  return completion;
}

function patternCompletions(): vscode.CompletionItem[] {
  return PATTERN_SNIPPETS.map((pattern) => {
    const completion = snippetCompletion(
      pattern,
      vscode.CompletionItemKind.Snippet,
    );
    completion.sortText = `z-${pattern.label}`;
    return completion;
  });
}

function memberCompletions(
  object: string,
): vscode.CompletionItem[] | undefined {
  if (object === "speak") {
    return KEYWORDS.filter(isConsoleMethod).map((keyword) =>
      snippetCompletion(
        {
          label: keyword.nullscript,
          detail: keyword.description,
          documentation: `Equivalent to \`console.${keyword.javascript}()\` in JavaScript.`,
          insertText: `${keyword.nullscript}($1)`,
        },
        vscode.CompletionItemKind.Method,
      ),
    );
  }
  if (object === "clock") {
    return CLOCK_METHODS.map((method) =>
      snippetCompletion(method, vscode.CompletionItemKind.Method),
    );
  }
  return undefined;
}

function moduleCompletions(insideQuotes: boolean): vscode.CompletionItem[] {
  return NODE_MODULES.map((module) => {
    const completion = new vscode.CompletionItem(
      module.name,
      vscode.CompletionItemKind.Module,
    );
    completion.detail = module.description;
    completion.insertText = insideQuotes ? module.name : `'${module.name}'`;
    return completion;
  });
}

function importCompletions(): vscode.CompletionItem[] {
  return [
    {
      label: "{ } from",
      detail: "Named imports",
      insertText: "{ ${1:exports} } from '${2:module}';",
      documentation: "Import specific exports from a module",
    },
    {
      label: "default from",
      detail: "Default import",
      insertText: "${1:name} from '${2:module}';",
      documentation: "Import the default export",
    },
    {
      label: "* as from",
      detail: "Namespace import",
      insertText: "* as ${1:name} from '${2:module}';",
      documentation: "Import every export as one object",
    },
  ].map((entry) =>
    snippetCompletion(entry, vscode.CompletionItemKind.Snippet),
  );
}
