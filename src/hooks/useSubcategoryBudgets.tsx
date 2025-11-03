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

  const budgetsQuery = useQuery({
    queryKey: ['subcategory-budgets', month, year, currentBudgetBook?.id],
    queryFn: async () => {
      if (!currentBudgetBook) return [];
      
      const { data, error } = await supabase
        .from('subcategory_budgets')
        .select(`
          *,
          subcategories(name, category_id)
        `)
        .eq('budget_book_id', currentBudgetBook.id)
        .eq('month', month)
        .eq('year', year);

      if (error) throw error;
      return data as SubcategoryBudget[];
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

      const { data, error } = await supabase
        .from('subcategory_budgets')
        .upsert(
          {
            subcategory_id: budget.subcategory_id,
            budget_amount: budget.budget_amount,
            month: budget.month,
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
