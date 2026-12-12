// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "ApukaveriSystemCalls",
    platforms: [.iOS(.v15)],
    products: [.library(name: "ApukaveriSystemCalls", targets: ["ApukaveriSystemCalls"])],
    targets: [
        .target(name: "ApukaveriSystemCalls"),
        .testTarget(name: "ApukaveriSystemCallsTests", dependencies: ["ApukaveriSystemCalls"])
    ]
)
