-- Add book_type to budget_books table
ALTER TABLE public.budget_books 
ADD COLUMN book_type TEXT NOT NULL DEFAULT 'standard'
CHECK (book_type IN ('standard', 'event'));

-- Add comment for documentation
COMMENT ON COLUMN public.budget_books.book_type IS 'Distinguishes between standard monthly budgets and event-based (Paris Trip, Party) budgets.';
