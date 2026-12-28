import Foundation

/// Main-actor-owned idempotency gate for PushKit delivery.
/// Active UUIDs are reserved once; terminal UUIDs remain suppressed for a bounded window.
public final class IncomingCallDeliveryGate {
    private let retentionInterval: TimeInterval
    private let maximumRecentEntries: Int
    private var active = Set<UUID>()
    private var recentlyEnded: [UUID: Date] = [:]

    public init(retentionInterval: TimeInterval = 120, maximumRecentEntries: Int = 256) {
        self.retentionInterval = max(1, retentionInterval)
        self.maximumRecentEntries = max(1, maximumRecentEntries)
    }

    /// Returns true only for the first eligible delivery of an unseen call UUID.
    public func reserve(_ id: UUID, now: Date = Date()) -> Bool {
        recentlyEnded = recentlyEnded.filter { $0.value > now }
        guard !active.contains(id), recentlyEnded[id] == nil else { return false }
        active.insert(id)
        return true
    }

    /// Reserves first, initializes app state second, and reports to the platform last.
    /// Both closures are synchronous so duplicate PushKit callbacks cannot interleave.
    @discardableResult
    public func reservePrepareAndReport(
        _ id: UUID,
        now: Date = Date(),
        prepare: (UUID) -> Void,
        report: (UUID) -> Void
    ) -> Bool {
        guard reserve(id, now: now) else { return false }
        prepare(id)
        report(id)
        return true
    }

    /// Suppress replay after any terminal path, including cancellation and provider reset.
    public func finish(_ id: UUID, now: Date = Date()) {
        guard active.remove(id) != nil else { return }
        recentlyEnded[id] = now.addingTimeInterval(retentionInterval)
        if recentlyEnded.count > maximumRecentEntries {
            let overflow = recentlyEnded.count - maximumRecentEntries
            for key in recentlyEnded.sorted(by: { $0.value < $1.value }).prefix(overflow).map(\.key) {
                recentlyEnded.removeValue(forKey: key)
            }
        }
    }

    public func isActive(_ id: UUID) -> Bool { active.contains(id) }
}
