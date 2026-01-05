-- Add 'investment' to the transaction_type enum
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'investment';

-- Add 'investment' to the category_type enum  
ALTER TYPE public.category_type ADD VALUE IF NOT EXISTS 'investment';