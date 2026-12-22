import * as vscode from "vscode";
import { completionContext, isInsideTextOrComment } from "./context";
import { KeywordCategory, KeywordMapping } from "./interface";
import { KEYWORDS } from "./keywords";
import { KEYWORD_SNIPPETS, PATTERN_SNIPPETS } from "./snippets";
import { TERMINAL_METHODS } from "./terminal";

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
  [KeywordCategory.CONSOLE]: vscode.CompletionItemKind.Class,
  [KeywordCategory.OPERATORS]: vscode.CompletionItemKind.Operator,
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

function keywordCompletions(): vscode.CompletionItem[] {
  return KEYWORDS.map((keyword) => {
    const completion = new vscode.CompletionItem(
      keyword.nullscript,
      COMPLETION_KINDS[keyword.category] ?? vscode.CompletionItemKind.Keyword,
    );
    completion.detail = keyword.description;
    completion.documentation = keywordDocumentation(keyword);
    completion.filterText = `${keyword.nullscript} ${keyword.javascript}`;
    const snippet = KEYWORD_SNIPPETS[keyword.nullscript];
    if (snippet) {
      completion.insertText = new vscode.SnippetString(snippet);
    }
    return completion;
  });
}

function keywordDocumentation(keyword: KeywordMapping): vscode.MarkdownString {
  return new vscode.MarkdownString(
    `**JavaScript:** \`${keyword.javascript}\` (${keyword.hint})\n\n`,
  )
    .appendCodeblock(keyword.syntax, "nullscript")
    .appendCodeblock(keyword.example, "nullscript");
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
  if (object !== "terminal") {
    return undefined;
  }
  return TERMINAL_METHODS.map(({ name, description }) =>
    snippetCompletion(
      {
        label: name,
        detail: description,
        documentation: `Same as \`console.${name}()\` in JavaScript.`,
        insertText: `${name}($1)`,
      },
      vscode.CompletionItemKind.Method,
    ),
  );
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
