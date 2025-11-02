-- Create subcategory_budgets table
CREATE TABLE IF NOT EXISTS public.subcategory_budgets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subcategory_id UUID NOT NULL REFERENCES public.subcategories(id) ON DELETE CASCADE,
  budget_amount NUMERIC NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(subcategory_id, month, year)
);

-- Enable RLS
ALTER TABLE public.subcategory_budgets ENABLE ROW LEVEL SECURITY;

-- RLS policies for subcategory_budgets
CREATE POLICY "Everyone can view subcategory budgets"
  ON public.subcategory_budgets
  FOR SELECT
  USING (true);

CREATE POLICY "Everyone can manage subcategory budgets"
  ON public.subcategory_budgets
  FOR ALL
  USING (true);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_subcategory_budgets_month_year 
  ON public.subcategory_budgets(month, year);

-- Function to calculate and update category budget from subcategories
CREATE OR REPLACE FUNCTION public.update_category_budget_from_subcategories()
RETURNS TRIGGER AS $$
DECLARE
  v_category_id UUID;
  v_total_budget NUMERIC;
BEGIN
  -- Get the category_id for this subcategory
  SELECT category_id INTO v_category_id
  FROM public.subcategories
  WHERE id = COALESCE(NEW.subcategory_id, OLD.subcategory_id);

  -- Calculate total budget for all subcategories of this category for this month/year
  SELECT COALESCE(SUM(budget_amount), 0) INTO v_total_budget
  FROM public.subcategory_budgets sb
  JOIN public.subcategories s ON sb.subcategory_id = s.id
  WHERE s.category_id = v_category_id
    AND sb.month = COALESCE(NEW.month, OLD.month)
    AND sb.year = COALESCE(NEW.year, OLD.year);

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
    COALESCE(NEW.month, OLD.month), 
    COALESCE(NEW.year, OLD.year),
    true
  )
  ON CONFLICT (category_id, month, year) 
  DO UPDATE SET 
    budget_amount = v_total_budget,
    updated_at = now();

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to update category budget when subcategory budget changes
CREATE TRIGGER trigger_update_category_budget_on_insert_update
  AFTER INSERT OR UPDATE ON public.subcategory_budgets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_category_budget_from_subcategories();

-- Trigger to update category budget when subcategory budget is deleted
CREATE TRIGGER trigger_update_category_budget_on_delete
  AFTER DELETE ON public.subcategory_budgets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_category_budget_from_subcategories();

-- Add trigger for updated_at on subcategory_budgets
CREATE TRIGGER handle_subcategory_budgets_updated_at
  BEFORE UPDATE ON public.subcategory_budgets
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();