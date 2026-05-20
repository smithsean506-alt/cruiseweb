-- =========================================
-- CRUISE — full schema
-- =========================================

-- Helper: updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- =========================================
-- PROFILES
-- =========================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,
  handle TEXT UNIQUE,
  name TEXT NOT NULL DEFAULT 'Cruiser',
  bio TEXT DEFAULT '',
  vibe TEXT DEFAULT '',
  interests TEXT[] NOT NULL DEFAULT '{}',
  hue INT NOT NULL DEFAULT 290,
  avatar_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  incognito BOOLEAN NOT NULL DEFAULT false,
  cc_enabled BOOLEAN NOT NULL DEFAULT true,
  cc_radius_m INT NOT NULL DEFAULT 5000,
  cc_start TIME,
  cc_end TIME,
  online BOOLEAN NOT NULL DEFAULT false,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, hue)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1), 'Cruiser'),
    (abs(hashtext(NEW.id::text)) % 360)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================
-- FOLLOWS / BLOCKS
-- =========================================
CREATE TABLE public.follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;

-- Security-definer helpers
CREATE OR REPLACE FUNCTION public.is_blocked(_a UUID, _b UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocks
    WHERE (blocker_id = _a AND blocked_id = _b) OR (blocker_id = _b AND blocked_id = _a)
  )
$$;

CREATE OR REPLACE FUNCTION public.is_following(_follower UUID, _following UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.follows WHERE follower_id = _follower AND following_id = _following)
$$;

CREATE OR REPLACE FUNCTION public.mutual_follow(_a UUID, _b UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_following(_a, _b) AND public.is_following(_b, _a)
$$;

-- Profiles RLS
CREATE POLICY "Profiles visible to authenticated unless incognito"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR (NOT incognito AND NOT public.is_blocked(auth.uid(), id))
    OR (incognito AND public.mutual_follow(auth.uid(), id))
  );
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "Users delete own profile"
  ON public.profiles FOR DELETE TO authenticated USING (id = auth.uid());

-- Follows RLS
CREATE POLICY "Follows readable by authenticated"
  ON public.follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users manage own follows"
  ON public.follows FOR ALL TO authenticated
  USING (follower_id = auth.uid()) WITH CHECK (follower_id = auth.uid());

-- Blocks RLS
CREATE POLICY "Users see own blocks"
  ON public.blocks FOR SELECT TO authenticated USING (blocker_id = auth.uid());
CREATE POLICY "Users manage own blocks"
  ON public.blocks FOR ALL TO authenticated
  USING (blocker_id = auth.uid()) WITH CHECK (blocker_id = auth.uid());

-- =========================================
-- CONVERSATIONS + MESSAGES
-- =========================================
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'dm' CHECK (kind IN ('dm','group')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.conversation_members (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  typing_until TIMESTAMPTZ,
  PRIMARY KEY (conversation_id, user_id)
);
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text','voice','sticker')),
  body TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  duration_s INT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX messages_conv_created_idx ON public.messages(conversation_id, created_at DESC);

-- Membership helper
CREATE OR REPLACE FUNCTION public.is_conversation_member(_conv UUID, _user UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_members WHERE conversation_id = _conv AND user_id = _user
  )
$$;

CREATE POLICY "Members can read conversations"
  ON public.conversations FOR SELECT TO authenticated
  USING (public.is_conversation_member(id, auth.uid()));
CREATE POLICY "Authenticated can create conversations"
  ON public.conversations FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "Creator can update conversation"
  ON public.conversations FOR UPDATE TO authenticated USING (created_by = auth.uid());

CREATE POLICY "Members can read members"
  ON public.conversation_members FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Users add themselves to conversations they create"
  ON public.conversation_members FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.created_by = auth.uid())
  );
CREATE POLICY "Users update own membership"
  ON public.conversation_members FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Users leave conversation"
  ON public.conversation_members FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Members read messages"
  ON public.messages FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Members send messages"
  ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Sender or recipient can update read_at"
  ON public.messages FOR UPDATE TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));

-- Bump conversation.last_message_at on new message
CREATE OR REPLACE FUNCTION public.touch_conversation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.conversations SET last_message_at = now() WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;
CREATE TRIGGER messages_touch_conv AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_conversation();

-- =========================================
-- POSTS (feed/story) + LIKES + COMMENTS
-- =========================================
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'feed' CHECK (kind IN ('feed','story')),
  image_url TEXT,
  caption TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
CREATE INDEX posts_created_idx ON public.posts(created_at DESC);

CREATE TABLE public.post_likes (
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
CREATE INDEX post_comments_post_idx ON public.post_comments(post_id, created_at);

CREATE POLICY "Posts readable by authenticated"
  ON public.posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authors manage posts"
  ON public.posts FOR ALL TO authenticated
  USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());

CREATE POLICY "Likes readable by authenticated"
  ON public.post_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users manage own likes"
  ON public.post_likes FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Comments readable by authenticated"
  ON public.post_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users post own comments"
  ON public.post_comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete own comments"
  ON public.post_comments FOR DELETE TO authenticated USING (user_id = auth.uid());

-- =========================================
-- DAILY MATCHES
-- =========================================
CREATE TABLE public.daily_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day DATE NOT NULL DEFAULT CURRENT_DATE,
  opened_at TIMESTAMPTZ,
  action TEXT CHECK (action IN ('like','pass')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, day)
);
ALTER TABLE public.daily_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own daily matches"
  ON public.daily_matches FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users update own daily matches"
  ON public.daily_matches FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- =========================================
-- PARLOURS (group chats)
-- =========================================
CREATE TABLE public.parlours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  image_url TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pinned_message_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.parlours ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.parlour_members (
  parlour_id UUID NOT NULL REFERENCES public.parlours(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (parlour_id, user_id)
);
ALTER TABLE public.parlour_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.parlour_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parlour_id UUID NOT NULL REFERENCES public.parlours(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.parlour_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX parlour_messages_idx ON public.parlour_messages(parlour_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.is_parlour_member(_p UUID, _u UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.parlour_members WHERE parlour_id = _p AND user_id = _u)
$$;

CREATE POLICY "Parlours readable by all authenticated"
  ON public.parlours FOR SELECT TO authenticated USING (true);
CREATE POLICY "Creator manages parlour"
  ON public.parlours FOR ALL TO authenticated
  USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

CREATE POLICY "Members read parlour members"
  ON public.parlour_members FOR SELECT TO authenticated
  USING (public.is_parlour_member(parlour_id, auth.uid()));
CREATE POLICY "Users join/leave parlours"
  ON public.parlour_members FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Members read parlour messages"
  ON public.parlour_messages FOR SELECT TO authenticated
  USING (public.is_parlour_member(parlour_id, auth.uid()));
CREATE POLICY "Members send parlour messages"
  ON public.parlour_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.is_parlour_member(parlour_id, auth.uid()));

-- =========================================
-- VISITS ("who cruised me")
-- =========================================
CREATE TABLE public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (visitor_id <> profile_id)
);
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
CREATE INDEX visits_profile_idx ON public.visits(profile_id, created_at DESC);

CREATE POLICY "Owner reads visits"
  ON public.visits FOR SELECT TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "Visitor records visit"
  ON public.visits FOR INSERT TO authenticated WITH CHECK (visitor_id = auth.uid());

-- =========================================
-- QR LOGIN SESSIONS
-- =========================================
CREATE TABLE public.qr_sessions (
  token TEXT PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  claimed BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '5 minutes'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.qr_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads qr_sessions by token"
  ON public.qr_sessions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owner updates qr session"
  ON public.qr_sessions FOR UPDATE TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid());
CREATE POLICY "Anyone can create qr session"
  ON public.qr_sessions FOR INSERT TO authenticated WITH CHECK (true);

-- =========================================
-- REALTIME PUBLICATION
-- =========================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.parlour_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.daily_matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.visits;
ALTER PUBLICATION supabase_realtime ADD TABLE public.follows;

ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.conversation_members REPLICA IDENTITY FULL;
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.parlour_messages REPLICA IDENTITY FULL;

-- =========================================
-- STORAGE BUCKETS
-- =========================================
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('posts', 'posts', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('voice', 'voice', true) ON CONFLICT DO NOTHING;

-- Storage policies (avatars / posts / voice — read public, write own folder)
CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users upload own avatars" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own avatars" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public read posts" ON storage.objects FOR SELECT USING (bucket_id = 'posts');
CREATE POLICY "Users upload own posts" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'posts' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own posts" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'posts' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public read voice" ON storage.objects FOR SELECT USING (bucket_id = 'voice');
CREATE POLICY "Users upload own voice" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'voice' AND auth.uid()::text = (storage.foldername(name))[1]);
