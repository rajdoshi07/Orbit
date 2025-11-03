-- Create budget_books table
CREATE TABLE public.budget_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create budget_book_members table (junction table for many-to-many relationship)
CREATE TABLE public.budget_book_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_book_id UUID NOT NULL REFERENCES public.budget_books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'member'::app_role,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(budget_book_id, user_id)
);

-- Create budget_book_invites table for invite system
CREATE TABLE public.budget_book_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_book_id UUID NOT NULL REFERENCES public.budget_books(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add budget_book_id to existing tables
ALTER TABLE public.categories ADD COLUMN budget_book_id UUID REFERENCES public.budget_books(id) ON DELETE CASCADE;
ALTER TABLE public.transactions ADD COLUMN budget_book_id UUID REFERENCES public.budget_books(id) ON DELETE CASCADE;
ALTER TABLE public.recurring_transactions ADD COLUMN budget_book_id UUID REFERENCES public.budget_books(id) ON DELETE CASCADE;
ALTER TABLE public.category_budgets ADD COLUMN budget_book_id UUID REFERENCES public.budget_books(id) ON DELETE CASCADE;
ALTER TABLE public.subcategory_budgets ADD COLUMN budget_book_id UUID REFERENCES public.budget_books(id) ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX idx_budget_book_members_user_id ON public.budget_book_members(user_id);
CREATE INDEX idx_budget_book_members_budget_book_id ON public.budget_book_members(budget_book_id);
CREATE INDEX idx_categories_budget_book_id ON public.categories(budget_book_id);
CREATE INDEX idx_transactions_budget_book_id ON public.transactions(budget_book_id);
CREATE INDEX idx_recurring_transactions_budget_book_id ON public.recurring_transactions(budget_book_id);
CREATE INDEX idx_category_budgets_budget_book_id ON public.category_budgets(budget_book_id);
CREATE INDEX idx_subcategory_budgets_budget_book_id ON public.subcategory_budgets(budget_book_id);

-- Security definer function to check budget book membership
CREATE OR REPLACE FUNCTION public.is_budget_book_member(_user_id UUID, _budget_book_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.budget_book_members
    WHERE user_id = _user_id
      AND budget_book_id = _budget_book_id
  )
$$;

-- Security definer function to check if user is budget book admin
CREATE OR REPLACE FUNCTION public.is_budget_book_admin(_user_id UUID, _budget_book_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.budget_book_members
    WHERE user_id = _user_id
      AND budget_book_id = _budget_book_id
      AND role = 'admin'::app_role
  )
$$;

-- RLS policies for budget_books
ALTER TABLE public.budget_books ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view budget books they are members of"
ON public.budget_books
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), id));

CREATE POLICY "Authenticated users can create budget books"
ON public.budget_books
FOR INSERT
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Admins can update their budget books"
ON public.budget_books
FOR UPDATE
USING (public.is_budget_book_admin(auth.uid(), id));

CREATE POLICY "Admins can delete their budget books"
ON public.budget_books
FOR DELETE
USING (public.is_budget_book_admin(auth.uid(), id));

-- RLS policies for budget_book_members
ALTER TABLE public.budget_book_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view members of budget books they belong to"
ON public.budget_book_members
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Admins can add members to their budget books"
ON public.budget_book_members
FOR INSERT
WITH CHECK (public.is_budget_book_admin(auth.uid(), budget_book_id));

CREATE POLICY "Admins can update members in their budget books"
ON public.budget_book_members
FOR UPDATE
USING (public.is_budget_book_admin(auth.uid(), budget_book_id));

CREATE POLICY "Admins can remove members from their budget books"
ON public.budget_book_members
FOR DELETE
USING (public.is_budget_book_admin(auth.uid(), budget_book_id));

-- RLS policies for budget_book_invites
ALTER TABLE public.budget_book_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view invites for budget books they admin"
ON public.budget_book_invites
FOR SELECT
USING (public.is_budget_book_admin(auth.uid(), budget_book_id));

CREATE POLICY "Anyone can view invites by token (for acceptance)"
ON public.budget_book_invites
FOR SELECT
USING (true);

CREATE POLICY "Admins can create invites for their budget books"
ON public.budget_book_invites
FOR INSERT
WITH CHECK (public.is_budget_book_admin(auth.uid(), budget_book_id) AND auth.uid() = invited_by);

CREATE POLICY "Admins can delete invites for their budget books"
ON public.budget_book_invites
FOR DELETE
USING (public.is_budget_book_admin(auth.uid(), budget_book_id));

CREATE POLICY "Users can update invites when accepting"
ON public.budget_book_invites
FOR UPDATE
USING (used_at IS NULL AND expires_at > now());

-- Update RLS policies for categories
DROP POLICY IF EXISTS "Everyone can view categories" ON public.categories;
DROP POLICY IF EXISTS "everyone can edit category" ON public.categories;

CREATE POLICY "Users can view categories in their budget books"
ON public.categories
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Users can manage categories in their budget books"
ON public.categories
FOR ALL
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

-- Update RLS policies for subcategories
DROP POLICY IF EXISTS "Everyone can view subcategories" ON public.subcategories;
DROP POLICY IF EXISTS "everyone can delete sub category" ON public.subcategories;
DROP POLICY IF EXISTS "everyone can edit subcategory" ON public.subcategories;

CREATE POLICY "Users can view subcategories in their budget books"
ON public.subcategories
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.categories
    WHERE categories.id = subcategories.category_id
    AND public.is_budget_book_member(auth.uid(), categories.budget_book_id)
  )
);

CREATE POLICY "Users can manage subcategories in their budget books"
ON public.subcategories
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.categories
    WHERE categories.id = subcategories.category_id
    AND public.is_budget_book_member(auth.uid(), categories.budget_book_id)
  )
);

-- Update RLS policies for transactions
DROP POLICY IF EXISTS "Users can view all family transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can insert own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can update own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can delete own transactions" ON public.transactions;

CREATE POLICY "Users can view transactions in their budget books"
ON public.transactions
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Users can insert transactions in their budget books"
ON public.transactions
FOR INSERT
WITH CHECK (public.is_budget_book_member(auth.uid(), budget_book_id) AND auth.uid() = user_id);

CREATE POLICY "Users can update their own transactions in budget books"
ON public.transactions
FOR UPDATE
USING (public.is_budget_book_member(auth.uid(), budget_book_id) AND auth.uid() = user_id);

CREATE POLICY "Users can delete their own transactions in budget books"
ON public.transactions
FOR DELETE
USING (public.is_budget_book_member(auth.uid(), budget_book_id) AND auth.uid() = user_id);

-- Update RLS policies for recurring_transactions
DROP POLICY IF EXISTS "Users can view all recurring transactions" ON public.recurring_transactions;
DROP POLICY IF EXISTS "Users can insert own recurring transactions" ON public.recurring_transactions;
DROP POLICY IF EXISTS "Users can update own recurring transactions" ON public.recurring_transactions;
DROP POLICY IF EXISTS "Users can delete own recurring transactions" ON public.recurring_transactions;

CREATE POLICY "Users can view recurring transactions in their budget books"
ON public.recurring_transactions
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Users can insert recurring transactions in their budget books"
ON public.recurring_transactions
FOR INSERT
WITH CHECK (public.is_budget_book_member(auth.uid(), budget_book_id) AND auth.uid() = user_id);

CREATE POLICY "Users can update their recurring transactions in budget books"
ON public.recurring_transactions
FOR UPDATE
USING (public.is_budget_book_member(auth.uid(), budget_book_id) AND auth.uid() = user_id);

CREATE POLICY "Users can delete their recurring transactions in budget books"
ON public.recurring_transactions
FOR DELETE
USING (public.is_budget_book_member(auth.uid(), budget_book_id) AND auth.uid() = user_id);

-- Update RLS policies for category_budgets
DROP POLICY IF EXISTS "Everyone can view budgets" ON public.category_budgets;
DROP POLICY IF EXISTS "Everyone can insert budgets" ON public.category_budgets;
DROP POLICY IF EXISTS "Everyone can update budgets" ON public.category_budgets;
DROP POLICY IF EXISTS "Everyone can delete budgets" ON public.category_budgets;

CREATE POLICY "Users can view budgets in their budget books"
ON public.category_budgets
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Users can manage budgets in their budget books"
ON public.category_budgets
FOR ALL
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

-- Update RLS policies for subcategory_budgets
DROP POLICY IF EXISTS "Everyone can view subcategory budgets" ON public.subcategory_budgets;
DROP POLICY IF EXISTS "Everyone can manage subcategory budgets" ON public.subcategory_budgets;

CREATE POLICY "Users can view subcategory budgets in their budget books"
ON public.subcategory_budgets
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Users can manage subcategory budgets in their budget books"
ON public.subcategory_budgets
FOR ALL
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

-- Trigger to automatically add creator as admin member when budget book is created
CREATE OR REPLACE FUNCTION public.handle_new_budget_book()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.budget_book_members (budget_book_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'admin'::app_role);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_budget_book_created
AFTER INSERT ON public.budget_books
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_budget_book();

-- Trigger to update updated_at for budget_books
CREATE TRIGGER update_budget_books_updated_at
BEFORE UPDATE ON public.budget_books
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();