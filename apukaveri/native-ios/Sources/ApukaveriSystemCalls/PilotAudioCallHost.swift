#if os(iOS)
import AVFAudio
import Foundation

@MainActor public protocol NativeAudioPeer: AnyObject {
    /// Build an audio-only answer from the browser's offer and gather ICE. Do not start the mic.
    func answer(offer: String, useStun: Bool) async throws -> String
    func activate(_ session: AVAudioSession)
    func deactivate(_ session: AVAudioSession)
    func close()
}

public enum PilotAudioCallError: Error {
    case microphoneUnavailable, notRinging, noOffer, unexpectedResponse, unauthenticated
}

private final class NoSignalRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

/// App-owned authentication may restore dedicated QA cookies from secure storage.
/// The cookie callback is not handed to WebRTC, the public site, logs or Apple.
@MainActor public final class PilotAudioCallHost: SystemCallHost {
    private struct Reply: Decodable {
        let enabled: Bool
        let stun: Bool?
        let call: State?
    }
    private struct State: Decodable {
        let id: UUID
        let state: String
        let incoming: Bool
        let mode: String
        let offer: String?
    }
    private static let base = URL(string: "https://apukaveri-calls-qa-1212.velardream.workers.dev")!
    private let http: URLSession
    private let cookies: () async throws -> String
    private let makePeer: () throws -> NativeAudioPeer
    private var registration: Task<Void, Never>?
    public var onRegistration: ((Bool) -> Void)?
    private var mediaTask: Task<Void, Never>?
    private var currentID: UUID?
    private var peer: NativeAudioPeer?
    public var onEndFromServer: ((UUID) -> Void)?
    public var onFailure: ((UUID) -> Void)?

    public init(cookies: @escaping () async throws -> String, makePeer: @escaping () throws -> NativeAudioPeer) {
        self.cookies = cookies
        self.makePeer = makePeer
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.httpCookieAcceptPolicy = .never
        config.timeoutIntervalForRequest = 4
        config.timeoutIntervalForResource = 6
        config.urlCache = nil
        self.http = URLSession(configuration: config, delegate: NoSignalRedirect(), delegateQueue: nil)
    }

    private func send(_ path: String, body: [String: String]? = nil,
                      cookie: String? = nil) async throws -> (Data, HTTPURLResponse) {
        var req = URLRequest(url: Self.base.appendingPathComponent(path))
        req.cachePolicy = .reloadIgnoringLocalCacheData
        if let cookie {
            guard !cookie.isEmpty, !cookie.contains("\r"), !cookie.contains("\n") else {
                throw PilotAudioCallError.unauthenticated
            }
            req.setValue(cookie, forHTTPHeaderField: "Cookie")
        }
        if let body {
            req.httpMethod = "POST"
            req.setValue(Self.base.absoluteString, forHTTPHeaderField: "Origin")
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try JSONEncoder().encode(body)
        }
        let (data, response) = try await http.data(for: req)
        guard let response = response as? HTTPURLResponse else { throw PilotAudioCallError.unexpectedResponse }
        if response.statusCode == 401 || response.statusCode == 403 { throw PilotAudioCallError.unauthenticated }
        guard (200..<300).contains(response.statusCode) else { throw PilotAudioCallError.unexpectedResponse }
        return (data, response)
    }

    private func request(_ path: String, _ body: [String: String]? = nil) async throws -> Data {
        let cookie = try await cookies()
        return try await send("api/calls/" + path, body: body, cookie: cookie).0
    }

    public func signIn(email: String, password: String) async throws -> String {
        let (_, response) = try await send("api/login", body: ["email": email, "password": password])
        guard let header = response.value(forHTTPHeaderField: "Set-Cookie"),
              let session = HTTPCookie.cookies(withResponseHeaderFields: ["Set-Cookie": header], for: Self.base)
                .first(where: { $0.name == "ak_session" && $0.isSecure }),
              UUID(uuidString: session.value) != nil else { throw PilotAudioCallError.unexpectedResponse }
        return session.value
    }

    public func signOut() async throws {
        await registration?.value
        _ = try? await request("native/revoke", [:])
        let cookie = try await cookies()
        do {
            _ = try await send("api/logout", body: [:], cookie: cookie)
        } catch PilotAudioCallError.unauthenticated {
            // The session has already been revoked or expired.
        }
    }

    private func current() async throws -> Reply {
        try JSONDecoder().decode(Reply.self, from: await request("current"))
    }

    public func registerVoIPToken(_ token: Data) {
        let previous = registration
        let hex = token.map { String(format: "%02x", $0) }.joined()
        registration = Task { [weak self] in
            await previous?.value
            guard let self else { return }
            do {
                _ = try await self.request("native/register", ["token": hex])
                self.onRegistration?(true)
            } catch {
                self.onRegistration?(false)
            }
        }
    }

    public func invalidateVoIPToken() {
        let previous = registration
        registration = Task { [weak self] in
            await previous?.value
            _ = try? await self?.request("native/revoke", [:])
            self?.onRegistration?(false)
        }
    }

    public func verifyRingingCall(_ id: UUID) async -> Bool {
        guard let reply = try? await current(), reply.enabled, let c = reply.call else { return false }
        return c.id == id && c.incoming && c.mode == "audio" && c.state == "ringing"
    }

    public func prepareAnswer(_ id: UUID) async throws {
        guard AVAudioSession.sharedInstance().recordPermission == .granted else { throw PilotAudioCallError.microphoneUnavailable }
        guard currentID == nil, await verifyRingingCall(id) else { throw PilotAudioCallError.notRinging }
        let newPeer = try makePeer()
        do {
            try AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth])
            try Task.checkCancellation()
            _ = try await request("accept", ["id": id.uuidString.lowercased()])
            if Task.isCancelled {
                _ = try? await request("end", ["id": id.uuidString.lowercased()])
                throw CancellationError()
            }
        } catch {
            newPeer.close()
            throw error
        }
        peer = newPeer
        currentID = id
        mediaTask = Task { [weak self, weak newPeer] in
            guard let self, let newPeer else { return }
            await self.connectMedia(id: id, peer: newPeer)
        }
    }

    private func connectMedia(id: UUID, peer: NativeAudioPeer) async {
        do {
            var offer: String?
            var useStun = false
            let deadline = Date().addingTimeInterval(18)
            while offer == nil && Date() < deadline {
                try Task.checkCancellation()
                let result = try await current()
                guard result.enabled, let c = result.call, c.id == id, c.state == "accepted" else {
                    if currentID == id { onEndFromServer?(id) }
                    return
                }
                offer = c.offer
                useStun = result.stun == true
                if offer == nil { try await Task.sleep(nanoseconds: 450_000_000) }
            }
            guard let offer, offer.utf8.count <= 12000 else { throw PilotAudioCallError.noOffer }
            let answer = try await peer.answer(offer: offer, useStun: useStun)
            try Task.checkCancellation()
            guard currentID == id else { return }
            guard answer.hasPrefix("v=0"), answer.utf8.count <= 12000 else { throw PilotAudioCallError.unexpectedResponse }
            _ = try await request("signal", ["id": id.uuidString.lowercased(), "kind": "answer", "sdp": answer])
            var failures = 0
            while !Task.isCancelled {
                try await Task.sleep(nanoseconds: 1_500_000_000)
                do {
                    let result = try await current()
                    guard result.enabled, result.call?.id == id, result.call?.state == "accepted" else {
                        if currentID == id { onEndFromServer?(id) }
                        return
                    }
                    failures = 0
                } catch PilotAudioCallError.unauthenticated {
                    throw PilotAudioCallError.unauthenticated
                } catch {
                    failures += 1
                    if failures >= 3 { throw error }
                }
            }
        } catch {
            if currentID == id && !Task.isCancelled { onFailure?(id) }
        }
    }

    public func finishCall(_ id: UUID) {
        if currentID == id { resetCalls() }
        Task { [weak self] in _ = try? await self?.request("end", ["id": id.uuidString.lowercased()]) }
    }
    public func resetCalls() {
        mediaTask?.cancel()
        mediaTask = nil
        currentID = nil
        peer?.close()
        peer = nil
    }
    public func activateCallAudio(_ session: AVAudioSession) { peer?.activate(session) }
    public func deactivateCallAudio(_ session: AVAudioSession) { peer?.deactivate(session) }
}
#endif
