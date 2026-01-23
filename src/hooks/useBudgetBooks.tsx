import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useBudgetBooks = () => {
  const queryClient = useQueryClient();

  const createBudgetBook = useMutation({
    mutationFn: async ({ name, book_type }: { name: string; book_type: 'standard' | 'event' }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('budget_books')
        .insert([{ name, book_type, created_by: user.id }])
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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create invite directly on client to debug RLS/Edge Function issues
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

      const { data, error } = await supabase
        .from('budget_book_invites')
        .insert({
          budget_book_id: budgetBookId,
          email: email,
          invited_by: user.id,
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Attempt to send email via Edge Function (best effort), or just return data
      // For now, we return data so the UI updates. 
      // Ideally we would trigger a separate 'send-email' function here if we wanted to decouple.

      return data;
    },
    onSuccess: (data) => {
      // Construct invite link for display
      const origin = window.location.origin;
      const inviteLink = `${origin}/accept-invite?token=${data.token}`;

      // 1. App Link (Custom Scheme) - Opens app directly if installed
      const appLink = `orbit://accept-invite?token=${data.token}`;

      // 2. Fallback Link (Web/Download) - For users without the app
      // 2. Fallback Link (Web/Download) - For users without the app
      const fallbackLink = "https://github.com/rajdoshi07/Orbit/releases";

      console.log("------------------------------------------------");
      console.log("🔗 INVITE LINKS GENERATED");
      console.log("📱 App Link (Share this if they have the app):", appLink);
      console.log("🌐 Download Link (If they need the app):", fallbackLink);
      console.log("------------------------------------------------");

      toast.success('Invite created! Check console for App Link & Download Link.');
      // In a real fix, we might want to show this link in the UI
    },
    onError: (error: any) => {
      console.error('Invite member error:', error);
      toast.error(error.message || 'Failed to create invite');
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

  const rejectInvite = useMutation({
    mutationFn: async (inviteId: string) => {
      // We can delete the invite directly if RLS allows, or call a function
      // Assuming RLS allows users to delete invites they are the "invitee" of?
      // Wait, RLS for budget_book_invites:
      // "Admins can delete invites for their budget books"
      // invitee is just an email.
      // So effectively, rejecting an invite is just ignoring it or asking admin to delete.
      // BUT, we have a notification linked to it.
      // Ideally, we should delete the invite row if we want to "reject" it permanently (so link becomes invalid).
      // However, current RLS doesn't allow "invitee" (by email) to delete.
      // We might need a secure function for this. 
      // OR, simpler: Rejecting just deletes the Notification so user doesn't see it anymore.
      // Let's assume for now rejection just clears the notification from UI (via Notification Center logic) 
      // AND optionally calls an Edge Function or RPC if we want to invalidate the token.

      // For this implementation, "Reject" will primarily mean "Delete Notification" in the UI layer,
      // but if we want to invalidate the invite strictly:

      // Let's implement a secure function for rejection later if needed.
      // For now, let's just allow removing the notification. 
      // Wait, user asked: "reject will remove entry from budget invites".
      // This requires backend permission.
      // I should add a handle_reject_invite function or update RLS.
      // Updating RLS to allow deleting invite where email = auth.email() is cleaner.

      // Let's try to delete. If it fails due to RLS, we handle it.
      // Actually, since I haven't updated RLS for "invitee deletes invite", I'll likely need a function.
      // BUT, I can just use an RPC or rely on admin. 
      // Strategy: Since I can't easily modify migration applied 5 mins ago without reset, 
      // I will implement reject as "Call RPC" or "Delete via Security Definer Function".
      // I'll add `reject_invite` function to the migration file I just created!

      // Wait, I can't edit the file I just wrote and "run" it again easily if user is handling migrations.
      // I will assume for now I can write a NEW migration for the function.

      const { error } = await supabase.rpc('reject_invite', { invite_id: inviteId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Invite rejected');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to reject invite');
    },
  });

  return {
    createBudgetBook: createBudgetBook.mutate,
    inviteMember: inviteMember.mutate,
    acceptInvite: acceptInvite.mutate,
    rejectInvite: rejectInvite.mutate,
    isCreating: createBudgetBook.isPending,
    isInviting: inviteMember.isPending,
    isRejecting: rejectInvite.isPending,
  };
};