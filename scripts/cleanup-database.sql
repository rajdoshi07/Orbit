-- =============================================
-- CLEANUP DATABASE SCRIPT
-- This script removes all data from tables while keeping the schema intact
-- Run this in Supabase SQL Editor
-- =============================================

-- Disable triggers temporarily to avoid foreign key issues
SET session_replication_role = 'replica';

-- Delete in order to respect foreign key constraints
-- Start with tables that have foreign key references

-- Delete subcategory budgets first (references subcategories)
DELETE FROM public.subcategory_budgets;

-- Delete category budgets (references categories)
DELETE FROM public.category_budgets;

-- Delete transactions (references categories, subcategories, profiles, budget_books)
DELETE FROM public.transactions;

-- Delete recurring transactions (references categories, subcategories, budget_books)
DELETE FROM public.recurring_transactions;

-- Delete subcategories (references categories)
DELETE FROM public.subcategories;

-- Delete categories (references budget_books, profiles)
DELETE FROM public.categories;

-- Delete budget book invites (references budget_books)
DELETE FROM public.budget_book_invites;

-- Delete budget book members (references budget_books)
DELETE FROM public.budget_book_members;

-- Delete budget books
DELETE FROM public.budget_books;

-- Note: profiles and user_roles are NOT deleted as they are tied to auth.users
-- If you want to delete those, use the cleanup-users.sql script

-- Re-enable triggers
SET session_replication_role = 'origin';

-- Verify cleanup
SELECT 'subcategory_budgets' as table_name, COUNT(*) as remaining_rows FROM public.subcategory_budgets
UNION ALL SELECT 'category_budgets', COUNT(*) FROM public.category_budgets
UNION ALL SELECT 'transactions', COUNT(*) FROM public.transactions
UNION ALL SELECT 'recurring_transactions', COUNT(*) FROM public.recurring_transactions
UNION ALL SELECT 'subcategories', COUNT(*) FROM public.subcategories
UNION ALL SELECT 'categories', COUNT(*) FROM public.categories
UNION ALL SELECT 'budget_book_invites', COUNT(*) FROM public.budget_book_invites
UNION ALL SELECT 'budget_book_members', COUNT(*) FROM public.budget_book_members
UNION ALL SELECT 'budget_books', COUNT(*) FROM public.budget_books;
