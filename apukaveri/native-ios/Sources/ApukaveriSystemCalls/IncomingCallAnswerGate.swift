import Foundation

/// One-way answer lifecycle gate. A terminal call can never become connected
/// when an asynchronous prepareAnswer operation returns late.
public struct IncomingCallAnswerGate {
    private enum Phase {
        case ringing
        case preparing
        case connected
        case ended
    }

    private var phase: Phase = .ringing

    /// Only the first answer action may begin preparation.
    public mutating func beginAnswer() -> Bool {
        guard phase == .ringing else { return false }
        phase = .preparing
        return true
    }

    /// Called for cancellation, remote end, timeout or provider reset.
    public mutating func cancel() {
        phase = .ended
    }

    /// A late async completion is rejected after any terminal transition.
    public mutating func completeAnswer() -> Bool {
        guard phase == .preparing else { return false }
        phase = .connected
        return true
    }

    public var isPreparingAnswer: Bool { phase == .preparing }
    public var isConnected: Bool { phase == .connected }
}
