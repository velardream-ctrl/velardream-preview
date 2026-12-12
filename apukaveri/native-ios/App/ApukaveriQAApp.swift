import AVFAudio
import CallKit
import SwiftUI
import UIKit
import WebRTC
import ApukaveriSystemCalls

@MainActor final class CallPilot: ObservableObject {
    @Published private(set) var signedIn = false
    @Published private(set) var busy = false
    @Published private(set) var status = ""
    @Published private(set) var microphoneGranted = false

    private let host: PilotAudioCallHost
    private let coordinator: SystemCallCoordinator

    init() {
        RTCInitializeSSL()
        let factory = RTCPeerConnectionFactory()
        let host = PilotAudioCallHost(cookies: {
            guard let token = try QASession.read() else { throw PilotAudioCallError.unauthenticated }
            return "ak_session=\(token)"
        }, makePeer: { WebRTCAudioPeer(factory: factory) })
        let coordinator = SystemCallCoordinator(host: host)
        self.host = host
        self.coordinator = coordinator
        host.onEndFromServer = { [weak coordinator] in coordinator?.remoteEnded($0) }
        host.onFailure = { [weak coordinator] in coordinator?.remoteEnded($0, reason: .failed) }
        host.onRegistration = { [weak self] success in
            guard let self, self.signedIn, !self.busy else { return }
            self.status = success ? "VoIP device registered in QA." : "VoIP registration failed. Check the QA session and relay configuration."
        }
        refreshMicrophone()
    }

    func restore() {
        guard !signedIn, !busy else { return }
        do {
            if try QASession.read() != nil {
                signedIn = true
                register()
            }
        } catch {
            status = "Could not read the QA session from Keychain."
        }
    }

    func signIn(email: String, password: String) async {
        guard !busy, !signedIn else { return }
        busy = true
        defer { busy = false }
        do {
            let token = try await host.signIn(email: email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased(),
                                              password: password)
            try QASession.save(token)
            signedIn = true
            register()
        } catch {
            status = "QA sign-in failed. Check the synthetic account and sandbox connection."
        }
    }

    func signOut() async {
        guard !busy, signedIn else { return }
        busy = true
        defer { busy = false }
        coordinator.stop()
        do {
            try await host.signOut()
            try QASession.remove()
            signedIn = false
            status = "Signed out of QA."
        } catch {
            status = "Sign-out could not complete. Retry while the QA server is reachable."
        }
    }

    func register() {
        guard signedIn else { return }
        status = "Waiting for PushKit registration…"
        coordinator.start()
    }

    func refreshMicrophone() {
        microphoneGranted = AVAudioSession.sharedInstance().recordPermission == .granted
    }

    func requestMicrophone() {
        AVAudioSession.sharedInstance().requestRecordPermission { [weak self] granted in
            Task { @MainActor in self?.microphoneGranted = granted }
        }
    }
}

@MainActor final class CallPilotDelegate: NSObject, UIApplicationDelegate {
    let pilot = CallPilot()

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        pilot.restore()
        return true
    }

    func applicationProtectedDataDidBecomeAvailable(_ application: UIApplication) {
        pilot.restore()
    }
}

@main @MainActor struct ApukaveriQAApp: App {
    @UIApplicationDelegateAdaptor(CallPilotDelegate.self) private var delegate

    var body: some Scene {
        WindowGroup { CallPilotView(pilot: delegate.pilot) }
    }
}

@MainActor private struct CallPilotView: View {
    @ObservedObject var pilot: CallPilot
    @Environment(\.scenePhase) private var phase
    @State private var email = ""
    @State private var password = ""

    var body: some View {
        NavigationView {
            Form {
                if pilot.signedIn {
                    Section("Incoming audio calls") {
                        Text(pilot.microphoneGranted ? "Microphone allowed" : "Microphone permission needed")
                        if !pilot.microphoneGranted {
                            Button("Allow microphone", action: pilot.requestMicrophone)
                        }
                        Button("Retry VoIP registration", action: pilot.register)
                    }
                    Button("Sign out", role: .destructive) {
                        Task { await pilot.signOut() }
                    }
                } else {
                    Section("Synthetic QA account") {
                        TextField("Email", text: $email)
                            .keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                        SecureField("Password", text: $password)
                        Button("Sign in") {
                            let enteredPassword = password
                            password = ""
                            Task { await pilot.signIn(email: email, password: enteredPassword) }
                        }
                        .disabled(email.isEmpty || password.isEmpty)
                    }
                }
                if !pilot.status.isEmpty { Text(pilot.status) }
            }
            .disabled(pilot.busy)
            .navigationTitle("Apukaveri QA")
        }
        .navigationViewStyle(.stack)
        .onChange(of: phase) { phase in
            if phase == .active { pilot.refreshMicrophone() }
        }
    }
}
