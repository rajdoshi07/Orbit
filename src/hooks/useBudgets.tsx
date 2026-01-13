import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useBudgetBook } from '@/contexts/BudgetBookContext';

export interface CategoryBudget {
  id: string;
  category_id: string;
  budget_amount: number;
  month: number;
  year: number;
  auto_reinitialize: boolean;
  income_percentage: number | null;
  fixed_amount: number | null;
  categories?: {
    name: string;
    type: string;
  };
}

export const useBudgets = (month: number, year: number) => {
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
    queryKey: ['budgets', dbMonth, year, currentBudgetBook?.id],
    queryFn: async () => {
      if (!currentBudgetBook) return [];

      let query = supabase
        .from('category_budgets')
        .select(`
          *,
          categories(name, type)
        `)
        .eq('budget_book_id', currentBudgetBook.id);

      if (currentBudgetBook.book_type === 'standard') {
        query = query.eq('month', dbMonth).eq('year', year);
      }

      const { data, error } = await query;

      if (error) throw error;

      // If budgets exist, return them. For event books, this returns everything.
      if (data && data.length > 0) {
        // For event books, ensuring we have unique categories might be needed if duplicates exist across months, 
        // but let's return all and let the component decide or just use them as is.
        return data as CategoryBudget[];
      }

      // No budgets found. If event book, return empty.
      if (currentBudgetBook.book_type === 'event') return [];

      // Standard book: try to rollover from previous month
      const prev = getPreviousMonth(dbMonth, year);
      const { data: prevData, error: prevError } = await supabase
        .from('category_budgets')
        .select(`
          *,
          categories(name, type)
        `)
        .eq('budget_book_id', currentBudgetBook.id)
        .eq('month', prev.month)
        .eq('year', prev.year);

      if (prevError) throw prevError;

      // If we have previous month budgets with auto_reinitialize, copy them
      if (prevData && prevData.length > 0) {
        const budgetsToRollover = prevData.filter(b => b.auto_reinitialize);

        if (budgetsToRollover.length > 0) {
          const newBudgets = budgetsToRollover.map(b => ({
            category_id: b.category_id,
            budget_amount: b.budget_amount,
            month: dbMonth,
            year: year,
            budget_book_id: currentBudgetBook.id,
            auto_reinitialize: b.auto_reinitialize,
            income_percentage: b.income_percentage,
            fixed_amount: b.fixed_amount,
          }));

          const { data: insertedData, error: insertError } = await supabase
            .from('category_budgets')
            .insert(newBudgets)
            .select(`
              *,
              categories(name, type)
            `);

          if (insertError) {
            console.error('Failed to rollover budgets:', insertError);
            return [];
          }

          return insertedData as CategoryBudget[];
        }
      }

      return [];
    },
    enabled: !!currentBudgetBook,
  });

  const upsertBudgetMutation = useMutation({
    mutationFn: async (budget: {
      category_id: string;
      budget_amount: number;
      month: number;
      year: number;
      auto_reinitialize?: boolean;
      income_percentage?: number | null;
      fixed_amount?: number | null;
      propagateToFuture?: boolean;
    }) => {
      if (!currentBudgetBook) throw new Error('No budget book selected');

      const autoReinit = budget.auto_reinitialize ?? true;
      // Convert 0-indexed month to 1-indexed for database
      const budgetDbMonth = budget.month + 1;

      const { data, error } = await supabase
        .from('category_budgets')
        .upsert(
          {
            category_id: budget.category_id,
            budget_amount: budget.budget_amount,
            month: budgetDbMonth,
            year: budget.year,
            budget_book_id: currentBudgetBook.id,
            auto_reinitialize: autoReinit,
            income_percentage: budget.income_percentage ?? null,
            fixed_amount: budget.fixed_amount ?? null,
          },
          {
            onConflict: 'category_id,month,year,budget_book_id',
          }
        )
        .select()
        .single();

      if (error) throw error;

      // If auto_reinitialize is true, update future months that exist
      if (autoReinit && budget.propagateToFuture !== false) {
        // Get all future budgets for this category
        const { data: futureBudgets } = await supabase
          .from('category_budgets')
          .select('id, month, year')
          .eq('budget_book_id', currentBudgetBook.id)
          .eq('category_id', budget.category_id)
          .eq('auto_reinitialize', true);

        if (futureBudgets && futureBudgets.length > 0) {
          // Filter to only future months (database months are 1-indexed)
          const currentDate = new Date(budget.year, budget.month); // budget.month is 0-indexed
          const futureToUpdate = futureBudgets.filter(fb => {
            const fbDate = new Date(fb.year, fb.month - 1); // fb.month is 1-indexed
            return fbDate > currentDate;
          });

          // Update each future budget
          for (const fb of futureToUpdate) {
            await supabase
              .from('category_budgets')
              .update({
                budget_amount: budget.budget_amount,
                income_percentage: budget.income_percentage ?? null,
                fixed_amount: budget.fixed_amount ?? null,
              })
              .eq('id', fb.id);
          }
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Budget updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update budget');
    },
  });

  return {
    budgets: budgetsQuery.data || [],
    isLoading: budgetsQuery.isLoading,
    upsertBudget: upsertBudgetMutation.mutate,
  };
};
