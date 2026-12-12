// Add to the signed iOS app target alongside an iOS WebRTC.xcframework built from pinned upstream.
#if os(iOS) && canImport(WebRTC)
import AVFAudio
import Foundation
import WebRTC
import ApukaveriSystemCalls

@MainActor final class WebRTCAudioPeer: NativeAudioPeer {
    private let factory: RTCPeerConnectionFactory
    private var connection: RTCPeerConnection?
    private var track: RTCAudioTrack?
    private var closed = false
    private var activeAudioSession: AVAudioSession?
    init(factory: RTCPeerConnectionFactory) {
        self.factory = factory
        let rtc = RTCAudioSession.sharedInstance()
        rtc.useManualAudio = true
        rtc.isAudioEnabled = false
    }

    func answer(offer: String, useStun: Bool) async throws -> String {
        guard !closed, connection == nil else { throw PilotAudioCallError.unexpectedResponse }
        let config = RTCConfiguration()
        config.sdpSemantics = .unifiedPlan
        config.iceServers = useStun ? [RTCIceServer(urlStrings: ["stun:stun.cloudflare.com:3478"])] : []
        let constraints = RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil)
        guard let pc = factory.peerConnection(with: config, constraints: constraints, delegate: nil) else {
            throw PilotAudioCallError.unexpectedResponse
        }
        connection = pc
        let audio = factory.audioTrack(with: factory.audioSource(with: constraints), trackId: "apukaveri-voice")
        track = audio
        guard pc.add(audio, streamIds: ["apukaveri"]) != nil else { throw PilotAudioCallError.unexpectedResponse }
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            pc.setRemoteDescription(RTCSessionDescription(type: .offer, sdp: offer)) { error in
                if let error { continuation.resume(throwing: error) } else { continuation.resume() }
            }
        }
        let answer: RTCSessionDescription = try await withCheckedThrowingContinuation { continuation in
            pc.answer(for: constraints) { description, error in
                if let description { continuation.resume(returning: description) }
                else { continuation.resume(throwing: error ?? PilotAudioCallError.unexpectedResponse) }
            }
        }
        try Task.checkCancellation()
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            pc.setLocalDescription(answer) { error in
                if let error { continuation.resume(throwing: error) } else { continuation.resume() }
            }
        }
        // The current server exchanges complete SDP rather than separate trickle ICE messages.
        let deadline = Date().addingTimeInterval(8)
        while pc.iceGatheringState != .complete && Date() < deadline {
            try await Task.sleep(nanoseconds: 150_000_000)
        }
        guard !closed, let final = pc.localDescription?.sdp,
            final.contains("a=candidate:") else { throw PilotAudioCallError.noOffer }
        return final
    }

    func activate(_ session: AVAudioSession) {
        guard !closed else { return }
        let rtc = RTCAudioSession.sharedInstance()
        rtc.audioSessionDidActivate(session)
        activeAudioSession = session
        rtc.isAudioEnabled = true
    }
    func deactivate(_ session: AVAudioSession) {
        guard activeAudioSession != nil else { return }
        activeAudioSession = nil
        let rtc = RTCAudioSession.sharedInstance()
        rtc.isAudioEnabled = false
        rtc.audioSessionDidDeactivate(session)
    }
    func close() {
        closed = true
        if let session = activeAudioSession { deactivate(session) }
        else { RTCAudioSession.sharedInstance().isAudioEnabled = false }
        track?.isEnabled = false
        connection?.close()
        connection = nil
        track = nil
    }
}
#endif
