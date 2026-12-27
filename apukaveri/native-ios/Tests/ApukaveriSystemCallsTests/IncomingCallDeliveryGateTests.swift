import XCTest
@testable import ApukaveriSystemCalls

final class IncomingCallDeliveryGateTests: XCTestCase {
    func testDuplicateActiveDeliveryIsRejected() {
        let id = UUID()
        var gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)

        XCTAssertTrue(gate.reserve(id, now: now))
        XCTAssertTrue(gate.isActive(id))
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(0.1)))
    }

    func testCancelledOrEndedCallCannotBeReReportedDuringRetention() {
        let id = UUID()
        var gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)

        XCTAssertTrue(gate.reserve(id, now: now))
        gate.finish(id, now: now.addingTimeInterval(2))
        XCTAssertFalse(gate.isActive(id))
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(30)))
    }

    func testCallCanBeReservedAgainAfterTombstoneExpires() {
        let id = UUID()
        var gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)

        XCTAssertTrue(gate.reserve(id, now: now))
        gate.finish(id, now: now)
        XCTAssertFalse(gate.reserve(id, now: now.addingTimeInterval(119.999)))
        XCTAssertTrue(gate.reserve(id, now: now.addingTimeInterval(120)))
    }

    func testRecentTerminalSetRemainsBounded() {
        var gate = IncomingCallDeliveryGate(retentionInterval: 120, maximumRecentEntries: 2)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let ids = [UUID(), UUID(), UUID()]

        for (index, id) in ids.enumerated() {
            let finishedAt = now.addingTimeInterval(TimeInterval(index))
            XCTAssertTrue(gate.reserve(id, now: finishedAt))
            gate.finish(id, now: finishedAt)
        }

        let checkTime = now.addingTimeInterval(3)
        XCTAssertTrue(gate.reserve(ids[0], now: checkTime)) // earliest tombstone was evicted
        XCTAssertFalse(gate.reserve(ids[1], now: checkTime))
        XCTAssertFalse(gate.reserve(ids[2], now: checkTime))
    }
    func testDuplicateDeliveryInvokesFakeReporterExactlyOnce() {
        let id = UUID()
        var gate = IncomingCallDeliveryGate()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var reported: [UUID] = []

        XCTAssertTrue(gate.reserveAndReport(id, now: now) { reported.append($0) })
        XCTAssertFalse(gate.reserveAndReport(id, now: now.addingTimeInterval(0.1)) { reported.append($0) })

        XCTAssertEqual(reported, [id])
    }

    func testReplayAfterFinishDoesNotInvokeFakeReporterAgain() {
        let id = UUID()
        var gate = IncomingCallDeliveryGate(retentionInterval: 120)
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var reportCount = 0

        XCTAssertTrue(gate.reserveAndReport(id, now: now) { _ in reportCount += 1 })
        gate.finish(id, now: now.addingTimeInterval(1))
        XCTAssertFalse(gate.reserveAndReport(id, now: now.addingTimeInterval(30)) { _ in reportCount += 1 })

        XCTAssertEqual(reportCount, 1)
    }

}
