# Security policy

## Reporting a vulnerability

Please report security issues privately through GitHub's private vulnerability reporting on this repository (Security → Report a vulnerability). Do not open a public issue.

You can expect an acknowledgement within 3 days and an assessment within 10 days.

## Scope

In scope: the `@ede/core` library, the web app, `firestore.rules`, and the Remote Config template.

Areas we especially want to hear about:

- any way to store message text in Firestore;
- any way to make an on-device or Private-mode request reach the cloud;
- any way for an untrusted visitor to change other visitors' routes when `ede_trusted_uids` is set.

Out of scope: Firebase, Chrome and Gemini themselves; report those to Google.
