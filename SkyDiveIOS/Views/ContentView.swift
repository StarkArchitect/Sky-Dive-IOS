import PhotosUI
import SwiftUI
import UIKit
#if canImport(FoundationModels)
import FoundationModels
#endif

private enum SkyDivePalette {
    static let background = Color(red: 0.035, green: 0.055, blue: 0.095)
    static let surface = Color(red: 0.075, green: 0.105, blue: 0.155)
    static let surfaceRaised = Color(red: 0.105, green: 0.145, blue: 0.205)
    static let accent = Color(red: 0.30, green: 0.86, blue: 0.91)
    static let accentBlue = Color(red: 0.30, green: 0.55, blue: 0.98)
    static let muted = Color(red: 0.60, green: 0.67, blue: 0.76)
    static let danger = Color(red: 1.0, green: 0.43, blue: 0.40)
}

struct ContentView: View {
    @StateObject private var voice = VoiceInputManager()
    @Environment(\.openURL) private var openURL

    @AppStorage("providerBaseURL") private var apiBaseURL = "https://openrouter.ai/api/v1"
    @AppStorage("providerModel") private var model = "openrouter/auto"
    @AppStorage("aiProviderMode") private var aiProviderMode = "on_device"

    @State private var draft = ""
    @State private var selectedPhoto: PhotosPickerItem?
    @State private var screenshotJPEG: Data?
    @State private var plan: AgentPlan?
    @State private var mode: AgentMode = .preview
    @State private var isThinking = false
    @State private var isSettingsPresented = false
    @State private var alertMessage: String?
    @State private var shortcutAwaitingApproval: AgentAction?
    @State private var completedActions = Set<String>()
    @State private var handedOffActions = Set<String>()

    private var hasAPIKey: Bool { KeychainStore.readAPIKey() != nil }

    private var localModelIsAvailable: Bool {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            return OnDevicePlanner.isAvailable
        }
        #endif
        return false
    }

    private var providerIsReady: Bool {
        aiProviderMode == "on_device" ? localModelIsAvailable : hasAPIKey
    }

    private var providerStatus: String {
        if aiProviderMode == "on_device" {
            return localModelIsAvailable ? "ON-DEVICE APPLE INTELLIGENCE READY" : "ON-DEVICE MODEL NOT READY"
        }
        return hasAPIKey ? "CLOUD AI CONNECTION READY" : "SET UP YOUR CLOUD AI KEY"
    }

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [SkyDivePalette.background, Color(red: 0.045, green: 0.09, blue: 0.15)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    header
                    hero
                    modeSelector
                    screenshotSection

                    if let voiceError = voice.errorMessage {
                        MessageBanner(text: voiceError, isError: true)
                    }

                    if let alertMessage {
                        MessageBanner(text: alertMessage, isError: true)
                    }

                    if isThinking {
                        thinkingCard
                    }

                    if let plan {
                        planSection(plan)
                    } else {
                        welcomeCard
                    }

                    privacyFooter
                }
                .padding(.horizontal, 20)
                .padding(.top, 14)
                .padding(.bottom, 24)
            }
            .scrollIndicators(.hidden)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            composer
        }
        .preferredColorScheme(.dark)
        .sheet(isPresented: $isSettingsPresented) {
            SettingsView()
        }
        .confirmationDialog(
            "Open this Apple Shortcut?",
            isPresented: Binding(
                get: { shortcutAwaitingApproval != nil },
                set: { if !$0 { shortcutAwaitingApproval = nil } }
            ),
            titleVisibility: .visible
        ) {
            Button("Continue to Shortcuts") {
                if let action = shortcutAwaitingApproval {
                    openDestination(for: action)
                }
                shortcutAwaitingApproval = nil
            }
            Button("Cancel", role: .cancel) {
                shortcutAwaitingApproval = nil
            }
        } message: {
            Text("This hands the supplied text to a Shortcut you created. Review that Shortcut's actions in Apple's Shortcuts app; it may affect other apps or data.")
        }
        .onChange(of: voice.transcript) { _, transcript in
            if !transcript.isEmpty {
                draft = transcript
            }
        }
        .onChange(of: selectedPhoto) { _, item in
            guard let item else { return }
            Task {
                do {
                    guard let data = try await item.loadTransferable(type: Data.self),
                          let jpeg = ScreenCaptureService.normalizeJPEG(data) else {
                        alertMessage = "That photo could not be loaded. Choose another image."
                        return
                    }
                    screenshotJPEG = jpeg
                    alertMessage = nil
                } catch {
                    alertMessage = "Could not load the selected image: \(error.localizedDescription)"
                }
            }
        }
    }

    private var header: some View {
        HStack(spacing: 12) {
            ZStack {
                RoundedRectangle(cornerRadius: 15, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [SkyDivePalette.accent, SkyDivePalette.accentBlue],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                Image(systemName: "sparkle")
                    .font(.system(size: 22, weight: .bold))
                    .foregroundStyle(SkyDivePalette.background)
            }
            .frame(width: 48, height: 48)

            VStack(alignment: .leading, spacing: 2) {
                Text("SKY-DIVE")
                    .font(.system(size: 16, weight: .heavy, design: .rounded))
                    .tracking(2.2)
                    .foregroundStyle(.white)
                Text("YOUR iPHONE AI COMPANION")
                    .font(.system(size: 9, weight: .semibold, design: .rounded))
                    .tracking(1.5)
                    .foregroundStyle(SkyDivePalette.muted)
            }

            Spacer()

            Button {
                isSettingsPresented = true
            } label: {
                Image(systemName: "slider.horizontal.3")
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 44, height: 44)
                    .background(SkyDivePalette.surface, in: Circle())
                    .overlay(Circle().stroke(.white.opacity(0.08), lineWidth: 1))
            }
            .accessibilityLabel("Settings")
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Circle()
                    .fill(providerIsReady ? SkyDivePalette.accent : Color.orange)
                    .frame(width: 7, height: 7)
                Text(providerStatus)
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .tracking(1.6)
                    .foregroundStyle(providerIsReady ? SkyDivePalette.accent : .orange)
            }

            Text("Talk to your\niPhone.")
                .font(.system(size: 39, weight: .bold, design: .rounded))
                .tracking(-1.4)
                .foregroundStyle(.white)
                .fixedSize(horizontal: false, vertical: true)

            Text("Ask a question, share what’s on screen, or plan your next action.")
                .font(.system(size: 15, weight: .regular))
                .foregroundStyle(SkyDivePalette.muted)
                .lineSpacing(4)
        }
        .padding(.top, 12)
    }

    private var modeSelector: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("OPERATING MODE")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .tracking(1.5)
                    .foregroundStyle(SkyDivePalette.muted)
                Spacer()
                Text(mode.subtitle)
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(SkyDivePalette.accent)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
            }

            HStack(spacing: 6) {
                ForEach(AgentMode.allCases) { option in
                    Button {
                        mode = option
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: icon(for: option))
                                .font(.system(size: 12, weight: .semibold))
                            Text(option.title)
                                .font(.system(size: 13, weight: .semibold))
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .foregroundStyle(mode == option ? SkyDivePalette.background : SkyDivePalette.muted)
                        .background(
                            mode == option ? SkyDivePalette.accent : SkyDivePalette.surface,
                            in: RoundedRectangle(cornerRadius: 12, style: .continuous)
                        )
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    private var screenshotSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("SCREEN CONTEXT")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .tracking(1.5)
                    .foregroundStyle(SkyDivePalette.muted)
                Spacer()
                Text(screenshotJPEG == nil ? "OPTIONAL" : "IMAGE ATTACHED")
                    .font(.system(size: 9, weight: .bold, design: .rounded))
                    .tracking(1)
                    .foregroundStyle(screenshotJPEG == nil ? SkyDivePalette.muted : SkyDivePalette.accent)
            }

            HStack(spacing: 10) {
                PhotosPicker(selection: $selectedPhoto, matching: .images) {
                    Label("Choose screenshot", systemImage: "photo")
                        .frame(maxWidth: .infinity)
                        .font(.system(size: 12, weight: .semibold))
                        .padding(.vertical, 12)
                        .background(SkyDivePalette.surfaceRaised, in: RoundedRectangle(cornerRadius: 12))
                }
                .buttonStyle(.plain)

                Button {
                    if let captured = ScreenCaptureService.captureCurrentAppWindow() {
                        screenshotJPEG = captured
                        alertMessage = nil
                    } else {
                        alertMessage = "Sky-Dive could not capture its current app window."
                    }
                } label: {
                    Label("Capture this app", systemImage: "viewfinder")
                        .frame(maxWidth: .infinity)
                        .font(.system(size: 12, weight: .semibold))
                        .padding(.vertical, 12)
                        .background(SkyDivePalette.surfaceRaised, in: RoundedRectangle(cornerRadius: 12))
                }
                .buttonStyle(.plain)
            }
            .foregroundStyle(.white)

            if let screenshotJPEG, let image = UIImage(data: screenshotJPEG) {
                HStack(spacing: 12) {
                    Image(uiImage: image)
                        .resizable()
                        .scaledToFill()
                        .frame(width: 74, height: 58)
                        .clipShape(RoundedRectangle(cornerRadius: 9))
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Screenshot ready")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(.white)
                        Text("Sent only when you submit a request.")
                            .font(.system(size: 10))
                            .foregroundStyle(SkyDivePalette.muted)
                    }
                    Spacer()
                    Button {
                        self.screenshotJPEG = nil
                        selectedPhoto = nil
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.system(size: 20))
                            .foregroundStyle(SkyDivePalette.muted)
                    }
                    .accessibilityLabel("Remove screenshot")
                }
                .padding(10)
                .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 14))
            }
        }
    }

    private var welcomeCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                Image(systemName: "waveform")
                    .foregroundStyle(SkyDivePalette.accent)
                Text("READY WHEN YOU ARE")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .tracking(1.3)
                    .foregroundStyle(SkyDivePalette.accent)
            }

            Text(aiProviderMode == "on_device"
                 ? (localModelIsAvailable ? "On-device AI is ready" : "Apple Intelligence is not ready yet")
                 : (hasAPIKey ? "Try a request" : "Connect your AI provider"))
                .font(.system(size: 19, weight: .bold, design: .rounded))
                .foregroundStyle(.white)

            Text(aiProviderMode == "on_device"
                 ? (localModelIsAvailable
                    ? "Runs with Apple's built-in model. Text and attached screenshots stay on your iPhone. Try: “Explain what is visible in this screenshot.”"
                    : "The on-device model may still be downloading or Apple Intelligence may need setup. You can switch to a cloud provider in Settings.")
                 : (hasAPIKey
                    ? "For example: “Find the official website for Apple support and open it.”"
                    : "Add an OpenRouter or other OpenAI-compatible API key in Settings. Your key is stored in the iOS Keychain."))
                .font(.system(size: 13))
                .foregroundStyle(SkyDivePalette.muted)
                .lineSpacing(4)

            if !providerIsReady {
                Button {
                    isSettingsPresented = true
                } label: {
                    Text("Configure AI")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(SkyDivePalette.background)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(SkyDivePalette.accent, in: Capsule())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 19, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 19).stroke(.white.opacity(0.06), lineWidth: 1))
    }

    private var thinkingCard: some View {
        HStack(spacing: 12) {
            ProgressView().tint(SkyDivePalette.accent)
            VStack(alignment: .leading, spacing: 3) {
                Text("Planning your request")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(.white)
                Text("Checking which iOS actions are supported…")
                    .font(.system(size: 11))
                    .foregroundStyle(SkyDivePalette.muted)
            }
            Spacer()
        }
        .padding(16)
        .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 16))
    }

    private func planSection(_ plan: AgentPlan) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("AGENT PLAN")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .tracking(1.5)
                    .foregroundStyle(SkyDivePalette.accent)
                Spacer()
                Text("\(plan.actions.count) PROPOSED")
                    .font(.system(size: 9, weight: .bold, design: .rounded))
                    .tracking(1)
                    .foregroundStyle(SkyDivePalette.muted)
            }

            VStack(alignment: .leading, spacing: 9) {
                Text(plan.title)
                    .font(.system(size: 19, weight: .bold, design: .rounded))
                    .foregroundStyle(.white)
                Text(plan.response)
                    .font(.system(size: 13))
                    .foregroundStyle(SkyDivePalette.muted)
                    .lineSpacing(4)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(17)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 17))

            if plan.actions.isEmpty {
                Text("No external action was proposed. Sky-Dive will not pretend it can control unsupported parts of iOS.")
                    .font(.system(size: 12))
                    .foregroundStyle(SkyDivePalette.muted)
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 14))
            } else {
                ForEach(plan.actions) { action in
                    ActionCard(
                        action: action,
                        mode: mode,
                        isCompleted: completedActions.contains(action.id),
                        isHandedOff: handedOffActions.contains(action.id),
                        onRun: { handle(action) }
                    )
                }
            }
        }
    }

    private var privacyFooter: some View {
        HStack(alignment: .top, spacing: 8) {
            Image(systemName: "lock.shield")
                .font(.system(size: 12))
                .foregroundStyle(SkyDivePalette.accent)
            Text(aiProviderMode == "on_device"
                 ? "On-device AI keeps your request and attached screenshot on this iPhone. Speech may be processed by Apple when on-device recognition is unavailable. iOS does not let Sky-Dive tap or read other apps."
                 : "Cloud AI sends only the text and optional screenshot you submit to your selected provider. Speech may be processed by Apple when on-device recognition is unavailable. Sky-Dive cannot tap or read other apps.")
                .font(.system(size: 10))
                .foregroundStyle(SkyDivePalette.muted)
                .lineSpacing(3)
        }
        .padding(.top, 2)
    }

    private var composer: some View {
        VStack(spacing: 10) {
            HStack(alignment: .bottom, spacing: 10) {
                Button {
                    if voice.isListening {
                        voice.stopListening()
                        if !voice.transcript.isEmpty {
                            draft = voice.transcript
                        }
                    } else {
                        Task { await voice.startListening() }
                    }
                } label: {
                    ZStack {
                        Circle()
                            .fill(voice.isListening ? SkyDivePalette.danger : SkyDivePalette.surfaceRaised)
                            .frame(width: 48, height: 48)
                        Image(systemName: voice.isListening ? "stop.fill" : "mic.fill")
                            .font(.system(size: 18, weight: .semibold))
                            .foregroundStyle(.white)
                    }
                }
                .buttonStyle(.plain)
                .accessibilityLabel(voice.isListening ? "Stop listening" : "Start voice input")

                TextField("Ask Sky-Dive anything…", text: $draft, axis: .vertical)
                    .font(.system(size: 14))
                    .lineLimit(1...4)
                    .textInputAutocapitalization(.sentences)
                    .autocorrectionDisabled(false)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 13)
                    .frame(minHeight: 48)
                    .background(SkyDivePalette.surfaceRaised, in: RoundedRectangle(cornerRadius: 15))

                Button(action: submitRequest) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 15)
                            .fill(SkyDivePalette.accent)
                            .frame(width: 48, height: 48)
                        if isThinking {
                            ProgressView().tint(SkyDivePalette.background)
                        } else {
                            Image(systemName: "arrow.up")
                                .font(.system(size: 18, weight: .bold))
                                .foregroundStyle(SkyDivePalette.background)
                        }
                    }
                }
                .buttonStyle(.plain)
                .disabled(isThinking || draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                .opacity(isThinking || draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? 0.55 : 1)
                .accessibilityLabel("Send request")
            }

            if voice.isListening {
                HStack(spacing: 7) {
                    Circle().fill(SkyDivePalette.danger).frame(width: 6, height: 6)
                    Text("LISTENING — TAP THE MIC TO STOP")
                        .font(.system(size: 9, weight: .bold, design: .rounded))
                        .tracking(1.1)
                        .foregroundStyle(SkyDivePalette.danger)
                    Spacer()
                }
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 12)
        .padding(.bottom, 10)
        .background(.ultraThinMaterial)
        .overlay(alignment: .top) {
            Rectangle().fill(.white.opacity(0.08)).frame(height: 1)
        }
    }

    private func icon(for option: AgentMode) -> String {
        switch option {
        case .guide: return "lightbulb"
        case .preview: return "eye"
        case .act: return "hand.tap"
        }
    }

    private func submitRequest() {
        let requestText = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !requestText.isEmpty else { return }
        if aiProviderMode == "cloud" && KeychainStore.readAPIKey() == nil {
            alertMessage = "Add your API key in Settings first."
            isSettingsPresented = true
            return
        }

        isThinking = true
        alertMessage = nil
        plan = nil
        completedActions.removeAll()
        handedOffActions.removeAll()

        Task {
            do {
                let result: AgentPlan
                if aiProviderMode == "on_device" {
                    #if canImport(FoundationModels)
                    if #available(iOS 26.0, *) {
                        result = try await OnDevicePlanner().createPlan(
                            requestText: requestText,
                            imageJPEG: screenshotJPEG
                        )
                    } else {
                        throw PlannerError.onDeviceUnavailable
                    }
                    #else
                    throw PlannerError.onDeviceUnavailable
                    #endif
                } else {
                    guard let key = KeychainStore.readAPIKey() else {
                        throw PlannerError.missingConfiguration
                    }
                    result = try await CompatibleChatClient().createPlan(
                        requestText: requestText,
                        imageJPEG: screenshotJPEG,
                        apiBaseURL: apiBaseURL,
                        model: model,
                        apiKey: key
                    )
                }
                plan = result
                draft = ""
            } catch {
                alertMessage = error.localizedDescription
            }
            isThinking = false
        }
    }

    private func handle(_ action: AgentAction) {
        guard mode == .act, ActionPolicy.issue(for: action) == nil else { return }

        if action.kind == "run_shortcut" {
            shortcutAwaitingApproval = action
        } else if action.kind == "copy_text" {
            UIPasteboard.general.string = action.value
            completedActions.insert(action.id)
        } else {
            openDestination(for: action)
        }
    }

    private func openDestination(for action: AgentAction) {
        guard let url = ActionPolicy.destination(for: action) else {
            alertMessage = ActionPolicy.issue(for: action) ?? "This action cannot be opened."
            return
        }

        openURL(url) { accepted in
            Task { @MainActor in
                guard accepted else {
                    alertMessage = "iOS could not open that destination."
                    return
                }
                if action.kind == "run_shortcut" {
                    handedOffActions.insert(action.id)
                    alertMessage = "Shortcuts opened. Review the Shortcut and tap Run there to finish the hand-off."
                } else {
                    completedActions.insert(action.id)
                }
            }
        }
    }
}

private struct ActionCard: View {
    let action: AgentAction
    let mode: AgentMode
    let isCompleted: Bool
    let isHandedOff: Bool
    let onRun: () -> Void

    private var issue: String? { ActionPolicy.issue(for: action) }

    private var symbol: String {
        switch action.kind {
        case "open_url": return "safari"
        case "search_web": return "magnifyingglass"
        case "run_shortcut": return "command"
        case "copy_text": return "doc.on.doc"
        default: return "exclamationmark.triangle"
        }
    }

    private var buttonTitle: String {
        if isCompleted { return "Done" }
        if isHandedOff { return "Opened Shortcuts" }
        if issue != nil { return "Blocked" }
        if mode != .act { return "Act mode required" }
        if action.kind == "run_shortcut" { return "Review & open Shortcuts" }
        if action.kind == "copy_text" { return "Copy text" }
        return "Open"
    }

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: symbol)
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(issue == nil ? SkyDivePalette.accent : SkyDivePalette.danger)
                .frame(width: 36, height: 36)
                .background(SkyDivePalette.surfaceRaised, in: RoundedRectangle(cornerRadius: 11))

            VStack(alignment: .leading, spacing: 5) {
                Text(action.title)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(.white)
                Text(detailText)
                    .font(.system(size: 11))
                    .foregroundStyle(SkyDivePalette.muted)
                    .lineLimit(3)
                if let issue {
                    Text(issue)
                        .font(.system(size: 10, weight: .medium))
                        .foregroundStyle(SkyDivePalette.danger)
                }
                Button(action: onRun) {
                    HStack(spacing: 6) {
                        if isCompleted {
                            Image(systemName: "checkmark")
                        }
                        Text(buttonTitle)
                    }
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(isEnabled ? SkyDivePalette.background : SkyDivePalette.muted)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(isEnabled ? SkyDivePalette.accent : SkyDivePalette.surfaceRaised, in: Capsule())
                }
                .buttonStyle(.plain)
                .disabled(!isEnabled)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 15))
        .overlay(RoundedRectangle(cornerRadius: 15).stroke(.white.opacity(0.05), lineWidth: 1))
    }

    private var detailText: String {
        if action.kind == "run_shortcut" {
            return "Shortcut: \(action.value)\n\(action.detail ?? "No input")"
        }
        return action.value
    }

    private var isEnabled: Bool {
        issue == nil && mode == .act && !isCompleted && !isHandedOff
    }
}

private struct MessageBanner: View {
    let text: String
    let isError: Bool

    var body: some View {
        HStack(alignment: .top, spacing: 9) {
            Image(systemName: isError ? "exclamationmark.circle" : "info.circle")
                .foregroundStyle(isError ? SkyDivePalette.danger : SkyDivePalette.accent)
            Text(text)
                .font(.system(size: 12))
                .foregroundStyle(.white)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
        .padding(13)
        .background(SkyDivePalette.surface, in: RoundedRectangle(cornerRadius: 13))
    }
}
