import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useBudgetBook } from '@/contexts/BudgetBookContext';

export interface SubcategoryBudget {
  id: string;
  subcategory_id: string;
  budget_amount: number;
  month: number;
  year: number;
  subcategories?: {
    name: string;
    category_id: string;
  };
}

export const useSubcategoryBudgets = (month: number, year: number) => {
  const queryClient = useQueryClient();
  const { currentBudgetBook } = useBudgetBook();

  // Convert 0-indexed month to 1-indexed for database
  const dbMonth = month + 1;

  // Helper to get previous month/year (works with 1-indexed months)
  const getPreviousMonth = (m: number, y: number) => {
    if (m === 1) return { month: 12, year: y - 1 };
    return { month: m - 1, year: y };
  };

  const budgetsQuery = useQuery({
    queryKey: ['subcategory-budgets', dbMonth, year, currentBudgetBook?.id],
    queryFn: async () => {
      if (!currentBudgetBook) return [];

      let query = supabase
        .from('subcategory_budgets')
        .select(`
          *,
          subcategories(name, category_id)
        `)
        .eq('budget_book_id', currentBudgetBook.id);

      if (currentBudgetBook.book_type === 'standard') {
        query = query.eq('month', dbMonth).eq('year', year);
      }

      const { data, error } = await query;

      if (error) throw error;

      // If budgets exist, return them
      if (data && data.length > 0) {
        return data as SubcategoryBudget[];
      }

      // No budgets and it's an event book? Return empty.
      if (currentBudgetBook.book_type === 'event') return [];

      // No budgets for this month (standard) - try to rollover from previous month
      const prev = getPreviousMonth(dbMonth, year);
      const { data: prevData, error: prevError } = await supabase
        .from('subcategory_budgets')
        .select(`
          *,
          subcategories(name, category_id)
        `)
        .eq('budget_book_id', currentBudgetBook.id)
        .eq('month', prev.month)
        .eq('year', prev.year);

      if (prevError) throw prevError;

      // If we have previous month budgets, copy them
      if (prevData && prevData.length > 0) {
        const newBudgets = prevData.map(b => ({
          subcategory_id: b.subcategory_id,
          budget_amount: b.budget_amount,
          month: dbMonth,
          year: year,
          budget_book_id: currentBudgetBook.id,
        }));

        const { data: insertedData, error: insertError } = await supabase
          .from('subcategory_budgets')
          .insert(newBudgets)
          .select(`
            *,
            subcategories(name, category_id)
          `);

        if (insertError) {
          console.error('Failed to rollover subcategory budgets:', insertError);
          return [];
        }

        return insertedData as SubcategoryBudget[];
      }

      return [];
    },
    enabled: !!currentBudgetBook,
  });

  const upsertBudgetMutation = useMutation({
    mutationFn: async (budget: {
      subcategory_id: string;
      budget_amount: number;
      month: number;
      year: number;
    }) => {
      if (!currentBudgetBook) throw new Error('No budget book selected');

      // Convert 0-indexed month to 1-indexed for database
      const budgetDbMonth = budget.month + 1;

      const { data, error } = await supabase
        .from('subcategory_budgets')
        .upsert(
          {
            subcategory_id: budget.subcategory_id,
            budget_amount: budget.budget_amount,
            month: budgetDbMonth,
            year: budget.year,
            budget_book_id: currentBudgetBook.id,
          },
          {
            onConflict: 'subcategory_id,month,year',
          }
        )
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategory-budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Subcategory budget updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update subcategory budget');
    },
  });

  return {
    subcategoryBudgets: budgetsQuery.data || [],
    isLoading: budgetsQuery.isLoading,
    upsertSubcategoryBudget: upsertBudgetMutation.mutate,
  };
};
