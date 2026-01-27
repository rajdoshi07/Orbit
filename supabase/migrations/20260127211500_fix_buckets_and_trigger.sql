
-- 1. Ensure transaction_attachments bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
SELECT 'transaction_attachments', 'transaction_attachments', true
WHERE NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'transaction_attachments'
);

UPDATE storage.buckets SET public = true WHERE id = 'transaction_attachments';

-- 2. Ensure chat_attachments bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
SELECT 'chat_attachments', 'chat_attachments', true
WHERE NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'chat_attachments'
);

UPDATE storage.buckets SET public = true WHERE id = 'chat_attachments';

-- 3. Robust RLS for transaction_attachments
DROP POLICY IF EXISTS "Anyone can view transaction attachments" ON storage.objects;
CREATE POLICY "Anyone can view transaction attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'transaction_attachments');

DROP POLICY IF EXISTS "Allow members to upload attachments" ON storage.objects;
CREATE POLICY "Allow members to upload attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'transaction_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);

-- 4. Robust RLS for chat_attachments
DROP POLICY IF EXISTS "Anyone can view chat attachments" ON storage.objects;
CREATE POLICY "Anyone can view chat attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'chat_attachments');

DROP POLICY IF EXISTS "Chat members can upload attachments" ON storage.objects;
CREATE POLICY "Chat members can upload attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);

-- 5. Fix Chat Notification Trigger (Authorization Header)
CREATE OR REPLACE FUNCTION public.handle_chat_message_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  role_key text;
BEGIN
  -- Attempt to get role_key from JWT claims safely
  BEGIN
    role_key := current_setting('request.jwt.claims', true)::jsonb->>'role_key';
  EXCEPTION WHEN OTHERS THEN
    role_key := NULL;
  END;

  -- Call the broadcast-notification edge function
  -- We include a dummy token if role_key is missing to avoid 404/invalid syntax in 'Authorization'
  PERFORM
    net.http_post(
      url := 'https://ankueldscrzcnorzexjz.supabase.co/functions/v1/broadcast-notification',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || COALESCE(role_key, 'service_role_fallback')
      ),
      body := jsonb_build_object(
        'record', row_to_json(NEW),
        'type', 'INSERT',
        'table', 'chat_messages'
      )
    );
  
  RETURN NEW;
END;
$$;
