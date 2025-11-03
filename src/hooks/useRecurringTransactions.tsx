import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import { useBudgetBook } from '@/contexts/BudgetBookContext';

export interface RecurringTransaction {
  id: string;
  user_id: string;
  type: 'income' | 'expense';
  amount: number;
  currency: string;
  category_id: string | null;
  subcategory_id: string | null;
  description: string | null;
  frequency: 'daily' | 'weekly' | 'monthly';
  start_date: string;
  end_date: string | null;
  last_executed_at: string | null;
  next_execution_at: string;
  is_active: boolean;
  created_at: string;
  categories?: {
    name: string;
  };
  subcategories?: {
    name: string;
  };
}

export const useRecurringTransactions = () => {
  const { user } = useAuth();
  const { currentBudgetBook } = useBudgetBook();
  const queryClient = useQueryClient();

  const recurringQuery = useQuery({
    queryKey: ['recurring_transactions', currentBudgetBook?.id],
    queryFn: async () => {
      if (!user || !currentBudgetBook) return [];

      const { data, error } = await supabase
        .from('recurring_transactions')
        .select(`
          *,
          categories(name),
          subcategories(name)
        `)
        .eq('budget_book_id', currentBudgetBook.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as RecurringTransaction[];
    },
    enabled: !!user && !!currentBudgetBook,
  });

  const addRecurringMutation = useMutation({
    mutationFn: async (transaction: {
      type: 'income' | 'expense';
      amount: number;
      currency: string;
      category_id?: string;
      subcategory_id?: string;
      description: string;
      frequency: 'daily' | 'weekly' | 'monthly';
      start_date: string;
      end_date?: string;
    }) => {
      if (!user) throw new Error('User not authenticated');
      if (!currentBudgetBook) throw new Error('No budget book selected');

      // Calculate next execution date
      const startDate = new Date(transaction.start_date);
      let nextExecution = new Date(startDate);

      const { data, error } = await supabase
        .from('recurring_transactions')
        .insert({
          ...transaction,
          user_id: user.id,
          budget_book_id: currentBudgetBook.id,
          next_execution_at: nextExecution.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
      toast.success('Recurring transaction added successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add recurring transaction');
    },
  });

  const updateRecurringMutation = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<RecurringTransaction> & { id: string }) => {
      const { data, error } = await supabase
        .from('recurring_transactions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
      toast.success('Recurring transaction updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update recurring transaction');
    },
  });

  const deleteRecurringMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('recurring_transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
      toast.success('Recurring transaction deleted successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete recurring transaction');
    },
  });

  return {
    recurringTransactions: recurringQuery.data || [],
    isLoading: recurringQuery.isLoading,
    addRecurring: addRecurringMutation.mutate,
    updateRecurring: updateRecurringMutation.mutate,
    deleteRecurring: deleteRecurringMutation.mutate,
  };
};

export const useAddRecurringTransaction = () => {
  const { user } = useAuth();
  const { currentBudgetBook } = useBudgetBook();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transaction: {
      type: 'income' | 'expense';
      amount: number;
      currency: string;
      category_id?: string;
      subcategory_id?: string;
      description: string;
      frequency: string;
      start_date: string;
      end_date?: string;
      next_execution_at: string;
      is_active: boolean;
    }) => {
      if (!user) throw new Error('User not authenticated');
      if (!currentBudgetBook) throw new Error('No budget book selected');

      const { data, error } = await supabase
        .from('recurring_transactions')
        .insert({
          ...transaction,
          user_id: user.id,
          budget_book_id: currentBudgetBook.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
      toast.success('Recurring transaction scheduled successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to schedule recurring transaction');
    },
  });
};
