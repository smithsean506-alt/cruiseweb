CREATE TABLE public.custom_background_entitlements (
  user_id uuid PRIMARY KEY,
  paypal_capture_id text NOT NULL UNIQUE,
  purchased_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.custom_background_entitlements TO authenticated;
GRANT ALL ON public.custom_background_entitlements TO service_role;
ALTER TABLE public.custom_background_entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own custom background entitlement"
  ON public.custom_background_entitlements
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE TABLE public.custom_background_preferences (
  user_id uuid PRIMARY KEY,
  background_key text NOT NULL CHECK (background_key IN ('violet-ripple', 'chrome-lines', 'neon-grid')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.custom_background_preferences TO authenticated;
GRANT ALL ON public.custom_background_preferences TO service_role;
ALTER TABLE public.custom_background_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own custom background preference"
  ON public.custom_background_preferences
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Paid users save own custom background preference"
  ON public.custom_background_preferences
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.custom_background_entitlements e
      WHERE e.user_id = auth.uid()
    )
  );
CREATE POLICY "Paid users update own custom background preference"
  ON public.custom_background_preferences
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.custom_background_entitlements e
      WHERE e.user_id = auth.uid()
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.custom_background_entitlements e
      WHERE e.user_id = auth.uid()
    )
  );