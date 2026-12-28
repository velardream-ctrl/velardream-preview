import XCTest
@testable import ApukaveriSystemCalls

final class IncomingCallAnswerGateTests: XCTestCase {
    func testOnlyOneAnswerActionCanBegin() {
        var gate = IncomingCallAnswerGate()
        XCTAssertTrue(gate.beginAnswer())
        XCTAssertFalse(gate.beginAnswer())
        XCTAssertFalse(gate.isConnected)
    }

    func testCancellationBeforeAsyncCompletionRejectsLateAnswer() {
        var gate = IncomingCallAnswerGate()
        XCTAssertTrue(gate.beginAnswer())

        // Simulates CXEndCallAction / provider reset while prepareAnswer is suspended.
        gate.cancel()

        XCTAssertFalse(gate.completeAnswer())
        // A duplicate/late async callback must remain terminal as well.
        XCTAssertFalse(gate.completeAnswer())
        XCTAssertFalse(gate.isConnected)
        XCTAssertFalse(gate.beginAnswer())
    }

    func testPreparingAnswerIsObservableOnlyWhilePreparationIsPending() {
        var gate = IncomingCallAnswerGate()
        XCTAssertTrue(gate.beginAnswer())
        XCTAssertTrue(gate.isPreparingAnswer)

        gate.cancel()
        XCTAssertFalse(gate.isPreparingAnswer)
        XCTAssertFalse(gate.isConnected)
    }

    func testSuccessfulPreparationTransitionsToConnectedExactlyOnce() {
        var gate = IncomingCallAnswerGate()
        XCTAssertTrue(gate.beginAnswer())
        XCTAssertTrue(gate.completeAnswer())
        XCTAssertTrue(gate.isConnected)
        XCTAssertFalse(gate.completeAnswer())
        XCTAssertFalse(gate.beginAnswer())
    }

    func testCancellationAfterConnectionIsTerminal() {
        var gate = IncomingCallAnswerGate()
        XCTAssertTrue(gate.beginAnswer())
        XCTAssertTrue(gate.completeAnswer())

        gate.cancel()

        XCTAssertFalse(gate.isConnected)
        XCTAssertFalse(gate.completeAnswer())
    }
}
