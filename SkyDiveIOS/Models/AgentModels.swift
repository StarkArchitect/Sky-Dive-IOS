import Foundation

enum AgentMode: String, CaseIterable, Identifiable {
    case guide
    case preview
    case act

    var id: String { rawValue }

    var title: String {
        switch self {
        case .guide: return "Guide"
        case .preview: return "Preview"
        case .act: return "Act"
        }
    }

    var subtitle: String {
        switch self {
        case .guide: return "Advice only. Nothing opens."
        case .preview: return "Review the plan before doing anything."
        case .act: return "You approve each supported hand-off."
        }
    }
}

struct AgentPlan: Codable, Identifiable, Equatable {
    var title: String
    var response: String
    var actions: [AgentAction]

    var id: String { title + response }
}

struct AgentAction: Codable, Identifiable, Equatable {
    var kind: String
    var title: String
    var value: String
    var detail: String? = nil

    var id: String { "\(kind)|\(title)|\(value)" }
}

enum ActionPolicy {
    static func issue(for action: AgentAction) -> String? {
        let value = action.value.trimmingCharacters(in: .whitespacesAndNewlines)
        switch action.kind {
        case "open_url":
            guard let url = URL(string: value),
                  let scheme = url.scheme?.lowercased(),
                  scheme == "https",
                  url.host != nil else {
                return "Only complete HTTPS websites can be opened."
            }
        case "search_web":
            guard !value.isEmpty, value.count <= 300 else {
                return "The search must contain 1–300 characters."
            }
        case "run_shortcut":
            guard !value.isEmpty, value.count <= 80 else {
                return "Enter the exact name of a Shortcut (up to 80 characters)."
            }
        case "copy_text":
            guard !value.isEmpty, value.count <= 5_000 else {
                return "Text to copy must contain 1–5,000 characters."
            }
        default:
            return "This action is not supported by the iOS safety policy."
        }
        return nil
    }

    static func destination(for action: AgentAction) -> URL? {
        guard issue(for: action) == nil else { return nil }

        switch action.kind {
        case "open_url":
            return URL(string: action.value.trimmingCharacters(in: .whitespacesAndNewlines))
        case "search_web":
            var components = URLComponents(string: "https://www.google.com/search")
            components?.queryItems = [URLQueryItem(name: "q", value: action.value)]
            return components?.url
        case "run_shortcut":
            var components = URLComponents(string: "shortcuts://run-shortcut")
            components?.queryItems = [
                URLQueryItem(name: "name", value: action.value),
                URLQueryItem(name: "input", value: "text"),
                URLQueryItem(name: "text", value: action.detail ?? "")
            ]
            return components?.url
        default:
            return nil
        }
    }
}

enum PlannerResponseParser {
    static func parse(_ raw: String) throws -> AgentPlan {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let first = trimmed.firstIndex(of: "{"),
              let last = trimmed.lastIndex(of: "}"),
              first <= last else {
            throw PlannerError.invalidResponse("The model did not return a JSON plan.")
        }

        let json = String(trimmed[first...last])
        guard let data = json.data(using: .utf8) else {
            throw PlannerError.invalidResponse("The model response could not be decoded.")
        }

        do {
            let plan = try JSONDecoder().decode(AgentPlan.self, from: data)
            guard !plan.title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                throw PlannerError.invalidResponse("The plan has no title.")
            }
            return AgentPlan(
                title: plan.title,
                response: plan.response,
                actions: Array(plan.actions.prefix(5))
            )
        } catch let error as PlannerError {
            throw error
        } catch {
            throw PlannerError.invalidResponse("The model returned an invalid plan. Try again.")
        }
    }
}

enum PlannerError: LocalizedError {
    case missingConfiguration
    case invalidEndpoint
    case onDeviceUnavailable
    case invalidResponse(String)
    case provider(String)

    var errorDescription: String? {
        switch self {
        case .missingConfiguration:
            return "Add your API key in Settings before asking the agent."
        case .invalidEndpoint:
            return "The API base URL is invalid. Check it in Settings."
        case .onDeviceUnavailable:
            return "Apple Intelligence is not ready on this device yet. Finish its setup or switch to a cloud provider in Settings."
        case .invalidResponse(let message):
            return message
        case .provider(let message):
            return message
        }
    }
}
