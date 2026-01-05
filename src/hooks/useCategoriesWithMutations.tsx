import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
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

export const useCategoriesWithMutations = () => {
  const { user } = useAuth();
  const { currentBudgetBook } = useBudgetBook();
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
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

  const addCategoryMutation = useMutation({
    mutationFn: async (category: {
      name: string;
      type: CategoryType;
      icon?: string;
      color?: string;
    }) => {
      if (!user) throw new Error('User not authenticated');
      if (!currentBudgetBook) throw new Error('No budget book selected');

      const { data, error } = await supabase
        .from('categories')
        .insert({
          name: category.name,
          type: category.type,
          budget_book_id: currentBudgetBook.id,
          icon: category.icon || null,
          color: category.color || null,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category added successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add category');
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({
      id,
      name,
      icon,
      color,
    }: {
      id: string;
      name?: string;
      icon?: string;
      color?: string;
    }) => {
      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (icon !== undefined) updateData.icon = icon;
      if (color !== undefined) updateData.color = color;

      const { data, error } = await supabase
        .from('categories')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update category');
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return id;
    },
    onSuccess: (deletedId) => {
      // Optimistically update the cache
      queryClient.setQueryData(['categories'], (old: Category[] | undefined) => {
        return old?.filter(cat => cat.id !== deletedId) || [];
      });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Category deleted successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete category');
    },
  });

  return {
    categories: categoriesQuery.data || [],
    isLoading: categoriesQuery.isLoading,
    addCategory: addCategoryMutation.mutate,
    updateCategory: updateCategoryMutation.mutate,
    deleteCategory: deleteCategoryMutation.mutate,
  };
};

export const useSubcategoriesWithMutations = (categoryId?: string) => {
  const queryClient = useQueryClient();

  const subcategoriesQuery = useQuery({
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

  const addSubcategoryMutation = useMutation({
    mutationFn: async ({
      name,
      category_id,
    }: {
      name: string;
      category_id: string;
    }) => {
      const { data, error } = await supabase
        .from('subcategories')
        .insert({
          name,
          category_id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      toast.success('Subcategory added successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add subcategory');
    },
  });

  const updateSubcategoryMutation = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { data, error } = await supabase
        .from('subcategories')
        .update({ name })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      toast.success('Subcategory updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update subcategory');
    },
  });

  const deleteSubcategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('subcategories')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      toast.success('Subcategory deleted successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete subcategory');
    },
  });

  return {
    subcategories: subcategoriesQuery.data || [],
    isLoading: subcategoriesQuery.isLoading,
    addSubcategory: addSubcategoryMutation.mutate,
    updateSubcategory: updateSubcategoryMutation.mutate,
    deleteSubcategory: deleteSubcategoryMutation.mutate,
  };
};
