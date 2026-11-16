REVOKE ALL ON FUNCTION public.get_followers_count(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_posts_engagement(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_followers_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_posts_engagement(uuid[]) TO authenticated;