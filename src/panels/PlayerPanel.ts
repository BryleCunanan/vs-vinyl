import * as vscode from "vscode";

export class PlayerPanel {
  public static current: PlayerPanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private readonly disposables: vscode.Disposable[] = [];

  public static show(extensionUri: vscode.Uri): void {
    if (PlayerPanel.current) {
      PlayerPanel.current.panel.reveal();
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      "vsVinyl",
      "vs-vinyl",
      vscode.ViewColumn.Two,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(extensionUri, "dist"),
          vscode.Uri.joinPath(extensionUri, "media"),
        ],
      },
    );
    PlayerPanel.current = new PlayerPanel(panel, extensionUri);
  }

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
    this.panel = panel;
    panel.webview.html = this.html(panel.webview, extensionUri);
    panel.onDidDispose(() => this.dispose(), null, this.disposables);
    panel.webview.onDidReceiveMessage(
      (msg: { type: string; command?: string }) => {
        // Spotify wiring is a later plan; log so commands are visible in the
        // extension host's Debug Console during development.
        console.log("vs-vinyl webview message:", JSON.stringify(msg));
      },
      null,
      this.disposables,
    );
  }

  private html(webview: vscode.Webview, extensionUri: vscode.Uri): string {
    const script = webview.asWebviewUri(
      vscode.Uri.joinPath(extensionUri, "dist", "webview.js"),
    );
    const mediaBase = webview.asWebviewUri(
      vscode.Uri.joinPath(extensionUri, "media"),
    );
    const nonce = getNonce();
    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy"
  content="default-src 'none'; img-src ${webview.cspSource} data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
  html, body { height: 100%; margin: 0; background: #1a1c2c; }
  body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
  canvas { image-rendering: pixelated; }
  #demo { display: flex; gap: 4px; }
</style>
</head>
<body>
<canvas id="screen"></canvas>
<div id="demo">
  <button id="demo-prev">&#9198; demo</button>
  <button id="demo-play">&#9199; demo</button>
  <button id="demo-next">&#9197; demo</button>
</div>
<script nonce="${nonce}">window.__MEDIA_BASE__ = "${mediaBase}";</script>
<script nonce="${nonce}" src="${script}"></script>
</body>
</html>`;
  }

  private dispose(): void {
    PlayerPanel.current = undefined;
    this.panel.dispose();
    this.disposables.forEach((d) => d.dispose());
  }
}

function getNonce(): string {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return [...Array(32)]
    .map(() => chars[Math.floor(Math.random() * chars.length)])
    .join("");
}
