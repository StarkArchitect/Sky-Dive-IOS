import SwiftUI

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @AppStorage("aiProviderMode") private var aiProviderMode = "on_device"
    @AppStorage("providerBaseURL") private var apiBaseURL = "https://openrouter.ai/api/v1"
    @AppStorage("providerModel") private var model = "openrouter/auto"

    @State private var apiKey = ""
    @State private var showSaved = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("AI engine", selection: $aiProviderMode) {
                        Text("On-device").tag("on_device")
                        Text("Cloud API").tag("cloud")
                    }
                    .pickerStyle(.segmented)

                    if aiProviderMode == "on_device" {
                        Label("Private on-device AI", systemImage: "iphone.gen3.radiowaves.left.and.right")
                            .foregroundStyle(.primary)
                        Text("Uses Apple's Foundation Models on supported iPhones with Apple Intelligence available. Requests and selected screenshots stay on this iPhone. No cloud AI key or model usage charge is needed.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Link(destination: URL(string: "https://support.apple.com/en-in/121115")!) {
                            Label("Apple Intelligence availability and setup", systemImage: "apple.logo")
                        }
                    } else {
                        VStack(alignment: .leading, spacing: 7) {
                            Text("API base URL")
                                .font(.subheadline.weight(.semibold))
                            TextField("https://openrouter.ai/api/v1", text: $apiBaseURL)
                                .keyboardType(.URL)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                            Text("Use the API root, not the full /chat/completions URL.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        VStack(alignment: .leading, spacing: 7) {
                            Text("Model ID")
                                .font(.subheadline.weight(.semibold))
                            TextField("openrouter/auto", text: $model)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                            Text("Enter a model supported by your provider. Choose a vision-capable model for screenshot questions.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        VStack(alignment: .leading, spacing: 7) {
                            Text("API key")
                                .font(.subheadline.weight(.semibold))
                            SecureField("Paste your provider key", text: $apiKey)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                            Text("The key is saved in iOS Keychain and is not committed to GitHub.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        Button {
                            save()
                        } label: {
                            HStack {
                                Spacer()
                                Text("Save cloud settings")
                                    .fontWeight(.semibold)
                                Spacer()
                            }
                        }
                        .disabled(apiBaseURL.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
                                  model.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
                                  apiKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    }
                } header: {
                    Text("AI provider")
                } footer: {
                    Text(aiProviderMode == "on_device"
                         ? "If Apple Intelligence is unavailable or still preparing its model, switch to Cloud API. The iPhone app itself does not control other apps."
                         : "Cloud providers receive the text and any screenshot you submit. API charges and retention depend on the provider and the model.")
                }

                if aiProviderMode == "cloud" {
                    Section {
                        Link(destination: URL(string: "https://openrouter.ai/settings/keys")!) {
                            Label("Get an OpenRouter API key", systemImage: "key")
                        }
                        Link(destination: URL(string: "https://openrouter.ai/models")!) {
                            Label("Browse available models", systemImage: "cpu")
                        }
                    } header: {
                        Text("Provider resources")
                    }
                }

                Section {
                    Label("Voice: Apple Speech Recognition", systemImage: "waveform")
                    Label(aiProviderMode == "on_device" ? "AI analysis: on this iPhone" : "AI analysis: selected cloud provider",
                          systemImage: aiProviderMode == "on_device" ? "iphone" : "cloud")
                    Label("API keys: iOS Keychain", systemImage: "lock.shield")
                    Label("Screenshots: attached only when submitted", systemImage: "photo")
                    Label("External actions: manual approval", systemImage: "hand.tap")
                } header: {
                    Text("Privacy and safety")
                } footer: {
                    Text("Sky-Dive asks Apple Speech for on-device recognition when supported; otherwise Apple may process microphone audio on its servers. With On-device selected, model text and image analysis stay on this iPhone. With Cloud API selected, submitted text and screenshots go to your chosen provider. Sky-Dive cannot read or tap arbitrary other apps.")
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                    }
                }
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Done") { dismiss() }
                }
            }
            .alert("Saved", isPresented: $showSaved) {
                Button("OK", role: .cancel) { }
            } message: {
                Text("Your cloud provider settings have been saved.")
            }
            .onAppear {
                apiKey = KeychainStore.readAPIKey() ?? ""
            }
        }
    }

    private func save() {
        do {
            let cleanedBase = apiBaseURL.trimmingCharacters(in: .whitespacesAndNewlines)
            guard let url = URL(string: cleanedBase),
                  url.scheme?.lowercased() == "https",
                  url.host != nil else {
                errorMessage = "Use a valid HTTPS API base URL."
                return
            }
            guard !model.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                errorMessage = "Enter a model ID."
                return
            }
            guard !apiKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                errorMessage = "Paste your cloud API key."
                return
            }
            try KeychainStore.saveAPIKey(apiKey)
            apiBaseURL = cleanedBase
            model = model.trimmingCharacters(in: .whitespacesAndNewlines)
            errorMessage = nil
            showSaved = true
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
