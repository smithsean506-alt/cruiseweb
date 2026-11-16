# Project architecture
- Keep CRUISE as a TanStack Start website with Supabase browser-authenticated realtime reads; this retains existing sessions and RLS.
- Store five-minute spotlight expiration on profiles and private disappearing images in a private storage bucket; client-only timers cannot enforce access control.
- Treat screenshot prevention as best-effort deterrence, not a security guarantee; browsers and external cameras cannot be controlled.
- Keep engagement row reads scoped by relationship and expose totals through authenticated aggregate RPCs; keep QR session records server-only to protect login tokens.
