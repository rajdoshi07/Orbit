-- =============================================
-- CLEANUP ALL USERS SCRIPT
-- This script removes ALL users and their associated data
-- WARNING: This is destructive and cannot be undone!
-- Run this in Supabase SQL Editor
-- =============================================

-- Disable triggers temporarily to avoid foreign key issues
SET session_replication_role = 'replica';

-- Step 1: Delete all data from tables (same as cleanup-database.sql)
DELETE FROM public.subcategory_budgets;
DELETE FROM public.category_budgets;
DELETE FROM public.transactions;
DELETE FROM public.recurring_transactions;
DELETE FROM public.subcategories;
DELETE FROM public.categories;
DELETE FROM public.budget_book_invites;
DELETE FROM public.budget_book_members;
DELETE FROM public.budget_books;

-- Step 2: Delete user-related data
DELETE FROM public.user_roles;
DELETE FROM public.profiles;

-- Step 3: Delete all users from auth.users
-- This will cascade to any remaining auth-related tables
DELETE FROM auth.users;

-- Re-enable triggers
SET session_replication_role = 'origin';

-- Verify cleanup
SELECT 'profiles' as table_name, COUNT(*) as remaining_rows FROM public.profiles
UNION ALL SELECT 'user_roles', COUNT(*) FROM public.user_roles
UNION ALL SELECT 'auth.users', COUNT(*) FROM auth.users;
