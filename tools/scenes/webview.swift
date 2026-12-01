import AppKit
import WebKit

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

/// Run one local capture in an offscreen, memory-only WebKit view.
final class CaptureHost: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    let view: WKWebView

    override init() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        // A detached view must keep executing between cameras in a long scene capture.
        if #available(macOS 14.0, *) { config.preferences.inactiveSchedulingPolicy = .none }
        // Scenes read textures and models from the project's public folder.
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        view = WKWebView(frame: NSRect(x: 0, y: 0, width: 960, height: 540), configuration: config)
        super.init()
        config.userContentController.add(self, name: "scene")
        view.navigationDelegate = self
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let result = message.body as? String else {
            fail("Ungültige Antwort der Szenenvorschau.")
        }
        FileHandle.standardOutput.write(Data(result.utf8))
        exit(0)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        fail(error.localizedDescription)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        fail("Der WebKit-Renderprozess wurde beendet.")
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let file = URL(fileURLWithPath: CommandLine.arguments[1])
let host = CaptureHost()
host.view.loadFileURL(file, allowingReadAccessTo: URL(fileURLWithPath: "/"))
app.run()
