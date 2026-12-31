// A page in WebKit, the engine of Safari, without a window to look at. It takes
// one command per line on its input and gives one answer per line. webkit.mjs
// talks to it. Only on a Mac.
import AppKit
import WebKit

func say(_ x: [String: Any]) {
  guard let d = try? JSONSerialization.data(withJSONObject: x) else { return }
  FileHandle.standardOutput.write(d + Data([10]))
}

/** WebKit slows a page down that nobody looks at, and this one must believe that somebody does. */
final class Front: NSWindow {
  override var isKeyWindow: Bool { true }
  override var isMainWindow: Bool { true }
  override var canBecomeKey: Bool { true }
}

func method(_ target: NSObject, _ name: String) -> (IMP, Selector)? {
  let s = NSSelectorFromString(name)
  return target.responds(to: s) ? (target.method(for: s), s) : nil
}
func tell(_ target: NSObject, _ name: String, _ value: Bool) {
  if let (f, s) = method(target, name) { unsafeBitCast(f, to: (@convention(c) (NSObject, Selector, Bool) -> Void).self)(target, s, value) }
}
func tell(_ target: NSObject, _ name: String, _ value: CGFloat) {
  if let (f, s) = method(target, name) { unsafeBitCast(f, to: (@convention(c) (NSObject, Selector, CGFloat) -> Void).self)(target, s, value) }
}

final class Page: NSObject, WKNavigationDelegate, WKDownloadDelegate, WKScriptMessageHandler {
  let id: Int, window: Front, view: WKWebView
  var loaded: (() -> Void)?, files: [ObjectIdentifier: (String, URL)] = [:]
  init(_ id: Int, _ browser: Browser) {
    self.id = id
    let c = WKWebViewConfiguration()
    c.websiteDataStore = browser.store
    if let r = browser.offline { c.userContentController.add(r) }
    let frame = NSRect(x: -9000, y: -9000, width: 1400, height: 1000)
    view = WKWebView(frame: NSRect(origin: .zero, size: frame.size), configuration: c)
    window = Front(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: false)
    super.init()
    c.userContentController.add(self, name: "news")
    c.userContentController.addUserScript(WKUserScript(source: """
      addEventListener('error', (e) => webkit.messageHandlers.news.postMessage(['error', String(e.error?.stack || e.message)]));
      addEventListener('unhandledrejection', (e) => webkit.messageHandlers.news.postMessage(['error', String(e.reason?.stack || e.reason)]));
      new PerformanceObserver((l) => l.getEntries().forEach((e) => webkit.messageHandlers.news.postMessage(['request', e.name]))).observe({ type: 'resource', buffered: true });
      """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    view.navigationDelegate = self
    tell(view, "_setWindowOcclusionDetectionEnabled:", false)
    tell(view, "_setOverrideDeviceScaleFactor:", CGFloat(1))
    window.contentView = view
    window.isReleasedWhenClosed = false
    window.orderFrontRegardless()
    window.makeFirstResponder(view)
  }
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
    if let a = m.body as? [String] { say(["page": id, "news": a[0], "text": a[1]]) }
  }
  func webView(_ v: WKWebView, didFinish n: WKNavigation!) { loaded?(); loaded = nil }
  func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) { decisionHandler(a.shouldPerformDownload ? .download : .allow) }
  func webView(_ v: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
  func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename name: String, completionHandler: @escaping @MainActor @Sendable (URL?) -> Void) {
    let to = browser.downloads.appendingPathComponent(UUID().uuidString)
    files[ObjectIdentifier(d)] = (name, to)
    completionHandler(to)
  }
  func downloadDidFinish(_ d: WKDownload) { if let (name, at) = files[ObjectIdentifier(d)] { say(["page": id, "news": "download", "text": name, "file": at.lastPathComponent]) } }
  func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) { say(["page": id, "news": "error", "text": "download: \(e.localizedDescription)"]) }

  func mouse(_ type: String, _ x: Double, _ y: Double, down: Bool) {
    let kind: NSEvent.EventType = type == "mousePressed" ? .leftMouseDown : type == "mouseReleased" ? .leftMouseUp : down ? .leftMouseDragged : .mouseMoved
    let e = NSEvent.mouseEvent(with: kind, location: NSPoint(x: x, y: Double(view.bounds.height) - y), modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: kind == .mouseMoved ? 0 : 1, pressure: kind == .leftMouseUp ? 0 : 1)!
    switch kind {
    case .leftMouseDown: view.mouseDown(with: e)
    case .leftMouseUp: view.mouseUp(with: e)
    case .leftMouseDragged: view.mouseDragged(with: e)
    default: view.mouseMoved(with: e)
    }
  }
  func key(_ type: String, _ key: String) {
    let known: [String: (UInt16, String)] = ["Enter": (36, "\r"), "Escape": (53, "\u{1b}"), "Tab": (48, "\t"), " ": (49, " "), "Backspace": (51, "\u{7f}"), "Delete": (117, "\u{F728}"), "ArrowLeft": (123, "\u{F702}"), "ArrowRight": (124, "\u{F703}"), "ArrowDown": (125, "\u{F701}"), "ArrowUp": (126, "\u{F700}"), "Home": (115, "\u{F729}"), "End": (119, "\u{F72B}")]
    let (code, text) = known[key] ?? (0, key)
    let e = NSEvent.keyEvent(with: type == "keyUp" ? .keyUp : .keyDown, location: .zero, modifierFlags: key.hasPrefix("Arrow") ? [.numericPad, .function] : [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, characters: text, charactersIgnoringModifiers: text, isARepeat: false, keyCode: code)!
    if type == "keyUp" { view.keyUp(with: e) } else { view.keyDown(with: e) }
  }
}

final class Browser {
  let store = WKWebsiteDataStore.nonPersistent()
  var offline: WKContentRuleList?, pages: [Int: Page] = [:], downloads = FileManager.default.temporaryDirectory
  func run(_ c: [String: Any]) {
    let id = c["id"] as! Int, p = c["params"] as? [String: Any] ?? [:], method = c["method"] as! String
    func done(_ r: Any = NSNull()) { say(["id": id, "result": r]) }
    func fail(_ why: String) { say(["id": id, "error": why]) }
    func number(_ k: String) -> Double { (p[k] as? NSNumber)?.doubleValue ?? 0 }
    if method == "version" { return done(Bundle(for: WKWebView.self).infoDictionary?["CFBundleVersion"] as? String ?? "") }
    if method == "downloads" { downloads = URL(fileURLWithPath: p["to"] as! String); return done() }
    if method == "newPage" { let n = pages.count + 1; pages[n] = Page(n, self); return done(n) }
    guard let page = pages[c["page"] as? Int ?? 0] else { return fail("no such page") }
    switch method {
    case "goto":
      let u = URL(string: p["url"] as! String)!
      page.loaded = { done() }
      if u.isFileURL { page.view.loadFileURL(u, allowingReadAccessTo: u.deletingLastPathComponent()) } else { page.view.load(URLRequest(url: u)) }
    case "eval":
      page.view.callAsyncJavaScript("return JSON.stringify(await (\(p["expr"] as! String)\n))", arguments: [:], in: nil, in: .page) { r in
        switch r {
        case .success(let v): done(v)
        case .failure(let e): fail((e as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String ?? e.localizedDescription)
        }
      }
    case "size":
      let s = NSSize(width: number("width"), height: number("height"))
      page.window.setContentSize(s)
      page.view.setFrameSize(s)
      done()
    case "mouse": page.mouse(p["type"] as! String, number("x"), number("y"), down: p["down"] as? Bool ?? false); page.view.evaluateJavaScript("0") { _, _ in done() }
    case "key": page.key(p["type"] as! String, p["key"] as! String); page.view.evaluateJavaScript("0") { _, _ in done() }
    case "front": page.window.orderFrontRegardless(); page.window.makeFirstResponder(page.view); done()
    case "picture":
      page.view.takeSnapshot(with: nil) { image, e in
        guard let t = image?.tiffRepresentation, let png = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) else { return fail(e?.localizedDescription ?? "no picture") }
        done(png.base64EncodedString())
      }
    case "close": page.window.close(); page.view.loadHTMLString("", baseURL: nil); done()
    default: fail("not told how to \(method)")
    }
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let browser = Browser()
WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "offline", encodedContentRuleList: #"[{"trigger":{"url-filter":"^https?:"},"action":{"type":"block"}},{"trigger":{"url-filter":"^wss?:"},"action":{"type":"block"}}]"#) { list, _ in
  browser.offline = list
  say(["ready": list != nil])
  Thread.detachNewThread {
    while let line = readLine() {
      guard let c = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any] else { continue }
      DispatchQueue.main.async { browser.run(c) }
    }
    DispatchQueue.main.async { app.terminate(nil) }
  }
}
app.run()
