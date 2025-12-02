-- Fix RLS policy for budget_book_members to allow creator to add themselves
DROP POLICY IF EXISTS "Admins can add members to their budget books" ON public.budget_book_members;

CREATE POLICY "Admins can add members to their budget books"
ON public.budget_book_members
FOR INSERT
TO authenticated
WITH CHECK (
  is_budget_book_admin(auth.uid(), budget_book_id) 
  OR 
  -- Allow the creator of a budget book to add themselves as the first member
  EXISTS (
    SELECT 1 FROM public.budget_books
    WHERE id = budget_book_id
    AND created_by = auth.uid()
  )
);