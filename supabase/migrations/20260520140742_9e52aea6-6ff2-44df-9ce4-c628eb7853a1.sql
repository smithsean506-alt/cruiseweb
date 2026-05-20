REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM authenticated, PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated, PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.touch_conversation() FROM authenticated, PUBLIC, anon;