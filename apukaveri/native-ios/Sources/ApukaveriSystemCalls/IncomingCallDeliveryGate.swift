import Foundation

/// Main-actor-owned idempotency gate for PushKit delivery.
/// Active UUIDs are reserved once; terminal UUIDs remain suppressed for a bounded window.
public final class IncomingCallDeliveryGate {
    private struct TerminalEntry {
        let expiresAt: Date
        let insertionOrder: UInt64
    }

    private let retentionInterval: TimeInterval
    private let maximumRecentEntries: Int
    private var active = Set<UUID>()
    private var recentlyEnded: [UUID: TerminalEntry] = [:]
    private var nextInsertionOrder: UInt64 = 0

    public init(retentionInterval: TimeInterval = 120, maximumRecentEntries: Int = 256) {
        self.retentionInterval = max(1, retentionInterval)
        self.maximumRecentEntries = max(1, maximumRecentEntries)
    }

    /// Returns true only for the first eligible delivery of an unseen call UUID.
    public func reserve(_ id: UUID, now: Date = Date()) -> Bool {
        recentlyEnded = recentlyEnded.filter { $0.value.expiresAt > now }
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
        nextInsertionOrder &+= 1
        recentlyEnded[id] = TerminalEntry(
            expiresAt: now.addingTimeInterval(retentionInterval),
            insertionOrder: nextInsertionOrder
        )
        if recentlyEnded.count > maximumRecentEntries {
            let overflow = recentlyEnded.count - maximumRecentEntries
            let oldest = recentlyEnded
                .sorted { $0.value.insertionOrder < $1.value.insertionOrder }
                .prefix(overflow)
                .map(\.key)
            for key in oldest { recentlyEnded.removeValue(forKey: key) }
        }
    }

    public func isActive(_ id: UUID) -> Bool { active.contains(id) }
}
