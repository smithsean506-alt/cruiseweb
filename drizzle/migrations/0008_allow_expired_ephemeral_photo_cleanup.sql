CREATE POLICY "Conversation members remove expired ephemeral photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'private-messages'
  AND EXISTS (
    SELECT 1
    FROM public.messages m
    WHERE m.media_url = objects.name
      AND m.kind = 'ephemeral_photo'
      AND m.expires_at IS NOT NULL
      AND m.expires_at <= now()
      AND public.is_conversation_member(m.conversation_id, auth.uid())
  )
);