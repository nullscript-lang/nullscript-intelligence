import * as vscode from "vscode";
import { definitionsAt, signatureAt } from "./service/suggestions";
import { ServiceProvider } from "./workspace";

function positionIn(text: string, offset: number): vscode.Position {
  const before = text.slice(0, offset);
  const line = before.split("\n").length - 1;
  return new vscode.Position(line, offset - (before.lastIndexOf("\n") + 1));
}

export class NullScriptDefinitionProvider implements vscode.DefinitionProvider {
  constructor(private readonly service: ServiceProvider) {}

  provideDefinition(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.Location[] {
    return definitionsAt(
      this.service(),
      document.fileName,
      document.offsetAt(position),
    ).map(
      ({ file, text, start, length }) =>
        new vscode.Location(
          vscode.Uri.file(file),
          new vscode.Range(
            positionIn(text, start),
            positionIn(text, start + length),
          ),
        ),
    );
  }
}

export class NullScriptSignatureProvider
  implements vscode.SignatureHelpProvider
{
  constructor(private readonly service: ServiceProvider) {}

  provideSignatureHelp(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.SignatureHelp | undefined {
    const hint = signatureAt(
      this.service(),
      document.fileName,
      document.offsetAt(position),
    );
    if (!hint) {
      return undefined;
    }
    const help = new vscode.SignatureHelp();
    help.activeSignature = hint.active;
    help.activeParameter = hint.activeParameter;
    help.signatures = hint.signatures.map(({ label, text, parameters }) => {
      const signature = new vscode.SignatureInformation(
        label,
        new vscode.MarkdownString(text.join("\n\n")),
      );
      signature.parameters = parameters.map(
        (parameter) =>
          new vscode.ParameterInformation(parameter.label, parameter.text),
      );
      return signature;
    });
    return help;
  }
}
