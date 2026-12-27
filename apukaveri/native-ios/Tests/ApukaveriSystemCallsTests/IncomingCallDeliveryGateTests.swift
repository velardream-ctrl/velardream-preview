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

        for id in ids {
            XCTAssertTrue(gate.reserve(id, now: now))
            gate.finish(id, now: now)
        }

        XCTAssertTrue(gate.reserve(ids[0], now: now.addingTimeInterval(1)))
        XCTAssertFalse(gate.reserve(ids[1], now: now.addingTimeInterval(1)))
        XCTAssertFalse(gate.reserve(ids[2], now: now.addingTimeInterval(1)))
    }
}
