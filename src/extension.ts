import * as vscode from "vscode";
import { NullScriptCompletionProvider } from "./completion";
import { NullScriptQuickFixProvider, watchProblems } from "./diagnostics";
import { NullScriptHoverProvider } from "./hover";
import {
  NullScriptDefinitionProvider,
  NullScriptSignatureProvider,
} from "./navigation";
import { lazyService, SELECTOR } from "./workspace";

export function activate(context: vscode.ExtensionContext) {
  const service = lazyService(context.extensionPath);
  const { languages } = vscode;
  context.subscriptions.push(
    languages.registerCompletionItemProvider(
      SELECTOR,
      new NullScriptCompletionProvider(service),
      ".",
      "'",
      '"',
      "/",
    ),
    languages.registerHoverProvider(
      SELECTOR,
      new NullScriptHoverProvider(service),
    ),
    languages.registerDefinitionProvider(
      SELECTOR,
      new NullScriptDefinitionProvider(service),
    ),
    languages.registerSignatureHelpProvider(
      SELECTOR,
      new NullScriptSignatureProvider(service),
      "(",
      ",",
    ),
    languages.registerCodeActionsProvider(
      SELECTOR,
      new NullScriptQuickFixProvider(),
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] },
    ),
    watchProblems(service),
  );
}

export function deactivate() {}
