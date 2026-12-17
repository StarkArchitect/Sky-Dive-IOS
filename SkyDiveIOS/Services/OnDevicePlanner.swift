#if canImport(FoundationModels)
import Foundation
import FoundationModels
import UIKit

@available(iOS 26.0, *)
struct OnDevicePlanner {
    static var isAvailable: Bool {
        SystemLanguageModel.default.isAvailable
    }

    func createPlan(requestText: String, imageJPEG: Data?) async throws -> AgentPlan {
        let model = SystemLanguageModel.default
        guard case .available = model.availability else {
            throw PlannerError.onDeviceUnavailable
        }

        let session = LanguageModelSession(instructions: """
        You are Sky-Dive, a helpful iPhone assistant inspired by desktop computer-use agents.
        You run locally on the user's iPhone. Be concise, practical, and honest about limitations.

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

        Propose at most five actions. Use only these four action kinds. Do not invent
        actions the phone cannot perform. Use run_shortcut only as a user-approved
        hand-off to an Apple Shortcut the person created. Never suggest sending a
        message, making a payment, deleting data, or entering credentials. If a request
        needs unsupported system-wide control, explain the limitation and return no
        actions. A screenshot is for visual advice only; it does not permit interaction
        with the app shown. Never claim an action has already happened.
        """)

        let response = try await session.respond {
            "User request: \(requestText)"
            if let imageJPEG,
               let image = UIImage(data: imageJPEG),
               let cgImage = image.cgImage {
                "A screenshot selected by the user is attached. Use it only to answer questions about visible content."
                Attachment(cgImage)
            }
            "Return only the requested JSON object. Keep the response grounded and never claim an action was performed."
        }

        return try PlannerResponseParser.parse(response.content)
    }
}
#endif
