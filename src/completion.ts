import * as vscode from "vscode";
import { completionContext, isInsideTextOrComment } from "./context";
import { KeywordCategory, KeywordMapping } from "./interface";
import { KEYWORDS } from "./keywords";
import { KEYWORD_SNIPPETS, PATTERN_SNIPPETS } from "./snippets";
import { suggestionDetails, suggestionsAt } from "./service/suggestions";
import { isEnabled, ServiceProvider } from "./workspace";

const COMPLETION_KINDS: Partial<
  Record<KeywordCategory, vscode.CompletionItemKind>
> = {
  [KeywordCategory.CONSOLE]: vscode.CompletionItemKind.Class,
  [KeywordCategory.OPERATORS]: vscode.CompletionItemKind.Operator,
  [KeywordCategory.BOOLEAN]: vscode.CompletionItemKind.Value,
};

const NAME_KINDS: Record<string, vscode.CompletionItemKind> = {
  function: vscode.CompletionItemKind.Function,
  "local function": vscode.CompletionItemKind.Function,
  method: vscode.CompletionItemKind.Method,
  class: vscode.CompletionItemKind.Class,
  interface: vscode.CompletionItemKind.Interface,
  const: vscode.CompletionItemKind.Constant,
  property: vscode.CompletionItemKind.Property,
  getter: vscode.CompletionItemKind.Property,
  setter: vscode.CompletionItemKind.Property,
  module: vscode.CompletionItemKind.Module,
  "external module name": vscode.CompletionItemKind.Module,
  directory: vscode.CompletionItemKind.Folder,
  script: vscode.CompletionItemKind.File,
};

class NameCompletion extends vscode.CompletionItem {
  constructor(
    readonly file: string,
    readonly offset: number,
    readonly entry: string,
    kind: vscode.CompletionItemKind,
  ) {
    super(entry, kind);
  }
}

export class NullScriptCompletionProvider
  implements vscode.CompletionItemProvider
{
  constructor(private readonly service: ServiceProvider) {}

  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.CompletionItem[] | undefined {
    if (!isEnabled("completion.enabled", document)) {
      return undefined;
    }
    const beforeCursor = document
      .lineAt(position)
      .text.slice(0, position.character);
    const { kind } = completionContext(beforeCursor);
    const offset = document.offsetAt(position);
    if (
      kind !== "module" &&
      isInsideTextOrComment(document.getText(), offset)
    ) {
      return undefined;
    }
    if (kind === "import-clause") {
      return importCompletions();
    }
    const { isMember, entries } = suggestionsAt(
      this.service(),
      document.fileName,
      offset,
    );
    const names = entries.map((entry) => {
      const completion = new NameCompletion(
        document.fileName,
        offset,
        entry.name,
        NAME_KINDS[entry.kind] ?? vscode.CompletionItemKind.Variable,
      );
      completion.sortText = entry.sortText;
      completion.insertText = entry.insertText;
      return completion;
    });
    return kind === "statement" && !isMember
      ? [...names, ...keywordCompletions(), ...patternCompletions()]
      : names;
  }

  resolveCompletionItem(item: vscode.CompletionItem): vscode.CompletionItem {
    if (!(item instanceof NameCompletion)) {
      return item;
    }
    const details = suggestionDetails(
      this.service(),
      item.file,
      item.offset,
      item.entry,
    );
    if (details) {
      item.detail = details.signature;
      item.documentation = new vscode.MarkdownString(details.text.join("\n\n"));
    }
    return item;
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
