
-- Update chat_attachments bucket to be public for reliable rendering
UPDATE storage.buckets SET public = true WHERE id = 'chat_attachments';

-- Update storage policies to allow public read access
-- We keep INSERT/DELETE restricted to budget book members
DROP POLICY IF EXISTS "Chat members can view attachments" ON storage.objects;

CREATE POLICY "Anyone can view chat attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'chat_attachments');

-- Ensure INSERT policy is still robust
DROP POLICY IF EXISTS "Chat members can upload attachments" ON storage.objects;
CREATE POLICY "Chat members can upload attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);
