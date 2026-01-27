
-- 1. Add attachment_url to transactions
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- 2. Create Storage Bucket (if possible via SQL)
-- Note: Some Supabase setups might prevent inserting into storage.buckets via migration
-- but this is the standard way for self-hosted or local dev.
INSERT INTO storage.buckets (id, name, public)
SELECT 'transaction_attachments', 'transaction_attachments', false
WHERE NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'transaction_attachments'
);

-- 3. RLS Policies for Storage
-- We assume the storage path will be: budget_book_id/user_id/filename.ext

-- Policy for INSERT (Upload)
-- Only allow if the user is a member of the folder's budget_book_id
CREATE POLICY "Allow members to upload attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'transaction_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);

-- Policy for SELECT (View/Download)
-- Only allow if the user is a member of the folder's budget_book_id
CREATE POLICY "Allow members to view attachments"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'transaction_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);

-- Policy for DELETE
-- Only allow if the user is a member (effectively admin or owner of transaction)
-- For simplicity, same as view for now, but usually restricted to uploader
CREATE POLICY "Allow members to delete own attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'transaction_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);
