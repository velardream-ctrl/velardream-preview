# Native WebRTC adapter

`WebRTCAudioPeer.swift` is compiled by the ApukaveriQA target. The app creates one peer connection factory, then creates a fresh peer for each accepted audio call. The adapter returns complete SDP with ICE candidates over the existing signaling API and enables WebRTC audio when CallKit activates the iOS audio session.

See the [installation and device test](../README.md) and [QA server integration](../SERVER-INTEGRATION.md).
