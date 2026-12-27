import Foundation

/// Main-actor-owned idempotency gate for PushKit delivery.
/// Active UUIDs are reserved once; terminal UUIDs remain suppressed for a bounded window.
public struct IncomingCallDeliveryGate {
    private let retentionInterval: TimeInterval
    private let maximumRecentEntries: Int
    private var active = Set<UUID>()
    private var recentlyEnded: [UUID: Date] = [:]

    public init(retentionInterval: TimeInterval = 120, maximumRecentEntries: Int = 256) {
        self.retentionInterval = max(1, retentionInterval)
        self.maximumRecentEntries = max(1, maximumRecentEntries)
    }

    /// Returns true only for the first eligible delivery of an unseen call UUID.
    public mutating func reserve(_ id: UUID, now: Date = Date()) -> Bool {
        recentlyEnded = recentlyEnded.filter { $0.value > now }
        guard !active.contains(id), recentlyEnded[id] == nil else { return false }
        active.insert(id)
        return true
    }

    /// Reserve before invoking the platform reporter. The closure is deliberately
    /// synchronous so a duplicate delivery cannot race a second report submission.
    @discardableResult
    public mutating func reserveAndReport(
        _ id: UUID,
        now: Date = Date(),
        report: (UUID) -> Void
    ) -> Bool {
        guard reserve(id, now: now) else { return false }
        report(id)
        return true
    }

    /// Suppress replay after any terminal path, including cancellation and provider reset.
    public mutating func finish(_ id: UUID, now: Date = Date()) {
        guard active.remove(id) != nil else { return }
        recentlyEnded[id] = now.addingTimeInterval(retentionInterval)
        if recentlyEnded.count > maximumRecentEntries {
            let overflow = recentlyEnded.count - maximumRecentEntries
            for key in recentlyEnded.sorted(by: { $0.value < $1.value }).prefix(overflow).map(\\.key) {
                recentlyEnded.removeValue(forKey: key)
            }
        }
    }

    public func isActive(_ id: UUID) -> Bool { active.contains(id) }
}
