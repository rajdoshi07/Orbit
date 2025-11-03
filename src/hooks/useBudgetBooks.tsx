import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useBudgetBooks = () => {
  const queryClient = useQueryClient();

  const createBudgetBook = useMutation({
    mutationFn: async (name: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('budget_books')
        .insert([{ name, created_by: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-books'] });
      toast.success('Budget book created successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create budget book');
    },
  });

  const inviteMember = useMutation({
    mutationFn: async ({ budgetBookId, email }: { budgetBookId: string; email: string }) => {
      const { data, error } = await supabase.functions.invoke('send-budget-book-invite', {
        body: { budgetBookId, email },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Invite sent successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to send invite');
    },
  });

  const acceptInvite = useMutation({
    mutationFn: async (token: string) => {
      const { data: invite, error: fetchError } = await supabase
        .from('budget_book_invites')
        .select('*')
        .eq('token', token)
        .is('used_at', null)
        .single();

      if (fetchError) throw new Error('Invalid or expired invite');
      if (new Date(invite.expires_at) < new Date()) {
        throw new Error('This invite has expired');
      }

      const { error: memberError } = await supabase
        .from('budget_book_members')
        .insert({
          budget_book_id: invite.budget_book_id,
          user_id: (await supabase.auth.getUser()).data.user?.id,
          role: 'member',
        });

      if (memberError) throw memberError;

      const { error: updateError } = await supabase
        .from('budget_book_invites')
        .update({ used_at: new Date().toISOString() })
        .eq('id', invite.id);

      if (updateError) throw updateError;

      return invite;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-books'] });
      toast.success('Successfully joined budget book!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to accept invite');
    },
  });

  return {
    createBudgetBook: createBudgetBook.mutate,
    inviteMember: inviteMember.mutate,
    acceptInvite: acceptInvite.mutate,
    isCreating: createBudgetBook.isPending,
    isInviting: inviteMember.isPending,
  };
};