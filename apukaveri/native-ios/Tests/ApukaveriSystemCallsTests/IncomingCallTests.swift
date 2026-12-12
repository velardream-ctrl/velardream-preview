import XCTest
@testable import ApukaveriSystemCalls

final class IncomingCallTests: XCTestCase {
    let now = Date(timeIntervalSince1970: 1_800_000_000)
    let id = UUID()
    func envelope(mode: String = "video", expires: String = "1800000045000", type: String = "apukaveri.incoming_call.v1") -> [AnyHashable: Any] {
        ["type": type, "call_id": id.uuidString, "mode": mode, "expires_at_ms": expires]
    }
    func testFreshCall() throws {
        let call = try XCTUnwrap(IncomingCall(payload: envelope()))
        XCTAssertEqual(call.id, id)
        XCTAssertTrue(call.isVideo)
        XCTAssertTrue(call.canAnswer(at: now))
    }
    func testAudioAndExpiry() throws {
        let call = try XCTUnwrap(IncomingCall(payload: envelope(mode: "audio", expires: "1800000000000")))
        XCTAssertFalse(call.isVideo)
        XCTAssertFalse(call.canAnswer(at: now))
    }
    func testRejectsWrongTypeAndMode() {
        XCTAssertNil(IncomingCall(payload: envelope(type: "chat")))
        XCTAssertNil(IncomingCall(payload: envelope(mode: "other")))
        XCTAssertNil(IncomingCall(payload: ["call_id": "malformed"]))
    }
    func testFarFutureIsNotAnswerable() throws {
        let call = try XCTUnwrap(IncomingCall(payload: envelope(expires: "1800001234000")))
        XCTAssertFalse(call.canAnswer(at: now))
    }
}
