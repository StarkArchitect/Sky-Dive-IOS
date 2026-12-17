import XCTest
@testable import SkyDiveIOS

final class ActionPolicyTests: XCTestCase {
    func testOnlyHTTPSWebsitesCanBeOpened() {
        let safe = AgentAction(kind: "open_url", title: "Open", value: "https://example.com")
        let insecure = AgentAction(kind: "open_url", title: "Open", value: "http://example.com")
        let script = AgentAction(kind: "open_url", title: "Open", value: "javascript:alert(1)")

        XCTAssertNil(ActionPolicy.issue(for: safe))
        XCTAssertNotNil(ActionPolicy.issue(for: insecure))
        XCTAssertNotNil(ActionPolicy.issue(for: script))
    }

    func testUnknownActionsAreRejected() {
        let action = AgentAction(kind: "tap_screen", title: "Tap", value: "200,300")
        XCTAssertNotNil(ActionPolicy.issue(for: action))
        XCTAssertNil(ActionPolicy.destination(for: action))
    }

    func testSearchCreatesEscapedHTTPSURL() throws {
        let action = AgentAction(kind: "search_web", title: "Search", value: "iPhone camera tips & tricks")
        let url = try XCTUnwrap(ActionPolicy.destination(for: action))

        XCTAssertEqual(url.scheme, "https")
        XCTAssertEqual(url.host, "www.google.com")
        XCTAssertTrue(url.absoluteString.contains("iPhone"))
    }

    func testPlannerParsesSupportedActionSchema() throws {
        let json = """
        {
          "title": "Find Apple support",
          "response": "I can open the official support site.",
          "actions": [
            {"kind":"open_url","title":"Open Apple Support","value":"https://support.apple.com","detail":null}
          ]
        }
        """
        let plan = try PlannerResponseParser.parse(json)

        XCTAssertEqual(plan.title, "Find Apple support")
        XCTAssertEqual(plan.actions.count, 1)
        XCTAssertEqual(plan.actions[0].kind, "open_url")
    }

    func testPlannerRejectsMalformedResponse() {
        XCTAssertThrowsError(try PlannerResponseParser.parse("I cannot provide JSON today."))
    }
}
