CREATE OR REPLACE FUNCTION public.get_or_create_dm(_other uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _me uuid := auth.uid(); _id uuid;
BEGIN
  IF _me IS NULL OR _other IS NULL OR _me = _other THEN RAISE EXCEPTION 'invalid participants'; END IF;
  IF public.is_blocked(_me, _other) THEN RAISE EXCEPTION 'blocked'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(least(_me::text,_other::text) || greatest(_me::text,_other::text)));
  SELECT c.id INTO _id FROM conversations c
    JOIN conversation_members a ON a.conversation_id = c.id AND a.user_id = _me
    JOIN conversation_members b ON b.conversation_id = c.id AND b.user_id = _other
   WHERE c.kind = 'dm' ORDER BY c.created_at LIMIT 1;
  IF _id IS NOT NULL THEN RETURN _id; END IF;
  INSERT INTO conversations (kind, created_by) VALUES ('dm', _me) RETURNING id INTO _id;
  INSERT INTO conversation_members (conversation_id, user_id) VALUES (_id, _me), (_id, _other);
  RETURN _id;
END $$;
REVOKE ALL ON FUNCTION public.get_or_create_dm(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_dm(uuid) TO authenticated;