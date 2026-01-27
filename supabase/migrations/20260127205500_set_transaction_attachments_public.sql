
-- Update transaction_attachments bucket to be public for reliable rendering
UPDATE storage.buckets SET public = true WHERE id = 'transaction_attachments';

-- Update storage policies to allow public read access
DROP POLICY IF EXISTS "Allow members to view attachments" ON storage.objects;

CREATE POLICY "Anyone can view transaction attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'transaction_attachments');

-- Ensure INSERT policy is still robust
DROP POLICY IF EXISTS "Allow members to upload attachments" ON storage.objects;
CREATE POLICY "Allow members to upload attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'transaction_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);
