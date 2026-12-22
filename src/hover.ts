import * as vscode from "vscode";
import { hoverAt } from "./service/hover";
import { isEnabled, ServiceProvider, toRange } from "./workspace";

export class NullScriptHoverProvider implements vscode.HoverProvider {
  constructor(private readonly service: ServiceProvider) {}

  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.Hover | undefined {
    if (!isEnabled("hover.enabled", document)) {
      return undefined;
    }
    const content = hoverAt(
      this.service(),
      document.fileName,
      document.offsetAt(position),
    );
    if (!content) {
      return undefined;
    }
    const markdown = new vscode.MarkdownString();
    if (content.signature) {
      markdown.appendCodeblock(content.signature, "nullscript");
    }
    markdown.appendMarkdown(content.text.join("\n\n"));
    for (const example of content.examples) {
      markdown.appendCodeblock(example, "nullscript");
    }
    return new vscode.Hover(markdown, toRange(document, content));
  }
}
