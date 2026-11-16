DROP POLICY IF EXISTS "Follows readable by authenticated" ON public.follows;
CREATE POLICY "Users read own follow connections"
  ON public.follows FOR SELECT TO authenticated
  USING (follower_id = auth.uid() OR following_id = auth.uid());

DROP POLICY IF EXISTS "Likes readable by authenticated" ON public.post_likes;
CREATE POLICY "Users read connected post likes"
  ON public.post_likes FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_likes.post_id
        AND (
          p.author_id = auth.uid()
          OR public.mutual_follow(auth.uid(), p.author_id)
        )
    )
  );

DROP POLICY IF EXISTS "Comments readable by authenticated" ON public.post_comments;
CREATE POLICY "Users read connected post comments"
  ON public.post_comments FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_comments.post_id
        AND (
          p.author_id = auth.uid()
          OR public.mutual_follow(auth.uid(), p.author_id)
        )
    )
  );

CREATE OR REPLACE FUNCTION public.get_followers_count(_profile uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)
  FROM public.follows
  WHERE following_id = _profile
    AND auth.uid() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.get_followers_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_followers_count(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_posts_engagement(_post_ids uuid[])
RETURNS TABLE (post_id uuid, likes_count bigint, comments_count bigint, liked_by_me boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id,
    (SELECT count(*) FROM public.post_likes l WHERE l.post_id = p.id),
    (SELECT count(*) FROM public.post_comments c WHERE c.post_id = p.id),
    EXISTS (
      SELECT 1 FROM public.post_likes l
      WHERE l.post_id = p.id AND l.user_id = auth.uid()
    )
  FROM public.posts p
  WHERE auth.uid() IS NOT NULL
    AND cardinality(_post_ids) BETWEEN 1 AND 100
    AND p.id = ANY (_post_ids)
$$;
REVOKE ALL ON FUNCTION public.get_posts_engagement(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_posts_engagement(uuid[]) TO authenticated;

DROP POLICY IF EXISTS "Anyone reads qr_sessions by token" ON public.qr_sessions;
DROP POLICY IF EXISTS "Authenticated can create qr session" ON public.qr_sessions;
DROP POLICY IF EXISTS "Authenticated claims qr session for self" ON public.qr_sessions;
REVOKE ALL ON TABLE public.qr_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.qr_sessions TO service_role;