import * as vscode from "vscode";
import { NullScriptCompletionProvider } from "./completion";
import { NullScriptHoverProvider } from "./hover";

const SELECTOR: vscode.DocumentSelector = { language: "nullscript" };

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      SELECTOR,
      new NullScriptCompletionProvider(),
      ".",
    ),
    vscode.languages.registerHoverProvider(
      SELECTOR,
      new NullScriptHoverProvider(),
    ),
  );
}

export function deactivate() {}
