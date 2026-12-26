import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Game", sessionRole: session.role)
        config.delegateClass = GameScene.self
        return config
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController()
        window.makeKeyAndVisible()
        self.window = window
    }
}

// Keep the handler separate: WKUserContentController retains its message handlers.
private final class GameFeedback: NSObject, WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let effect = message.body as? String else { return }
        switch effect {
        case "build", "trip": UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "night": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case "assign": UISelectionFeedbackGenerator().selectionChanged()
        default: break
        }
    }
}

final class GameController: UIViewController, WKNavigationDelegate {
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.userContentController.add(GameFeedback(), name: "pulse")
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.04, green: 0.12, blue: 0.27, alpha: 1)
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        // The game handles two-finger zoom around the map point under the fingers.
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsLinkPreview = false
        view = web
        start(web)
    }

    private func start(_ web: WKWebView) {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html",
                                        subdirectory: "www") else {
            fatalError("Missing game bundle. Run npm run build before building the application.")
        }
        web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        start(webView)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url?.isFileURL == true ? .allow : .cancel)
    }
}
