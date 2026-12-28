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
        XCTAssertFalse(gate.isConnected)
        XCTAssertFalse(gate.beginAnswer())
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

    func testCancellationWhileRingingPreventsLaterAnswer() {
        var gate = IncomingCallAnswerGate()

        // Simulates a remote end, timeout or provider reset before the user answers.
        gate.cancel()
        gate.cancel() // Repeated terminal callbacks must remain harmless.

        XCTAssertFalse(gate.beginAnswer())
        XCTAssertFalse(gate.completeAnswer())
        XCTAssertFalse(gate.isConnected)
    }
}
