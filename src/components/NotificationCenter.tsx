import { useState } from 'react';
import { Bell, Check, X, Mail, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotifications, Notification } from '@/hooks/useNotifications';
import { useBudgetBooks } from '@/hooks/useBudgetBooks';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export const NotificationCenter = () => {
    const [open, setOpen] = useState(false);
    const { notifications, unreadCount, markAsRead, deleteNotification } = useNotifications();
    const { acceptInvite, rejectInvite, isRejecting } = useBudgetBooks();
    const [processingId, setProcessingId] = useState<string | null>(null);

    const handleAccept = async (notification: Notification) => {
        if (processingId) return;
        setProcessingId(notification.id);
        try {
            // Data contains { invite_id, token, ... }
            await acceptInvite(notification.data.token);
            await deleteNotification(notification.id);
            setOpen(false); // Close on success to show dashboard
        } catch (error) {
            console.error('Failed to accept', error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (notification: Notification) => {
        if (processingId) return;
        setProcessingId(notification.id);
        try {
            await rejectInvite(notification.data.invite_id);
            await deleteNotification(notification.id);
        } catch (error) {
            console.error('Failed to reject', error);
            // If reject fails (maybe already deleted?), still remove notification
            await deleteNotification(notification.id);
        } finally {
            setProcessingId(null);
        }
    };

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (isOpen) {
            // Optionally mark all as read or just leave it manual
        }
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-destructive border-2 border-background" />
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 md:w-96 p-0" align="end">
                <div className="flex items-center justify-between p-4 border-b">
                    <h4 className="font-semibold">Notifications</h4>
                    {unreadCount > 0 && (
                        <Badge variant="secondary" className="text-xs">{unreadCount} new</Badge>
                    )}
                </div>
                <ScrollArea className="h-[300px]">
                    {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-8 text-center text-muted-foreground">
                            <Bell className="h-8 w-8 mb-2 opacity-20" />
                            <p className="text-sm">No notifications</p>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className={cn(
                                        "p-4 hover:bg-muted/50 transition-colors",
                                        !notification.is_read && "bg-muted/20"
                                    )}
                                >
                                    <div className="flex gap-3 items-start">
                                        <div className={cn(
                                            "mt-1 h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0",
                                            notification.type === 'invite_received' ? "bg-primary/10" : "bg-muted"
                                        )}>
                                            {notification.type === 'invite_received' ? (
                                                <Mail className="h-4 w-4 text-primary" />
                                            ) : notification.type === 'member_joined' ? (
                                                <UserPlus className="h-4 w-4 text-primary" />
                                            ) : (
                                                <Bell className="h-4 w-4 text-muted-foreground" />
                                            )}
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <p className="text-sm font-medium leading-none">{notification.title}</p>
                                            <p className="text-xs text-muted-foreground">{notification.message}</p>
                                            <p className="text-[10px] text-muted-foreground mt-1">
                                                {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                                            </p>

                                            {notification.type === 'invite_received' && (
                                                <div className="flex gap-2 mt-3">
                                                    <Button
                                                        size="sm"
                                                        className="h-7 text-xs"
                                                        onClick={() => handleAccept(notification)}
                                                        disabled={!!processingId}
                                                    >
                                                        <Check className="h-3 w-3 mr-1" />
                                                        Accept
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-7 text-xs hover:bg-destructive/10 hover:text-destructive"
                                                        onClick={() => handleReject(notification)}
                                                        disabled={!!processingId}
                                                    >
                                                        <X className="h-3 w-3 mr-1" />
                                                        Reject
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
};
