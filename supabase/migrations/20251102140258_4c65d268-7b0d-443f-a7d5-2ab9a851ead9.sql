-- Drop all triggers first
DROP TRIGGER IF EXISTS update_category_budget_on_subcategory_change ON public.subcategory_budgets CASCADE;
DROP TRIGGER IF EXISTS trigger_update_category_budget_on_insert_update ON public.subcategory_budgets CASCADE;
DROP TRIGGER IF EXISTS trigger_update_category_budget_on_delete ON public.subcategory_budgets CASCADE;

-- Now drop the function
DROP FUNCTION IF EXISTS public.update_category_budget_from_subcategories() CASCADE;

-- Recreate the function with proper deletion handling
CREATE OR REPLACE FUNCTION public.update_category_budget_from_subcategories()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category_id UUID;
  v_total_budget NUMERIC;
  v_month INTEGER;
  v_year INTEGER;
BEGIN
  -- Handle DELETE operation
  IF TG_OP = 'DELETE' THEN
    -- Get category_id from the deleted subcategory
    SELECT category_id INTO v_category_id
    FROM public.subcategories
    WHERE id = OLD.subcategory_id;
    
    v_month := OLD.month;
    v_year := OLD.year;
  ELSE
    -- Handle INSERT or UPDATE
    SELECT category_id INTO v_category_id
    FROM public.subcategories
    WHERE id = NEW.subcategory_id;
    
    v_month := NEW.month;
    v_year := NEW.year;
  END IF;

  -- Skip if category_id is null (shouldn't happen, but safety check)
  IF v_category_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Calculate total budget for all subcategories of this category for this month/year
  SELECT COALESCE(SUM(budget_amount), 0) INTO v_total_budget
  FROM public.subcategory_budgets sb
  JOIN public.subcategories s ON sb.subcategory_id = s.id
  WHERE s.category_id = v_category_id
    AND sb.month = v_month
    AND sb.year = v_year;

  -- Update or insert the category budget
  INSERT INTO public.category_budgets (
    category_id, 
    budget_amount, 
    month, 
    year,
    auto_reinitialize
  )
  VALUES (
    v_category_id, 
    v_total_budget, 
    v_month, 
    v_year,
    true
  )
  ON CONFLICT (category_id, month, year) 
  DO UPDATE SET 
    budget_amount = v_total_budget,
    updated_at = now();

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recreate the trigger
CREATE TRIGGER update_category_budget_on_subcategory_change
AFTER INSERT OR UPDATE OR DELETE ON public.subcategory_budgets
FOR EACH ROW
EXECUTE FUNCTION public.update_category_budget_from_subcategories();

-- Add CASCADE delete for category budgets when category is deleted
ALTER TABLE public.category_budgets
DROP CONSTRAINT IF EXISTS category_budgets_category_id_fkey;

ALTER TABLE public.category_budgets
ADD CONSTRAINT category_budgets_category_id_fkey
FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE;

-- Add CASCADE delete for subcategory budgets when subcategory is deleted
ALTER TABLE public.subcategory_budgets
DROP CONSTRAINT IF EXISTS subcategory_budgets_subcategory_id_fkey;

ALTER TABLE public.subcategory_budgets
ADD CONSTRAINT subcategory_budgets_subcategory_id_fkey
FOREIGN KEY (subcategory_id) REFERENCES public.subcategories(id) ON DELETE CASCADE;

-- Add CASCADE delete for subcategories when category is deleted
ALTER TABLE public.subcategories
DROP CONSTRAINT IF EXISTS subcategories_category_id_fkey;

ALTER TABLE public.subcategories
ADD CONSTRAINT subcategories_category_id_fkey
FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE;