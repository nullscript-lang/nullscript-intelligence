import * as vscode from "vscode";
import { bundledAssets } from "./service/assets";
import { NullScriptService, SourceReader } from "./service/language-service";

export const SELECTOR: vscode.DocumentSelector = { language: "nullscript" };

const openDocument = (file: string) =>
  vscode.workspace.textDocuments.find(
    (document) =>
      document.fileName.replace(/\\/g, "/") === file.replace(/\\/g, "/"),
  );

const editorReader: SourceReader = {
  version: (file) => {
    const document = openDocument(file);
    return document && `${document.uri}#${document.version}`;
  },
  text: (file) => openDocument(file)?.getText(),
};

export type ServiceProvider = () => NullScriptService;

export function lazyService(extensionPath: string): ServiceProvider {
  let service: NullScriptService | undefined;
  return () =>
    (service ??= new NullScriptService(
      bundledAssets(extensionPath),
      editorReader,
    ));
}

export function isEnabled(
  setting: string,
  document: vscode.TextDocument,
): boolean {
  return vscode.workspace
    .getConfiguration("nullscript", document)
    .get<boolean>(setting, true);
}

export function toRange(
  document: vscode.TextDocument,
  span: { start: number; length: number },
): vscode.Range {
  return new vscode.Range(
    document.positionAt(span.start),
    document.positionAt(span.start + span.length),
  );
}
