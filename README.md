# Sky-Dive iOS

A native iPhone-first voice and screen-assistance app inspired by the open-source [Freefall](https://github.com/walidboulanouar/freefall) project.

Sky-Dive brings the useful parts of a computer-use agent to iOS while respecting Apple's app sandbox:
- Voice input using Apple's Speech and microphone frameworks.
- AI planning through an OpenAI-compatible Chat Completions endpoint (OpenRouter by default).
- Optional screenshot understanding: attach a screenshot from Photos or capture the current Sky-Dive app screen.
- A strict action allowlist, preview-first workflow, and explicit user approval.
- Supported hand-offs: open HTTPS links, search the web, copy text, and launch a user-created Apple Shortcut.

## Important iOS limitations

This is **not** a jailbreak, remote-control utility, or a direct port of Freefall's macOS executor. iOS does not let an ordinary App Store app read arbitrary other apps' accessibility trees, synthesize system-wide taps/typing, or continuously capture the screen in the background. Sky-Dive therefore:
- only captures the Sky-Dive app window itself, unless you explicitly attach an image from Photos;
- does not inject taps into other apps;
- opens websites or hands work to a Shortcut that you have deliberately configured;
- never automatically sends messages, makes purchases, deletes data, or enters credentials.

For screen sharing, use the iOS screenshot flow and attach only the image you choose. No screenshot is uploaded until you submit an AI request with it attached.

## Requirements

- iPhone running iOS 17.0 or later.
- Xcode 15 or later to open/build locally (the GitHub Actions workflow builds the iOS app in the cloud).
- An API key for an OpenAI-compatible endpoint. OpenRouter is the default. Provider/model pricing and free availability vary; check your provider before sending requests.
- Microphone and Speech Recognition permissions for voice input.

## Build with GitHub Actions

1. Fork or open `StarkArchitect/Sky-Dive-IOS`.
2. Go to **Actions** and run **Build iOS IPA**.
3. Download the `Sky-Dive-iOS-unsigned-ipa` artifact from the workflow run.
4. Sign the IPA with your own Apple development certificate and provisioning profile using your preferred iOS signing tool, then install it on your iPhone.

The workflow deliberately does not include anyone's signing certificate, Apple ID, provisioning profile, or AI API key. An unsigned IPA is not directly installable.

## Build locally on a Mac

Install Xcode and XcodeGen, then:

```sh
brew install xcodegen
xcodegen generate
xcodebuild -project SkyDiveIOS.xcodeproj -scheme SkyDiveIOS \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

For a physical iPhone, select your development team in Xcode Signing & Capabilities and build/run with the device connected.

## First launch

1. Open Settings in Sky-Dive.
2. Enter your compatible API base URL (default: `https://openrouter.ai/api/v1`), model ID, and API key.
3. Grant Speech Recognition and Microphone permissions when prompted.
4. Start in **Guide** or **Preview** mode. Switch to **Act** only when you want to open a listed website, copy a result, or hand a task to one of your own Shortcuts.
5. Attach a screenshot only when you want the model to inspect it.

### Apple Shortcuts hand-off

Create a Shortcut in Apple's Shortcuts app with a clear name and the actions you want it to perform. In Sky-Dive, choose **Act** and approve the suggested Shortcut hand-off. Sky-Dive opens the Shortcuts app with the supplied input. The Shortcut is yours to review and maintain.

## Privacy and security

- API keys are stored in the iOS Keychain, not in source code or plain app preferences.
- The model receives the text you submit and, only when attached, the screenshot you selected.
- Speech uses Apple's Speech framework. Sky-Dive requests on-device recognition when the chosen language supports it; otherwise Apple may process the audio on its servers. The transcript is sent to your configured AI provider only after you submit the request.
- Sky-Dive uses no analytics or telemetry.
- Treat third-party model providers as recipients of the content you submit. Review their privacy and retention policies.

## Credits

The interaction concept and safety-first workflow are inspired by [Freefall by walidboulanouar](https://github.com/walidboulanouar/freefall) (MIT). Sky-Dive iOS is an independent native iOS implementation; it does not bundle or run Freefall's macOS code.

## License

MIT. See [LICENSE](LICENSE).
