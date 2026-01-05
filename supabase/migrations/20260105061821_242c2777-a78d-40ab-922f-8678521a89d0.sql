-- The issue is that after INSERT, the .select() tries to read the row
-- but the user isn't a member yet (the trigger adds them)
-- We need to ensure the SELECT policy allows the creator to see their new budget book

-- Drop and recreate the SELECT policy to also allow the creator
DROP POLICY IF EXISTS "Users can view budget books they are members of" ON public.budget_books;

CREATE POLICY "Users can view budget books they are members of"
ON public.budget_books
FOR SELECT
TO authenticated
USING (
  is_budget_book_member(auth.uid(), id)
  OR
  created_by = auth.uid()
);