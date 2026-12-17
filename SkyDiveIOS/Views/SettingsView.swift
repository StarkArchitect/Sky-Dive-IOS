import SwiftUI

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @AppStorage("providerBaseURL") private var apiBaseURL = "https://openrouter.ai/api/v1"
    @AppStorage("providerModel") private var model = "openrouter/auto"

    @State private var apiKey = ""
    @State private var showSaved = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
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
                        Text("Enter a model supported by your provider. Vision is needed for screenshot questions.")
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
                            Text("Save settings")
                                .fontWeight(.semibold)
                            Spacer()
                        }
                    }
                    .disabled(apiBaseURL.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
                              model.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                } header: {
                    Text("AI provider")
                }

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

                Section {
                    Label("Voice: Apple Speech Recognition", systemImage: "waveform")
                    Label("API key: iOS Keychain", systemImage: "lock.shield")
                    Label("Screenshots: attached only when submitted", systemImage: "photo")
                    Label("External actions: manual approval", systemImage: "hand.tap")
                } header: {
                    Text("Privacy")
                } footer: {
                    Text("Sky-Dive requests on-device speech recognition when supported; otherwise Apple may process microphone audio on its servers. The transcript is sent to your selected AI provider only when you submit a request. Provider charges and data-retention rules depend on the provider and model you choose.")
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
                Text("Your provider settings have been saved.")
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
            if apiKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                try KeychainStore.deleteAPIKey()
            } else {
                try KeychainStore.saveAPIKey(apiKey)
            }
            apiBaseURL = cleanedBase
            model = model.trimmingCharacters(in: .whitespacesAndNewlines)
            errorMessage = nil
            showSaved = true
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
