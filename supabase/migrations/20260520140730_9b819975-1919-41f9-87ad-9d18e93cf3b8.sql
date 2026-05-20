-- Revoke EXECUTE on helpers from authenticated; RLS policies still work because they run with definer privileges
REVOKE EXECUTE ON FUNCTION public.is_blocked(UUID, UUID) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_following(UUID, UUID) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.mutual_follow(UUID, UUID) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_conversation_member(UUID, UUID) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_parlour_member(UUID, UUID) FROM authenticated;

-- Tighten qr_sessions UPDATE policy: must produce a row owned by the caller
DROP POLICY IF EXISTS "Authenticated claims own qr session" ON public.qr_sessions;
CREATE POLICY "Authenticated claims qr session for self"
  ON public.qr_sessions FOR UPDATE TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
