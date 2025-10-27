import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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

  const budgetsQuery = useQuery({
    queryKey: ['budgets', month, year],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('category_budgets')
        .select(`
          *,
          categories(name, type)
        `)
        .eq('month', month)
        .eq('year', year);

      if (error) throw error;
      return data as CategoryBudget[];
    },
  });




  console.log(budgetsQuery.data);

  const upsertBudgetMutation = useMutation({
    mutationFn: async (budget: {
      category_id: string;
      budget_amount: number;
      month: number;
      year: number;
      auto_reinitialize?: boolean;
      income_percentage?: number | null;
      fixed_amount?: number | null;
    }) => {
      const { data, error } = await supabase
        .from('category_budgets')
        .upsert(
          {
            category_id: budget.category_id,
            budget_amount: budget.budget_amount,
            month: budget.month,
            year: budget.year,
            auto_reinitialize: budget.auto_reinitialize ?? true,
            income_percentage: budget.income_percentage ?? null,
            fixed_amount: budget.fixed_amount ?? null,
          },
          {
            onConflict: 'category_id,month,year',
          }
        )
        .select()
        .single();

      if (error) throw error;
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
