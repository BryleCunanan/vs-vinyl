import * as vscode from "vscode";

export function activate(context: vscode.ExtensionContext) {
  // Register the command you define in package.json
  let disposable = vscode.commands.registerCommand("vs-vinyl.start", () => {
    // Create and show a new webview panel
    const panel = vscode.window.createWebviewPanel(
      "pixelPlayer", // Identifies the type of the webview
      "Spotify Player", // Title of the panel displayed to the user
      vscode.ViewColumn.Two, // Show it in the second column (split view)
      {
        // Enable scripts in the webview (CRITICAL for Spotify SDK and animations)
        enableScripts: true,
        retainContextWhenHidden: true, // Keeps the music playing if they switch tabs!
      },
    );

    // Set the HTML content of the webview
    panel.webview.html = getWebviewContent();
  });

  context.subscriptions.push(disposable);
}

function getWebviewContent() {
  return `<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>Pixel Player</title>
        <!-- Load Spotify SDK here -->
        <script src="https://sdk.scdn.co/spotify-player.js"></script>
    </head>
    <body>
        <h1>Connect to Spotify</h1>
        <!-- Remember the activation element rule! -->
        <button id="start-btn">Start Record Player</button>
        
        <script>
            // Your frontend logic will go here
            document.getElementById('start-btn').addEventListener('click', () => {
                // Initialize Spotify SDK and animations here
            });
        </script>
    </body>
    </html>`;
}
