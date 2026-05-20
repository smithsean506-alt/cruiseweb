## Goal
Ship all 19 CRUISE screens backed by a realtime database (Lovable Cloud) so chats, presence, posts, comments, matches and "who cruised me" all sync live across devices.

## Scope notes
- **Auth**: Phone-OTP via SMS requires a paid Twilio plan. To keep things working today I'll use email + password (with the password strength meter + failed-attempt tracking already built) and keep the OTP screen as the second step of signup using an in-app 6-digit code that we email to the user (real verification, no SMS gateway needed). Google sign-in stays on by default. If you later wire up Twilio we swap the channel — UI stays identical.
- **All screens are real**: not mocked. Data lives in the database, updates over Realtime channels (Postgres changes + Presence).
- **Mobile preview** stays set; the same UI is what would ship to iOS/Android via a wrapper (Capacitor) in a future pass.

## Phase 1 — Foundation (this turn)
1. Database schema with RLS:
   - `profiles` (name, bio, vibe, interests[], hue, location point, incognito flag, cruise_control settings)
   - `follows`, `blocks`
   - `conversations`, `conversation_members`, `messages` (kind: text/voice/sticker, read_at)
   - `posts` (kind: feed/story, image_url, caption), `post_likes`, `post_comments`
   - `matches` (daily 1-a-day pairing), `match_actions` (like/pass)
   - `parlours`, `parlour_members`, `parlour_messages`, `parlour_pinned`
   - `visits` (who cruised me)
   - `qr_sessions` (cross-device login)
2. Realtime publication on messages, parlour_messages, post_comments, post_likes, matches, visits, profiles.
3. RLS policies (security-definer `is_member()` helpers to avoid recursion).
4. Replace mock auth with real Supabase email/password + Google + a 6-digit verification step.
5. Replace mock-data with live profile reads via TanStack server functions.

## Phase 2 — Realtime spine
6. Chats list + Chat view wired to `messages` realtime. Typing indicator via Presence channel. Read receipts via `read_at`. Voice = upload to Storage; sticker = emoji body.
7. Proximity grid pulls live profiles and subscribes to Presence for online dots & "active now".
8. Profile (self) reads/writes the real row; Edit Profile screen with interests chips.

## Phase 3 — Social loop
9. Social Feed (polaroid posts, stories row, moustache like) + Post Detail + Create Post (Storage upload).
10. User Profile View with Chat + Follow CTAs.
11. Match screen: server function picks a daily match per user; envelope opens once per day; like/pass writes to `match_actions`; mutual like creates a conversation.
12. Who Cruised Me: insert into `visits` when opening someone's profile; guestbook lists last 7 days.

## Phase 4 — Groups & power-user screens
13. Parlours list, Group Chat (pinned message, Moustache of the Week computed from week's likes).
14. Settings (notifications, blocked, privacy toggles).
15. Incognito Mode toggle (hides you from grid; mask preview overlay).
16. Cruise Control (online/offline toggle, schedule picker, geofence radius — stored on profile).
17. QR Login (server function issues a short-lived `qr_sessions` token; scan from phone signs you in on desktop).
18. Splash auto-redirect + Phone Entry country picker UI (kept as styled wrapper around email/OTP).

## Technical notes
- Server logic lives in `src/lib/*.functions.ts` files with `createServerFn` + `requireSupabaseAuth`; admin-only ops in `*.server.ts`. No edge functions.
- Realtime subscriptions are set up inside route components and cleaned up on unmount; one Presence channel per route that needs it.
- Storage buckets: `avatars` (public read), `posts` (public read), `voice-notes` (signed URLs).
- The 19 screens stay on the routes already established + new ones: `/verify`, `/feed`, `/feed/$postId`, `/feed/new`, `/u/$userId`, `/parlours`, `/parlours/$id`, `/settings`, `/settings/incognito`, `/settings/cruise-control`, `/settings/who-cruised-me`, `/settings/qr`, `/profile/edit`.

## Out of scope (call out, not build)
- Real SMS OTP (needs Twilio billing).
- Real voice recording uses the browser MediaRecorder API; native iOS/Android wrapping (Capacitor) is a separate later task.
- Push notifications.

After you approve, I'll start Phase 1 immediately and post progress as each phase lands.