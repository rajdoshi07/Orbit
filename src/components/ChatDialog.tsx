import React, { useState, useRef, useEffect } from "react";
import { App } from '@capacitor/app';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatMessage, useChat } from "@/hooks/useChat";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { useAuth } from "@/hooks/useAuth";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { Loader2, MessageSquare, X, ArrowDown } from "lucide-react";
import { Button } from "./ui/button";

interface ChatDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onTransactionClick?: (transactionId: string) => void;
}

export const ChatDialog = ({ open, onOpenChange, onTransactionClick }: ChatDialogProps) => {
    const { currentBudgetBook } = useBudgetBook();
    const { user } = useAuth();
    const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
    const [showScrollToBottom, setShowScrollToBottom] = useState(false);

    const {
        messages,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        sendMessage,
        isSending,
    } = useChat(currentBudgetBook?.id);

    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
        messagesEndRef.current?.scrollIntoView({ behavior });
    };

    useEffect(() => {
        if (open && messages.length > 0) {
            // fast timeout to ensure rendering is complete
            setTimeout(() => scrollToBottom("auto"), 100);
        }
    }, [open]);

    // Handle Android Back Button
    useEffect(() => {
        if (!open) return;

        const handleBackButton = async () => {
            onOpenChange(false);
        };

        const listener = App.addListener('backButton', handleBackButton);
        return () => {
            listener.then(l => l.remove());
        };
    }, [open, onOpenChange]);

    useEffect(() => {
        if (messages.length > 0 && !showScrollToBottom) {
            scrollToBottom();
        }
    }, [messages.length]);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const target = e.currentTarget;
        const isAtTop = target.scrollTop === 0;
        const isAtBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 100;

        if (isAtTop && hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }

        setShowScrollToBottom(!isAtBottom);
    };

    const handleSendMessage = async (content: string, options?: { transactionIds?: string[]; mentions?: string[]; files?: any[] }) => {
        try {
            await sendMessage({
                content,
                parentId: replyTo?.id,
                transactionIds: options?.transactionIds,
                mentions: options?.mentions,
                files: options?.files,
            });
            setReplyTo(null);
        } catch (error) {
            console.error(error);
        }
    };

    const handleTransactionLink = (transactionId: string) => {
        onOpenChange(false); // Close chat to show transaction
        onTransactionClick?.(transactionId);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[calc(100vw-24px)] max-w-2xl h-[90vh] md:h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border shadow-2xl bg-background text-foreground transition-colors duration-300">
                <DialogHeader className="p-5 border-b sticky top-0 z-20 bg-background/95 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-soft">
                                <MessageSquare className="h-6 w-6" />
                            </div>
                            <div className="space-y-0.5">
                                <DialogTitle className="text-xl font-bold tracking-tight">
                                    Mission Control
                                </DialogTitle>
                                <div className="flex items-center gap-2">
                                    <div className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-70">
                                        {currentBudgetBook?.name}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full h-8 w-8 hover:bg-muted/50"
                            onClick={() => onOpenChange(false)}
                        >
                            <X className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    </div>
                </DialogHeader>

                <div className="flex-1 relative overflow-hidden">
                    <div className="absolute inset-0 bg-dot-pattern opacity-[0.05] dark:opacity-[0.02] pointer-events-none" />
                    <ScrollArea
                        className="h-full px-3 sm:px-6"
                        onScrollCapture={handleScroll}
                    >
                        <div className="py-8 flex flex-col min-h-full">
                            {isFetchingNextPage && (
                                <div className="flex justify-center p-6">
                                    <Loader2 className="h-6 w-6 animate-spin text-primary/40" />
                                </div>
                            )}

                            {isLoading ? (
                                <div className="flex-1 flex flex-col items-center justify-center gap-4 text-muted-foreground/30 py-24">
                                    <MessageSquare className="h-16 w-16 opacity-10 animate-pulse" />
                                    <p className="text-sm font-bold tracking-widest uppercase italic">Scanning frequency...</p>
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center gap-6 text-center py-24">
                                    <div className="h-28 w-28 rounded-[2rem] bg-gradient-to-br from-primary/10 to-transparent flex items-center justify-center text-primary/30 rotate-12 animate-float">
                                        <MessageSquare className="h-12 w-12 -rotate-12" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-xl font-bold tracking-tight text-foreground/80">The silence of space...</p>
                                        <p className="text-sm text-muted-foreground/60 max-w-[240px] leading-relaxed mx-auto">
                                            Start the conversation with your family members!
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col mt-auto">
                                    {messages.map((msg) => (
                                        <MessageBubble
                                            key={msg.id}
                                            message={msg}
                                            isMe={msg.user_id === user?.id}
                                            onReply={setReplyTo}
                                            onTransactionClick={handleTransactionLink}
                                            transactionData={msg.transactions}
                                        />
                                    ))}
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </ScrollArea>

                    {showScrollToBottom && (
                        <Button
                            size="icon"
                            variant="secondary"
                            className="absolute bottom-4 right-4 h-10 w-10 rounded-full shadow-lg border animate-in fade-in zoom-in"
                            onClick={() => scrollToBottom()}
                        >
                            <ArrowDown className="h-5 w-5" />
                        </Button>
                    )}
                </div>

                {/* Reply Preview Area */}
                {replyTo && (
                    <div className="px-6 py-3 bg-primary/10 border-t border-border/50 flex items-center justify-between animate-in slide-in-from-bottom-4 duration-300">
                        <div className="flex-1 min-w-0 border-l-2 border-primary pl-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">Replying to {replyTo.profiles?.full_name}</p>
                            <p className="text-sm text-foreground/70 truncate font-medium">{replyTo.content}</p>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 ml-4 rounded-full hover:bg-primary/20 transition-colors"
                            onClick={() => setReplyTo(null)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}

                {/* Input Area */}
                <ChatInput
                    onSendMessage={handleSendMessage}
                    isSending={isSending}
                />
            </DialogContent>
        </Dialog >
    );
};
