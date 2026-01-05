import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useBudgetBook } from '@/contexts/BudgetBookContext';

export type CategoryType = 'income' | 'expense' | 'investment';

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string | null;
  color: string | null;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
}

export const useCategories = () => {
  const { currentBudgetBook } = useBudgetBook();
  
  return useQuery({
    queryKey: ['categories', currentBudgetBook?.id],
    queryFn: async () => {
      if (!currentBudgetBook) return [];
      
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('budget_book_id', currentBudgetBook.id)
        .order('name');

      if (error) throw error;
      return data as Category[];
    },
    enabled: !!currentBudgetBook,
  });
};

export const useSubcategories = (categoryId?: string) => {
  return useQuery({
    queryKey: ['subcategories', categoryId],
    queryFn: async () => {
      if (!categoryId) return [];
      
      const { data, error } = await supabase
        .from('subcategories')
        .select('*')
        .eq('category_id', categoryId)
        .order('name');

      if (error) throw error;
      return data as Subcategory[];
    },
    enabled: !!categoryId,
  });
};