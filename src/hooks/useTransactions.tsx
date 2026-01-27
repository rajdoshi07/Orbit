import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useBudgetBook } from '@/contexts/BudgetBookContext';
import { attachmentService } from '@/lib/attachmentService';

export type TransactionType = 'income' | 'expense' | 'investment';

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  converted_amount: number | null;
  category_id: string | null;
  subcategory_id: string | null;
  description: string | null;
  transaction_date: string;
  created_at: string;
  attachment_url: string | null;
  profiles?: {
    full_name: string;
  };
  categories?: {
    name: string;
  };
  subcategories?: {
    name: string;
  };
}

export const useTransactions = (month: number, year: number) => {
  const { user } = useAuth();
  const { currentBudgetBook } = useBudgetBook();

  return useQuery({
    queryKey: ['transactions', month, year, currentBudgetBook?.id],
    queryFn: async () => {
      if (!user || !currentBudgetBook) return [];

      let query = supabase
        .from('transactions')
        .select(`
          *,
          profiles(full_name),
          categories(name),
          subcategories(name)
        `)
        .eq('budget_book_id', currentBudgetBook.id);

      if (currentBudgetBook.book_type === 'standard') {
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0, 23, 59, 59);
        query = query
          .gte('transaction_date', startDate.toISOString())
          .lte('transaction_date', endDate.toISOString());
      }

      const { data, error } = await query.order('transaction_date', { ascending: false });

      if (error) throw error;
      return data as unknown as Transaction[];
    },
    enabled: !!user && !!currentBudgetBook,
  });
};

export const useAddTransaction = () => {
  const { user } = useAuth();
  const { currentBudgetBook } = useBudgetBook();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transaction: {
      type: TransactionType;
      amount: number;
      currency: string;
      converted_amount?: number;
      category_id?: string;
      subcategory_id?: string;
      description: string;
      transaction_date: string;
      attachment_url?: string;
    }) => {
      if (!user) throw new Error('User not authenticated');
      if (!currentBudgetBook) throw new Error('No budget book selected');

      const { data, error } = await supabase
        .from('transactions')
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
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
};

export const useUpdateTransaction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...transaction }: {
      id: string;
      type?: TransactionType;
      amount?: number;
      currency?: string;
      converted_amount?: number;
      category_id?: string | null;
      subcategory_id?: string | null;
      description?: string;
      transaction_date?: string;
      attachment_url?: string | null;
    }) => {
      const { data, error } = await supabase
        .from('transactions')
        .update(transaction)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
};


export const useDeleteTransaction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transaction: Transaction) => {
      // 1. Cleanup storage if attachment exists
      if (transaction.attachment_url) {
        await attachmentService.deleteFile(transaction.attachment_url);
      }

      // 2. Delete the record
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transaction.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
};