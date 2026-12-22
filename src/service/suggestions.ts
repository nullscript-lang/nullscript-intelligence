import * as ts from "typescript";
import { documentation } from "./hover";
import {
  isNullScript,
  NullScriptService,
  realName,
  virtualName,
} from "./language-service";
import { Span } from "./positions";
import { signatureText } from "./wording";

export interface Suggestion {
  name: string;
  kind: string;
  sortText: string;
  insertText: string;
}

export interface SignatureHint {
  active: number;
  activeParameter: number;
  signatures: {
    label: string;
    text: string[];
    parameters: { label: string; text: string }[];
  }[];
}

export interface Target extends Span {
  file: string;
  text: string;
}

const HIDDEN = new Set<string>([
  ts.ScriptElementKind.keyword,
  ts.ScriptElementKind.warning,
]);

export function suggestionsAt(
  service: NullScriptService,
  file: string,
  offset: number,
): { isMember: boolean; entries: Suggestion[] } {
  const { positions } = service.open(file);
  const found = service.typescript.getCompletionsAtPosition(
    virtualName(file),
    positions.toGenerated(offset),
    { includeCompletionsWithInsertText: false },
  );
  return {
    isMember: found?.isMemberCompletion ?? false,
    entries: (found?.entries ?? [])
      .filter(({ kind, name }) => !HIDDEN.has(kind) && name !== "console")
      .map(({ name, kind, sortText, insertText }) => ({
        name,
        kind,
        sortText,
        insertText: insertText ?? name,
      })),
  };
}

export function suggestionDetails(
  service: NullScriptService,
  file: string,
  offset: number,
  name: string,
): { signature: string; text: string[] } | undefined {
  const { positions } = service.open(file);
  const details = service.typescript.getCompletionEntryDetails(
    virtualName(file),
    positions.toGenerated(offset),
    name,
    undefined,
    undefined,
    undefined,
    undefined,
  );
  return (
    details && {
      signature: signatureText(details.displayParts),
      text: documentation(details),
    }
  );
}

export function signatureAt(
  service: NullScriptService,
  file: string,
  offset: number,
): SignatureHint | undefined {
  const { positions } = service.open(file);
  const help = service.typescript.getSignatureHelpItems(
    virtualName(file),
    positions.toGenerated(offset),
    undefined,
  );
  if (!help) {
    return undefined;
  }
  return {
    active: help.selectedItemIndex,
    activeParameter: help.argumentIndex,
    signatures: help.items.map((item) => {
      const parameters = item.parameters.map((parameter) => ({
        label: signatureText(parameter.displayParts),
        text: ts.displayPartsToString(parameter.documentation),
      }));
      const separator = signatureText(item.separatorDisplayParts);
      const label =
        signatureText(item.prefixDisplayParts) +
        parameters.map((parameter) => parameter.label).join(separator) +
        signatureText(item.suffixDisplayParts);
      return { label, parameters, text: documentation(item) };
    }),
  };
}

export function definitionsAt(
  service: NullScriptService,
  file: string,
  offset: number,
): Target[] {
  const { positions } = service.open(file);
  const found = service.typescript.getDefinitionAtPosition(
    virtualName(file),
    positions.toGenerated(offset),
  );
  return (found ?? []).flatMap(({ fileName, textSpan }) => {
    const real = realName(fileName);
    const opened = service.file(fileName);
    if (isNullScript(real) && opened) {
      const span = opened.positions.toSourceSpan(textSpan);
      return [{ file: real, text: opened.source, ...span }];
    }
    const text = ts.sys.readFile(fileName);
    return text === undefined ? [] : [{ file: fileName, text, ...textSpan }];
  });
}
