# Changelog

All notable changes are recorded here. Versions follow [Semantic Versioning](https://semver.org/).

## 1.0.0 (2026-11-30)

First release.

- Language-aware routing for Firebase AI Logic hybrid inference: on-device where Gemini Nano measured well for the request's language, cloud where it did not.
- Rules-based language ID for ten languages, including Nigerian Pidgin, Yorùbá, Hausa and Igbo.
- Measurement of Nano against the cloud model on native-speaker labels, with zero-egress verification of the on-device half.
- Thresholds and trusted measurers in Remote Config; runs and route events in Firestore, never message text.
- Demo app: Inbox, Coverage, Install, Data and Device pages, Private mode, and a per-route explanation.
