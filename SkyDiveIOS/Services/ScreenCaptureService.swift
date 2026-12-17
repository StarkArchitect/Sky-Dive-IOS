import UIKit

@MainActor
enum ScreenCaptureService {
    /// Captures only the currently visible Sky-Dive app window.
    /// iOS does not allow an ordinary app to screenshot arbitrary other apps.
    static func captureCurrentAppWindow() -> Data? {
        let windows = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows)
        guard let window = windows.first(where: \.isKeyWindow) else { return nil }

        let renderer = UIGraphicsImageRenderer(bounds: window.bounds)
        let image = renderer.image { _ in
            window.drawHierarchy(in: window.bounds, afterScreenUpdates: true)
        }
        return image.jpegData(compressionQuality: 0.78)
    }

    static func normalizeJPEG(_ data: Data) -> Data? {
        guard let image = UIImage(data: data) else { return nil }
        return image.jpegData(compressionQuality: 0.78)
    }
}
