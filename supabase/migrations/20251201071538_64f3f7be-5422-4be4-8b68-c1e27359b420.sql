-- Drop the restrictive INSERT policy and recreate as permissive
DROP POLICY IF EXISTS "Authenticated users can create budget books" ON public.budget_books;

CREATE POLICY "Authenticated users can create budget books" 
ON public.budget_books 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = created_by);