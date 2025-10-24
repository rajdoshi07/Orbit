import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface Transaction {
  id: string;
  user_id: string;
  type: 'income' | 'expense';
  amount: number;
  currency: string;
  converted_amount: number | null;
  category_id: string | null;
  subcategory_id: string | null;
  description: string | null;
  transaction_date: string;
  created_at: string;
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

  return useQuery({
    queryKey: ['transactions', month, year],
    queryFn: async () => {
      if (!user) return [];
      
      const startDate = new Date(year, month, 1);
      const endDate = new Date(year, month + 1, 0, 23, 59, 59);

      const { data, error } = await supabase
        .from('transactions')
        .select(`
          *,
          profiles(full_name),
          categories(name),
          subcategories(name)
        `)
        .gte('transaction_date', startDate.toISOString())
        .lte('transaction_date', endDate.toISOString())
        .order('transaction_date', { ascending: false });

      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!user,
  });
};

export const useAddTransaction = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transaction: {
      type: 'income' | 'expense';
      amount: number;
      currency: string;
      converted_amount?: number;
      category_id?: string;
      subcategory_id?: string;
      description: string;
      transaction_date: string;
    }) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('transactions')
        .insert({
          ...transaction,
          user_id: user.id,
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