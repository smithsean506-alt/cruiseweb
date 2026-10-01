ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS age integer,
  ADD COLUMN IF NOT EXISTS ethnicity text,
  ADD COLUMN IF NOT EXISTS body_type text,
  ADD COLUMN IF NOT EXISTS position text,
  ADD COLUMN IF NOT EXISTS height_cm integer,
  ADD COLUMN IF NOT EXISTS looking_for text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS kinks text[] NOT NULL DEFAULT '{}';

CREATE TABLE public.ai_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  match_user_id uuid NOT NULL,
  day date NOT NULL DEFAULT current_date,
  score integer NOT NULL DEFAULT 0,
  reason text,
  action text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, match_user_id, day)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_matches TO authenticated;
GRANT ALL ON public.ai_matches TO service_role;
ALTER TABLE public.ai_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own ai matches read" ON public.ai_matches FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own ai matches insert" ON public.ai_matches FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own ai matches update" ON public.ai_matches FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own ai matches delete" ON public.ai_matches FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX ai_matches_user_day ON public.ai_matches (user_id, day);