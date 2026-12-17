import Foundation

struct CompatibleChatClient {
    func createPlan(
        requestText: String,
        imageJPEG: Data?,
        apiBaseURL: String,
        model: String,
        apiKey: String
    ) async throws -> AgentPlan {
        guard !apiKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw PlannerError.missingConfiguration
        }
        guard let endpoint = chatEndpoint(from: apiBaseURL) else {
            throw PlannerError.invalidEndpoint
        }

        let systemPrompt = """
        You are Sky-Dive, an iPhone assistant inspired by desktop computer-use agents.
        The host is an ordinary iOS app. It CANNOT inspect or tap arbitrary other apps,
        type into other apps, send messages, place calls, make purchases, delete files,
        enter passwords, or control the whole phone.

        Return ONLY one JSON object with exactly this shape:
        {
          "title": "short plan title",
          "response": "helpful response to the user",
          "actions": [
            {"kind":"open_url","title":"Open website","value":"https://example.com","detail":null},
            {"kind":"search_web","title":"Search the web","value":"search words","detail":null},
            {"kind":"copy_text","title":"Copy result","value":"text to copy","detail":null},
            {"kind":"run_shortcut","title":"Run my Shortcut","value":"Exact Shortcut name","detail":"optional text input"}
          ]
        }

        You may propose at most five actions. Use only those four action kinds. Do not invent
        actions that the phone cannot perform. Use run_shortcut only when a user-created Apple
        Shortcut is the appropriate hand-off, and explain what the user should expect in
        "response". Never suggest sending a message, making a payment, deleting data, or
        entering credentials. If the request needs unsupported system-wide control, explain
        the limitation and return an empty actions array. If a screenshot is attached, use it
        only to give advice about visible content; it does not grant permission to interact
        with the app shown. Never claim an action has already happened.
        """

        let userContent: Any
        if let imageJPEG {
            let base64 = imageJPEG.base64EncodedString()
            userContent = [
                ["type": "text", "text": requestText],
                ["type": "image_url", "image_url": ["url": "data:image/jpeg;base64,\(base64)"]]
            ] as [[String: Any]]
        } else {
            userContent = requestText
        }

        let body: [String: Any] = [
            "model": model,
            "temperature": 0.2,
            "max_tokens": 1200,
            "stream": false,
            "messages": [
                ["role": "system", "content": systemPrompt],
                ["role": "user", "content": userContent]
            ]
        ]

        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.timeoutInterval = 90
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        if endpoint.host?.contains("openrouter.ai") == true {
            request.setValue("https://github.com/StarkArchitect/Sky-Dive-IOS", forHTTPHeaderField: "HTTP-Referer")
            request.setValue("Sky-Dive iOS", forHTTPHeaderField: "X-Title")
        }
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response): (Data, URLResponse)
        do {
            (data, response) = try await URLSession.shared.data(for: request)
        } catch {
            throw PlannerError.provider("Could not reach the AI provider: \(error.localizedDescription)")
        }

        guard let http = response as? HTTPURLResponse else {
            throw PlannerError.provider("The AI provider returned an invalid network response.")
        }
        guard (200..<300).contains(http.statusCode) else {
            let providerMessage = Self.providerMessage(from: data).replacingOccurrences(of: apiKey, with: "[redacted]")
            throw PlannerError.provider("AI provider error (HTTP \(http.statusCode)): \(providerMessage)")
        }

        do {
            let root = try JSONSerialization.jsonObject(with: data) as? [String: Any]
            let choices = root?["choices"] as? [[String: Any]]
            let message = choices?.first?["message"] as? [String: Any]
            let raw = Self.messageText(message?["content"])
            guard let raw, !raw.isEmpty else {
                throw PlannerError.invalidResponse("The AI provider returned an empty answer.")
            }
            return try PlannerResponseParser.parse(raw)
        } catch let error as PlannerError {
            throw error
        } catch {
            throw PlannerError.invalidResponse("Could not read the AI provider's response.")
        }
    }

    private func chatEndpoint(from base: String) -> URL? {
        let clean = base.trimmingCharacters(in: .whitespacesAndNewlines)
        guard var components = URLComponents(string: clean),
              components.scheme?.lowercased() == "https",
              components.host != nil else { return nil }
        var path = components.path
        while path.hasSuffix("/") { path.removeLast() }
        if !path.hasSuffix("/chat/completions") {
            path += "/chat/completions"
        }
        components.path = path
        return components.url
    }

    private static func messageText(_ content: Any?) -> String? {
        if let text = content as? String { return text }
        if let parts = content as? [[String: Any]] {
            return parts.compactMap { $0["text"] as? String }.joined(separator: "\n")
        }
        return nil
    }

    private static func providerMessage(from data: Data) -> String {
        if let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let error = root["error"] as? [String: Any],
           let message = error["message"] as? String {
            return String(message.prefix(400))
        }
        return String(decoding: data.prefix(300), as: UTF8.self)
    }
}
