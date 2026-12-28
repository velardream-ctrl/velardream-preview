#if os(iOS)
@preconcurrency import CallKit
@preconcurrency import PushKit
@preconcurrency import AVFAudio
import Foundation

/// The host app must provide an authenticated backend and native audio/media transport.
/// No token is persisted or sent by this module; the host controls registration and logout.
@MainActor public protocol SystemCallHost: AnyObject {
    func registerVoIPToken(_ token: Data)
    func invalidateVoIPToken()
    func verifyRingingCall(_ id: UUID) async -> Bool
    /// Verify that this account can answer, atomically accept, and prepare (not activate) media.
    func prepareAnswer(_ id: UUID) async throws
    func finishCall(_ id: UUID)
    func resetCalls()
    func activateCallAudio(_ session: AVAudioSession)
    func deactivateCallAudio(_ session: AVAudioSession)
}

@MainActor public final class SystemCallCoordinator: NSObject {
    private let registry = PKPushRegistry(queue: .main)
    private let provider: CXProvider
    private weak var host: SystemCallHost?
    private var calls: [UUID: IncomingCall] = [:]
    private var checking: [UUID: Task<Void, Never>] = [:]
    private var answering: [UUID: Task<Void, Never>] = [:]
    private var expired: [UUID: Task<Void, Never>] = [:]
    private var connected: Set<UUID> = []
    private var deliveryGate = IncomingCallDeliveryGate()
    private var answerGates: [UUID: IncomingCallAnswerGate] = [:]
    private var enabled = false

    public init(host: SystemCallHost) {
        self.host = host
        let config = CXProviderConfiguration(localizedName: "Apukaveri")
        config.supportsVideo = false
        config.maximumCallGroups = 1
        config.maximumCallsPerCallGroup = 1
        config.supportedHandleTypes = [.generic]
        config.includesCallsInRecents = false
        self.provider = CXProvider(configuration: config)
        super.init()
        provider.setDelegate(self, queue: .main)
        registry.delegate = self
    }

    /// Use once the host can restore its authenticated session after a cold launch.
    public func start() {
        enabled = true
        registry.desiredPushTypes = [.voIP]
        if let token = registry.pushToken(for: .voIP) { host?.registerVoIPToken(token) }
    }

    public func stop() {
        enabled = false
        registry.desiredPushTypes = []
        for id in Array(calls.keys) { remoteEnded(id, reason: .failed) }
    }

    public func remoteEnded(_ id: UUID, reason: CXCallEndedReason = .remoteEnded) {
        guard calls[id] != nil else { return }
        provider.reportCall(with: id, endedAt: Date(), reason: reason)
        let wasConnected = connected.contains(id)
        let wasPreparingAnswer = answerGates[id]?.isPreparingAnswer == true
        forget(id)
        if wasConnected {
            if reason == .failed { host?.finishCall(id) }
            else { host?.resetCalls() }
        } else if wasPreparingAnswer {
            // prepareAnswer may already have reserved the server-side call. If a
            // remote terminal event wins before CallKit connection, release that
            // one call explicitly; cancellation alone only stops the local Task.
            host?.finishCall(id)
        }
    }

    private func forget(_ id: UUID) {
        calls.removeValue(forKey: id)
        if var gate = answerGates[id] { gate.cancel() }
        answerGates.removeValue(forKey: id)
        deliveryGate.finish(id)
        connected.remove(id)
        checking.removeValue(forKey: id)?.cancel()
        answering.removeValue(forKey: id)?.cancel()
        expired.removeValue(forKey: id)?.cancel()
    }
}

extension SystemCallCoordinator: @preconcurrency PKPushRegistryDelegate {
    public func pushRegistry(_ registry: PKPushRegistry, didUpdate credentials: PKPushCredentials,
                             for type: PKPushType) {
        if enabled, type == .voIP { host?.registerVoIPToken(credentials.token) }
    }

    public func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
        if type == .voIP { host?.invalidateVoIPToken() }
    }

    public func pushRegistry(_ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload,
                             for type: PKPushType, completion: @escaping () -> Void) {
        // The VoIP endpoint must only send valid call envelopes, never generic notifications.
        guard type == .voIP else { completion(); return }
        guard let call = IncomingCall(payload: payload.dictionaryPayload), !call.isVideo else {
            // PushKit requires a CallKit report even for an unusable VoIP delivery.
            let rejectedID = UUID()
            let update = CXCallUpdate()
            update.remoteHandle = CXHandle(type: .generic, value: "Apukaveri")
            provider.reportNewIncomingCall(with: rejectedID, update: update) { [weak self] error in
                completion()
                if error == nil {
                    Task { @MainActor in
                        self?.provider.reportCall(with: rejectedID, endedAt: Date(), reason: .failed)
                    }
                }
            }
            return
        }

        let update = CXCallUpdate()
        update.remoteHandle = CXHandle(type: .generic, value: "Apukaveri")
        update.hasVideo = call.isVideo

        // One synchronous seam enforces reserve → local state → CallKit report.
        // This keeps CallKit's report callback from observing an uninitialized call.
        guard deliveryGate.reservePrepareAndReport(call.id, prepare: { reservedID in
            self.calls[reservedID] = call
            self.answerGates[reservedID] = IncomingCallAnswerGate()
        }, report: { reservedID in
            provider.reportNewIncomingCall(with: reservedID, update: update) { [weak self] error in
                completion()
                Task { @MainActor in
                    guard let self, self.calls[call.id] != nil else { return }
                    if error != nil { self.forget(call.id); return }
                    guard self.enabled, call.canAnswer(at: Date()), let host = self.host else {
                        self.remoteEnded(call.id, reason: .unanswered)
                        return
                    }
                    let seconds = min(45, max(0, call.expiresAt.timeIntervalSinceNow))
                    self.expired[call.id] = Task { [weak self] in
                        do { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }
                        catch { return }
                        self?.remoteEnded(call.id, reason: .unanswered)
                    }
                    self.checking[call.id] = Task { [weak self] in
                        while !Task.isCancelled {
                            let ready = await host.verifyRingingCall(call.id)
                            guard !Task.isCancelled, let self,
                                  self.answering[call.id] == nil, !self.connected.contains(call.id) else { return }
                            if !ready {
                                self.remoteEnded(call.id, reason: .unanswered)
                                return
                            }
                            do { try await Task.sleep(nanoseconds: 1_500_000_000) }
                            catch { return }
                        }
                    }
                }
            }
        }) else { completion(); return }
    }
}

extension SystemCallCoordinator: @preconcurrency CXProviderDelegate {
    public func providerDidReset(_ provider: CXProvider) {
        for id in Array(calls.keys) { forget(id) }
        host?.resetCalls()
    }

    public func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
        let id = action.callUUID
        guard enabled, let call = calls[id], call.canAnswer(at: Date()),
              answering[id] == nil, !connected.contains(id), let host,
              var answerGate = answerGates[id], answerGate.beginAnswer() else { action.fail(); return }
        answerGates[id] = answerGate
        answering[id] = Task { [weak self] in
            do {
                try await host.prepareAnswer(id)
                guard !action.isComplete, !Task.isCancelled, let self, self.calls[id] != nil,
                      var answerGate = self.answerGates[id], answerGate.completeAnswer() else {
                    // End/reset paths already notified the host before cancelling this task.
                    // Do not emit a second finishCall when prepareAnswer returns late.
                    if !Task.isCancelled && !action.isComplete { host.finishCall(id) }
                    if !action.isComplete { action.fail() }
                    return
                }
                self.answerGates[id] = answerGate
                self.checking.removeValue(forKey: id)?.cancel()
                self.connected.insert(id)
                self.expired.removeValue(forKey: id)?.cancel()
                self.answering.removeValue(forKey: id)
                action.fulfill()
            } catch {
                if !action.isComplete { action.fail() }
                self?.remoteEnded(id, reason: .failed)
            }
        }
    }

    public func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
        if calls[action.callUUID] != nil {
            forget(action.callUUID)
            host?.finishCall(action.callUUID)
        }
        action.fulfill()
    }

    public func provider(_ provider: CXProvider, timedOutPerforming action: CXAction) {
        if !action.isComplete { action.fail() }
        if let action = action as? CXCallAction { remoteEnded(action.callUUID, reason: .failed) }
    }

    public func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
        host?.activateCallAudio(audioSession)
    }

    public func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
        host?.deactivateCallAudio(audioSession)
    }
}
#endif
