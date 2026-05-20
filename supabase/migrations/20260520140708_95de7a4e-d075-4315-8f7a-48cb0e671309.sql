-- Revoke EXECUTE on SECURITY DEFINER helpers from anon/public; keep authenticated
REVOKE EXECUTE ON FUNCTION public.is_blocked(UUID, UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_following(UUID, UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mutual_follow(UUID, UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_conversation_member(UUID, UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_parlour_member(UUID, UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.touch_conversation() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_blocked(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_following(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mutual_follow(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_parlour_member(UUID, UUID) TO authenticated;

-- Restrict public bucket listing: only allow direct file access by URL (not LIST).
-- We rewrite the SELECT policies to require ownership for listing.
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
DROP POLICY IF EXISTS "Public read posts" ON storage.objects;
DROP POLICY IF EXISTS "Public read voice" ON storage.objects;

-- Files are still publicly accessible by their direct URL because the buckets are public.
-- These policies only govern the `list` endpoint; we restrict listing to the owner.
CREATE POLICY "Owner lists own avatar files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner lists own post files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'posts' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner lists own voice files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'voice' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Tighten qr_sessions: anyone authenticated can create only an unclaimed row for themselves later,
-- but creation should only set a token and leave user_id null until claim
DROP POLICY IF EXISTS "Anyone can create qr session" ON public.qr_sessions;
CREATE POLICY "Authenticated can create qr session"
  ON public.qr_sessions FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL);

DROP POLICY IF EXISTS "Owner updates qr session" ON public.qr_sessions;
CREATE POLICY "Authenticated claims own qr session"
  ON public.qr_sessions FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (user_id = auth.uid());
