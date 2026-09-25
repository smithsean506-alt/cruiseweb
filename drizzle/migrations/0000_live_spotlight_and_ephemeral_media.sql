ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS live_until timestamptz;
CREATE INDEX IF NOT EXISTS profiles_live_until_idx ON public.profiles (live_until) WHERE live_until IS NOT NULL;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS opened_at timestamptz;
CREATE INDEX IF NOT EXISTS messages_expires_at_idx ON public.messages (expires_at) WHERE expires_at IS NOT NULL;
CREATE OR REPLACE FUNCTION public.open_ephemeral_message(_id uuid) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ DECLARE _opened timestamptz; BEGIN UPDATE public.messages SET opened_at = COALESCE(opened_at, now()), expires_at = COALESCE(expires_at, now() + interval '10 seconds') WHERE id = _id AND kind = 'ephemeral_photo' AND sender_id <> auth.uid() AND public.is_conversation_member(conversation_id, auth.uid()) RETURNING expires_at INTO _opened; RETURN _opened; END $$;
REVOKE ALL ON FUNCTION public.open_ephemeral_message(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_ephemeral_message(uuid) TO authenticated;