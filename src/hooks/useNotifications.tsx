import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Notification {
    id: string;
    user_id: string;
    type: 'invite_received' | 'system' | 'member_joined';
    title: string;
    message: string;
    data: any;
    is_read: boolean;
    created_at: string;
}

export const useNotifications = () => {
    const queryClient = useQueryClient();

    const { data: notifications = [], isLoading } = useQuery({
        queryKey: ['notifications'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('notifications' as any)
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as unknown as Notification[];
        },
    });

    const markAsRead = useMutation({
        mutationFn: async (notificationId: string) => {
            const { error } = await (supabase
                .from('notifications' as any)
                .update({ is_read: true } as any)
                .eq('id', notificationId));

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    const deleteNotification = useMutation({
        mutationFn: async (notificationId: string) => {
            const { error } = await (supabase
                .from('notifications' as any)
                .delete()
                .eq('id', notificationId));

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return {
        notifications,
        isLoading,
        unreadCount,
        markAsRead: markAsRead.mutate,
        deleteNotification: deleteNotification.mutate,
    };
};
