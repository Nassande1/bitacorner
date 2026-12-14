# Optional Profile Photos for Bitacorner

Users will be able to optionally upload a custom profile photo from their device or apply their Google account photo, and see that photo wherever member avatars appear across the app. Keeping photos optional preserves Bitacorner’s clean initials and silhouette fallback for members who prefer not to upload an image.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Firebase Storage Bucket & Security Rules Required for Device Uploads**
> To keep Firestore documents fast, compact, and compliant with Firestore’s 1 MB document limit, device-uploaded photos are stored as compressed image files in **Firebase Storage** rather than base64 strings inside Firestore documents. Using **your Google profile photo** works immediately without extra setup, whereas **device uploads** require Firebase Storage and Storage security rules (`avatars/{userId}/...` owner-write, signed-in-read) to be enabled in the Firebase console for the project storage bucket.

- **Confirmed Decision — Photo Sources**: Users can choose either **Device upload** (image picker/camera, automatically cropped and compressed in-browser) or **Google profile photo** (one-tap import from their signed-in Google account), and can also remove their photo at any time.
- **Confirmed Decision — Visibility Scope**: Uploaded profile photos appear consistently across **Search** (user banner card, discovery member cards, member detail modal), **Account** (Profile header, Settings preview), **Chat** (1-on-1 conversation list rows, active chat header, group member list), and **Timeline** (post author headers).
- **Confirmed Decision — Entry Points & Optionality**: Adding a photo is strictly optional and available anytime via **Account → Profile**, **Account → Settings**, and the **Search** user card—without interrupting new-user sign-up.

---

## 1. Overview & Core Concept

- **What It Does**: Gives every authenticated Bitacorner member a dedicated **Profile Photo** editor modal where they can preview their current avatar, upload an image from their phone or computer (with instant square center-cropping and compression), switch to their Google account photo with one tap, or remove their photo to revert to initials/silhouette.
- **Target Audience**: Bitacorner experts, creators, and members who want higher trust and visual recognition in discovery, timeline posts, and chats, while still allowing privacy-first members to remain photo-free.
- **Key Value**: Builds immediate personal credibility in Search and Timeline without adding onboarding friction or slowing down real-time listeners.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Opening the Photo Chooser (3 Entry Points)**:
   - **Account → Profile**: Tapping the large profile avatar (or a subtle `Edit photo` action beside the profile actions) opens the Profile Photo modal.
   - **Account → Settings**: A dedicated `Profile Photo` row under Basic User Details shows current status (`Photo set` or `Optional · Add photo`) and opens the same editor.
   - **Search Member Card**: Tapping the signed-in user’s avatar on the Search overview card opens the Profile Photo modal directly.
2. **Choosing, Previewing, and Saving**:
   - The modal displays a `112 × 112px` live preview of the active photo (or current initials/silhouette).
   - **Upload from Device**: Opens the native OS file/photo picker (`image/jpeg`, `image/png`, `image/webp`). Once picked, the browser crops the photo to a centered square and resizes it to `320 × 320px` JPEG so uploads finish quickly even on mobile networks. A preview updates immediately before the user confirms `Save Photo`.
   - **Use Google Photo**: If the signed-in Google account exposes a photo URL, a dedicated button lets the user preview and save it with one tap.
   - **Remove Photo**: Shown when a photo is active; clears the stored photo URL and returns the avatar everywhere to initials/silhouette.
3. **Cross-App Rendering & Error Resilience**:
   - Every avatar slot (`Search` cards, `Profile`, `Chat` rows/headers, `Timeline` post authors, `Person` detail modal, `Group Members` list) renders an `<img>` element with `object-fit: cover`, `referrerPolicy="no-referrer"`, and descriptive `alt` text when a valid `photoUrl` is present.
   - Following the **Zero-Broken-Image Policy**, every image container keeps the existing initials/silhouette styling underneath and includes an `onerror` fallback handler that hides the broken `<img>` cleanly if a remote image fails to load.

### Visual Identity & Ergonomics

- **Consistency with Bitacorner Palette**: Retains Bitacorner’s crisp white canvas (`#ffffff` / `#f4f7f5`), emerald brand accent (`#12b981`), primary blue actions (`#327be8`), and rounded avatar geometry (`12px`–`16px` rounded-square cards in Search/Profile; `50%` circular avatars in Chat rows and Timeline author headers).
- **Touch Targets & Motion**: All photo action buttons (`Upload Photo`, `Use Google Photo`, `Save`, `Remove`) enforce a minimum `44px` touch height for reliable one-handed mobile tapping, with immediate loading feedback (`Uploading...`) and settled confirmation toasts.
- **Zero-Pill Metadata**: No status pills or badges overlaid on profile pictures; online presence continues to sit cleanly below or beside the member name.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Client-Side Square Resize + Firebase Storage (vs. Base64 in Firestore)**
  - *Chosen Approach*: Resize/center-crop device images on an offscreen HTML `<canvas>` (`320 × 320px` JPEG, ~15–45 KB) and upload the binary blob to Firebase Storage (`avatars/{uid}/profile.jpg`), persisting only the lightweight HTTPS download URL (`photoUrl`) on the member’s public profile document.
  - *Why*: Firestore documents have a 1 MB ceiling and charge read/write units by scanned document size; storing binary image data in public profile records would bloat every 60-second presence ping and directory snapshot.
  - *Alternatives Considered*: Storing base64 data URLs inside Firestore (rejected due to quota bloat and Firestore storage guidelines) or requiring an external image-hosting URL paste (rejected as too technical for mobile users).

- **Decision 2 — Storing `photoUrl` on Public Profiles Only (with Auth Sync Fallback)**
  - *Chosen Approach*: Persist `photoUrl` (nullable/empty-string allowed, validated `https://` URL up to 2,048 characters) on the discoverable public profile record so Search, Chat, and Timeline listeners receive member photos automatically without extra per-user reads.
  - *Why*: Avoids N+1 avatar lookups across 1-second ticks, Search grids, and Timeline feeds.
  - *Alternatives Considered*: Querying a separate `avatars/{uid}` collection per card (rejected to prevent quota spikes on Enterprise free-tier read caps).

- **Decision 3 — Google Photo Import as Explicit User Choice**
  - *Chosen Approach*: Do not auto-copy the Google account photo onto public profiles during first sign-in without asking; instead provide a one-tap `Use Google Photo` button inside the optional photo modal.
  - *Why*: Respects user privacy ("in case they want to") so newly signed-in users never have their personal Google photo published publicly unless they choose to use it.

---

## 4. Technical Architecture & Data Strategy

### System & Data Flow Diagram

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         Bitacorner UI Layer                          │
│  ┌─────────────────────┐  ┌───────────────────┐  ┌────────────────┐  │
│  │ Search / Profile /  │  │  Profile Photo    │  │ Avatar Helper  │  │
│  │ Settings Triggers   ├─▶│  Editor Modal     │  │ (img + fallback│  │
│  └─────────────────────┘  │  • Device picker  │  │  initials/SVG) │  │
│                           │  • Canvas crop    │  └───────┬────────┘  │
│                           │  • Google photo   │          │           │
│                           │  • Remove photo   │          │ renders   │
│                           └─────────┬─────────┘          ▼           │
└─────────────────────────────────────┼────────────────────┼───────────┘
                                      │                    │
              ┌───────────────────────┴─────────┐          │
              ▼                                 ▼          │
┌───────────────────────────┐     ┌────────────────────────┴───────────┐
│     Firebase Storage      │     │         Cloud Firestore            │
│  avatars/{uid}/profile.jpg│────▶│  publicProfiles/{uid}.photoUrl     │
│  (320x320 JPEG binary)    │ URL │  (validated https:// URL or "")    │
└───────────────────────────┘     └────────────────────────┬───────────┘
                                                           │
                          Real-time snapshots sync photos  │
                          automatically across:            ▼
                    Search │ Account │ Chat Lists/Headers │ Timeline Posts
```

### Data Model & State

- **Public Profile Entity (`PublicProfile`)**:
  - Add `photoUrl`: string (`minLength: 0`, `maxLength: 2048`), initialized as `""` on new-user profile creation.
  - Validation rules require either `""` or an `https://` URL (`data.photoUrl.matches('^https://.+')`) and add `photoUrl` to the owner-only `affectedKeys().hasOnly(...)` update allowlist so existing documents remain compatible without breaking updates.
- **Blueprint & Security Rules Sync**:
  - Update the blueprint schema definition to include `photoUrl` in `PublicProfile` (without altering `PrivateUserProfile` PII isolation).
  - Re-verify rules with the Firestore security-rules linter and deploy updated rules before client mutations rely on `photoUrl`.
- **In-Memory Client Resolution**:
  - **Search & Account**: Read directly from `publicProfile.photoUrl` and `publicProfiles`.
  - **Chat**: 1-on-1 conversation rows and active chat headers resolve the peer’s `photoUrl` from `getChatPeerProfile(chat)` in memory (zero extra Firestore reads).
  - **Timeline**: Post cards resolve the author’s latest `photoUrl` by matching `post.authorUid` against the cached `publicProfiles` map in memory, so updating a photo updates all past and future posts immediately without rewriting historical post documents.

### Interactive Component & State Mapping

- **Client Image Processor**:
  - Accepts a `File`, validates image MIME type (`image/jpeg`, `image/png`, `image/webp`) and raw file size ceiling (e.g., `<= 10 MB` before resize), loads into an `Image` / `createImageBitmap`, center-crops to a 1:1 square on a `320 × 320px` canvas, and exports a compressed JPEG `Blob`.
- **Upload & Removal Service Handlers**:
  - `uploadProfilePhoto(uid, blob)`: Uploads to Firebase Storage at `avatars/{uid}/profile.jpg` (`contentType: 'image/jpeg'`), retrieves the fresh download URL (with cache-busting timestamp if needed), and updates `publicProfiles/{uid}.photoUrl`. Handles unauthorized/unconfigured Storage errors gracefully with an actionable message while preserving existing profile state.
  - `setProfilePhotoUrl(uid, url)` / `removeProfilePhoto(uid)`: Updates `publicProfiles/{uid}.photoUrl` to either the validated Google HTTPS `photoURL` or `""`. If removing a previously uploaded Storage file fails (e.g., file already absent), still clears `photoUrl` in Firestore cleanly.
- **Shared Avatar Renderer**:
  - Centralizes avatar markup (`avatarHtml(name, photoUrl)`) with `referrerPolicy="no-referrer"`, `loading="lazy"`, and safe HTML escaping, falling back smoothly to initials or the silhouette graphic whenever `photoUrl` is empty or fails to load.
