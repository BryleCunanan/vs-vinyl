import * as vscode from "vscode";
import { PlayerPanel } from "./panels/PlayerPanel";

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand("vs-vinyl.start", () =>
      PlayerPanel.show(context.extensionUri),
    ),
  );
}
