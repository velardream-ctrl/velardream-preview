import Foundation

/// Only opaque call identity and routing hints belong in the APNs payload.
public struct IncomingCall: Equatable, Sendable {
    public let id: UUID
    public let isVideo: Bool
    public let expiresAt: Date

    public init?(payload: [AnyHashable: Any]) {
        guard payload["type"] as? String == "apukaveri.incoming_call.v1",
              let rawID = payload["call_id"] as? String, let id = UUID(uuidString: rawID),
              let mode = payload["mode"] as? String, mode == "audio" || mode == "video",
              let expires = payload["expires_at_ms"] as? String,
              let millis = Int64(expires), millis > 0 else { return nil }
        self.id = id
        self.isVideo = mode == "video"
        self.expiresAt = Date(timeIntervalSince1970: Double(millis) / 1000)
    }

    /// Check locally as a courtesy, not as authorization. The server decides actual eligibility.
    public func canAnswer(at now: Date) -> Bool {
        expiresAt > now && expiresAt.timeIntervalSince(now) <= 120
    }
}
