import XCTest
@testable import ApukaveriSystemCalls

final class IncomingCallDeliveryGateTests: XCTestCase {
    func testDuplicateActiveDeliveryIsRejected() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)

        XCTAssertTrue(gate.reserve(id, now: now))
        XCTAssertTrue(gate.isActive(id))
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(0.1)))
    }

    func testCancelledOrEndedCallCannotBeReReportedDuringRetention() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)

        XCTAssertTrue(gate.reserve(id, now: now))
        gate.finish(id, now: now.addingTimeInterval(2))
        XCTAssertFalse(gate.isActive(id))
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(30)))
    }

    func testCallCanBeReservedAgainAfterTombstoneExpires() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)

        XCTAssertTrue(gate.reserve(id, now: now))
        gate.finish(id, now: now)
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(119.999)))
        XCTAssertTrue(gate.reserve(id, now: now.addingTimeInterval(120)))
    }

    func testRecentTerminalSetRemainsBounded() {
        let gate = IncomingCallDeliveryGate(retentionInterval: 120, maximumRecentEntries: 2)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let ids = [UUID(), UUID(), UUID()]

        for (index, id) in ids.enumerated() {
            let finishedAt = now.addingTimeInterval(TimeInterval(index))
            XCTAssertTrue(gate.reserve(id, now: finishedAt))
            gate.finish(id, now: finishedAt)
        }

        let checkTime = now.addingTimeInterval(3)
        XCTAssertTrue(gate.reserve(ids[0], now: checkTime))
        XCTAssertFalse(gate.reserve(ids[1], now: checkTime))
        XCTAssertFalse(gate.reserve(ids[2], now: checkTime))
    }

    func testEqualTimestampEvictsOldestTerminalEntryDeterministically() {
        let gate = IncomingCallDeliveryGate(retentionInterval: 120, maximumRecentEntries: 2)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let ids = [UUID(), UUID(), UUID()]

        for id in ids {
            XCTAssertTrue(gate.reserve(id, now: now))
            gate.finish(id, now: now)
        }

        // All expirations are equal; insertion order, not dictionary iteration order,
        // determines which tombstone is evicted when the bounded set overflows.
        XCTAssertTrue(gate.reserve(ids[0], now: now.addingTimeInterval(1)))
        XCTAssertFalse(gate.reserve(ids[1], now: now.addingTimeInterval(1)))
        XCTAssertFalse(gate.reserve(ids[2], now: now.addingTimeInterval(1)))
    }

    func testRepeatedFinishDoesNotRefreshOrReorderTerminalEntry() {
        let gate = IncomingCallDeliveryGate(retentionInterval: 120, maximumRecentEntries: 2)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let first = UUID()
        let second = UUID()
        let third = UUID()

        for id in [first, second] {
            XCTAssertTrue(gate.reserve(id, now: now))
            gate.finish(id, now: now)
        }
        // A duplicate terminal callback must not create a new insertion order.
        gate.finish(first, now: now.addingTimeInterval(10))
        XCTAssertTrue(gate.reserve(third, now: now))
        gate.finish(third, now: now)

        let checkTime = now.addingTimeInterval(11)
        XCTAssertTrue(gate.reserve(first, now: checkTime))
        XCTAssertFalse(gate.reserve(second, now: checkTime))
        XCTAssertFalse(gate.reserve(third, now: checkTime))
    }

    func testDuplicateDeliveryInvokesFakeReporterExactlyOnce() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var reported: [UUID] = []

        XCTAssertTrue(gate.reserve(id, now: now))
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(0.1)))
        if gate.isActive(id) { reported.append(id) }
        XCTAssertEqual(reported, [id])
    }

    func testReplayAfterFinishDoesNotInvokeFakeReporterAgain() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var reportCount = 0

        XCTAssertTrue(gate.reserve(id, now: now))
        reportCount += 1
        gate.finish(id, now: now.addingTimeInterval(1))
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(30)))
        XCTAssertEqual(reportCount, 1)
    }

    func testPrepareRunsAfterReservationAndBeforeReport() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var events: [String] = []

        XCTAssertTrue(gate.reservePrepareAndReport(id, now: now, prepare: { reservedID in
            XCTAssertEqual(reservedID, id)
            XCTAssertTrue(gate.isActive(id))
            events.append("prepare")
        }, report: { reportedID in
            XCTAssertEqual(reportedID, id)
            XCTAssertTrue(gate.isActive(id))
            events.append("report")
        }))
        XCTAssertEqual(events, ["prepare", "report"])
    }

    func testDuplicateDoesNotPrepareOrReportAgain() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var prepared = 0
        var reported = 0

        XCTAssertTrue(gate.reservePrepareAndReport(id, now: now, prepare: { _ in prepared += 1 }, report: { _ in reported += 1 }))
        XCTAssertFalse(gate.reservePrepareAndReport(id, now: now.addingTimeInterval(0.1), prepare: { _ in prepared += 1 }, report: { _ in reported += 1 }))
        XCTAssertEqual(prepared, 1)
        XCTAssertEqual(reported, 1)
    }

    func testTerminalReplaySkipsPreparationAndReport() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var callbackCount = 0

        XCTAssertTrue(gate.reservePrepareAndReport(id, now: now, prepare: { _ in callbackCount += 1 }, report: { _ in callbackCount += 1 }))
        gate.finish(id, now: now.addingTimeInterval(1))
        XCTAssertFalse(gate.reservePrepareAndReport(id, now: now.addingTimeInterval(30), prepare: { _ in callbackCount += 1 }, report: { _ in callbackCount += 1 }))
        XCTAssertEqual(callbackCount, 2)
    }

    func testReentrantDuplicateDuringPrepareIsRejectedBeforeNestedCallbacks() {
        let id = UUID()
        let gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var events: [String] = []
        var nestedAccepted = true

        XCTAssertTrue(gate.reservePrepareAndReport(id, now: now, prepare: { _ in
            events.append("prepare")
            nestedAccepted = gate.reservePrepareAndReport(
                id,
                now: now,
                prepare: { _ in events.append("nested-prepare") },
                report: { _ in events.append("nested-report") }
            )
        }, report: { _ in
            events.append("report")
        }))

        XCTAssertFalse(nestedAccepted)
        XCTAssertEqual(events, ["prepare", "report"])
        XCTAssertTrue(gate.isActive(id))
    }

    func testExpiredTombstoneIsPrunedBeforeCapacityEviction() {
        let gate = IncomingCallDeliveryGate(retentionInterval: 120, maximumRecentEntries: 2)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let expired = UUID()
        let oldestLive = UUID()
        let newerLive = UUID()
        let next = UUID()

        XCTAssertTrue(gate.reserve(expired, now: now))
        gate.finish(expired, now: now)
        XCTAssertTrue(gate.reserve(oldestLive, now: now.addingTimeInterval(10)))
        gate.finish(oldestLive, now: now.addingTimeInterval(10))

        // At the exact expiry boundary, reserve() must prune the first tombstone
        // before the next terminal entry is inserted and capacity is evaluated.
        let boundary = now.addingTimeInterval(120)
        XCTAssertTrue(gate.reserve(newerLive, now: boundary))
        gate.finish(newerLive, now: boundary)

        XCTAssertTrue(gate.reserve(next, now: boundary.addingTimeInterval(1)))
        gate.finish(next, now: boundary.addingTimeInterval(1))

        let check = boundary.addingTimeInterval(2)
        XCTAssertTrue(gate.reserve(expired, now: check))
        XCTAssertTrue(gate.reserve(oldestLive, now: check))
        XCTAssertFalse(gate.reserve(newerLive, now: check))
        XCTAssertFalse(gate.reserve(next, now: check))
    }
}
