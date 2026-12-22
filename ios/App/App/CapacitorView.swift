import SwiftUI
import UIKit
import Capacitor

/// Full-screen game: the home bar fades away, and swipes from the screen edges
/// need a second go, so a thumb on the stick never leaves the app by accident.
final class GameViewController: CAPBridgeViewController {
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .left, .right] }
    override func viewDidLoad() {
        super.viewDidLoad()
        webView?.scrollView.bounces = false
        webView?.allowsBackForwardNavigationGestures = false
        UIApplication.shared.isIdleTimerDisabled = true
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
