# Bitacorner Android wrapper

This branch builds the repository's existing Vite interface into a local WebView APK. The APK has no `INTERNET` permission and blocks WebView network loads. At build time, the Firebase config is replaced only in the runner workspace with an inert placeholder because the checked-in browser config identifies a different Firebase project. Sign-in, cloud data, maps, messaging, notifications, uploads, and other live services are therefore not connected in this APK. No production Firebase configuration, service credentials, or signing key is included.

The GitHub Actions output is a debug-signed installable preview package (`com.nassande1.bitacorner`), not a production/release-signed APK. It is not intended to replace any installed package.
