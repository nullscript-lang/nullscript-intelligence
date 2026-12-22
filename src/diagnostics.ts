import * as vscode from "vscode";
import { problemsIn, replacementFor } from "./service/problems";
import { isEnabled, SELECTOR, ServiceProvider, toRange } from "./workspace";

const DELAY = 200;

export function watchProblems(service: ServiceProvider): vscode.Disposable {
  const collection = vscode.languages.createDiagnosticCollection("nullscript");
  const timers = new Map<string, NodeJS.Timeout>();

  const check = (document: vscode.TextDocument) => {
    if (document.isClosed) {
      return;
    }
    if (!isEnabled("validation.enabled", document)) {
      collection.delete(document.uri);
      return;
    }
    const problems = problemsIn(
      service(),
      document.fileName,
      isEnabled("validation.types", document),
    );
    collection.set(
      document.uri,
      problems.map((problem) => {
        const diagnostic = new vscode.Diagnostic(
          toRange(document, problem),
          problem.help
            ? `${problem.message}\n${problem.help}`
            : problem.message,
          problem.severity === "error"
            ? vscode.DiagnosticSeverity.Error
            : vscode.DiagnosticSeverity.Warning,
        );
        diagnostic.source = "NullScript";
        diagnostic.code = problem.code;
        if (/^(unused-name|never-runs)$/.test(problem.code)) {
          diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
        }
        return diagnostic;
      }),
    );
  };

  const schedule = (document: vscode.TextDocument) => {
    if (!vscode.languages.match(SELECTOR, document)) {
      return;
    }
    const key = document.uri.toString();
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        check(document);
      }, DELAY),
    );
  };

  const checkAll = () => vscode.workspace.textDocuments.forEach(schedule);
  checkAll();
  return vscode.Disposable.from(
    collection,
    vscode.workspace.onDidOpenTextDocument(schedule),
    vscode.workspace.onDidChangeTextDocument(({ document }) =>
      schedule(document),
    ),
    vscode.workspace.onDidSaveTextDocument(checkAll),
    vscode.workspace.onDidChangeConfiguration(checkAll),
    vscode.workspace.onDidCloseTextDocument(({ uri }) => {
      clearTimeout(timers.get(uri.toString()));
      timers.delete(uri.toString());
      collection.delete(uri);
    }),
    { dispose: () => timers.forEach((timer) => clearTimeout(timer)) },
  );
}

export class NullScriptQuickFixProvider implements vscode.CodeActionProvider {
  provideCodeActions(
    document: vscode.TextDocument,
    _: vscode.Range,
    { diagnostics }: vscode.CodeActionContext,
  ): vscode.CodeAction[] {
    return diagnostics.flatMap((diagnostic) => {
      const replacement =
        diagnostic.source === "NullScript" &&
        replacementFor(diagnostic.message);
      if (!replacement) {
        return [];
      }
      const action = new vscode.CodeAction(
        `Change to '${replacement}'`,
        vscode.CodeActionKind.QuickFix,
      );
      const quote = /^["'`]/.exec(document.getText(diagnostic.range))?.[0] ?? "";
      action.edit = new vscode.WorkspaceEdit();
      action.edit.replace(
        document.uri,
        diagnostic.range,
        `${quote}${replacement}${quote}`,
      );
      action.diagnostics = [diagnostic];
      action.isPreferred = true;
      return [action];
    });
  }
}
