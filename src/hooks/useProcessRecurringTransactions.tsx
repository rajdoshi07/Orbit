import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useProcessRecurringTransactions = (transactionId?: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const { data, error } = await supabase.functions.invoke(
                'process-recurring-transactions',
                {
                    body: transactionId ? { transaction_id: transactionId } : {},
                }
            );

            if (error) throw error;
            return data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
            queryClient.invalidateQueries({ queryKey: ['transactions'] });

            toast.success(
                `Successfully processed ${data.processed} recurring transaction${data.processed !== 1 ? 's' : ''}`
            );
        },
        onError: (error: any) => {
            toast.error(error.message || 'Failed to process recurring transactions');
        },
    });
};
