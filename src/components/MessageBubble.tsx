import React, { useState } from "react";
import { ChatMessage } from "@/hooks/useChat";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { FileIcon, Paperclip, Hash, Reply, ArrowDownRight, ArrowUpRight, PiggyBank } from "lucide-react";
import { Button } from "./ui/button";
import { formatCurrency } from "@/lib/utils";
import { Transaction } from "@/hooks/useTransactions";
import { AttachmentPreview } from "./AttachmentPreview";
import { attachmentService } from "@/lib/attachmentService";

interface MessageBubbleProps {
    message: ChatMessage;
    isMe: boolean;
    onReply?: (message: ChatMessage) => void;
    onTransactionClick?: (transactionId: string) => void;
    transactionData?: Transaction[];
}

export const MessageBubble = ({ message, isMe, onReply, onTransactionClick, transactionData }: MessageBubbleProps) => {
    const [previewPath, setPreviewPath] = useState<string | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const handlePreview = (path: string) => {
        setPreviewPath(path);
        // For chat attachments, the path might be different than transaction attachments
        // The service uses 'transaction_attachments' by default, so we might need to handle it
        const url = attachmentService.getPublicUrlForBucket('chat_attachments', path);
        setPreviewUrl(url);
    };

    const content = message.content || "";
    // ... rest of the component logic ...

    // Use transactionData from props if available, otherwise from message
    const relevantTransactions = transactionData || message.transactions || [];

    // Format content to highlight mentions and transaction tags
    const renderContent = () => {
        // Split by whitespace but keep punctuation attached to words
        const parts = content.split(/(\s+)/);
        return parts.map((part, i) => {
            // Check for mention that might be followed by punctuation
            const mentionMatch = part.match(/^@(\w+)/);
            if (mentionMatch) {
                return (
                    <span key={i}>
                        <span className="text-primary font-semibold hover:underline cursor-default">
                            {mentionMatch[0]}
                        </span>
                        {part.substring(mentionMatch[0].length)}
                    </span>
                );
            }
            if (part.startsWith("#")) {
                return (
                    <span
                        key={i}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium text-[11px] mx-0.5"
                    >
                        <Hash className="h-3 w-3" />
                        {part.substring(1)}
                    </span>
                );
            }
            return part;
        });
    };

    return (
        <div className={cn(
            "flex gap-3 mb-8 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-full",
            isMe ? "flex-row-reverse" : "flex-row"
        )}>
            <Avatar className="h-10 w-10 flex-shrink-0 shadow-soft border-2 border-background">
                <AvatarImage src={message.profiles?.avatar_url || ''} />
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                    {message.profiles?.full_name[0]}
                </AvatarFallback>
            </Avatar>

            <div className={cn(
                "flex flex-col min-w-0 max-w-[70%]",
                isMe ? "items-end" : "items-start"
            )}>
                {/* Name & Time */}
                <div className={cn(
                    "flex items-center gap-2 mb-1.5 px-2",
                    isMe ? "flex-row-reverse text-right" : "flex-row text-left"
                )}>
                    <span className="text-[11px] font-bold tracking-tight text-foreground/70 uppercase">
                        {isMe ? 'You' : message.profiles?.full_name}
                    </span>
                    <div className="h-1 w-1 rounded-full bg-muted-foreground/20" />
                    <span className="text-[10px] text-muted-foreground font-medium opacity-60">
                        {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                    </span>
                </div>

                {/* Bubble */}
                <div className="relative group">
                    <div className={cn(
                        "p-4 rounded-[1.25rem] shadow-soft transition-all duration-300 border bg-card/50 backdrop-blur-sm",
                        isMe
                            ? "border-primary/30 rounded-tr-none"
                            : "border-border/60 rounded-tl-none"
                    )}>
                        {/* Parent Reply Preview */}
                        {message.parent_message && (
                            <div className={cn(
                                "mb-3 p-3 rounded-xl border-l-[3px] text-[11px] leading-relaxed bg-muted/40 border-muted-foreground/20 text-muted-foreground",
                            )}>
                                <p className="font-bold uppercase tracking-widest truncate mb-1 text-[9px] opacity-70">Replying to {message.parent_message.profiles?.full_name}</p>
                                <p className="line-clamp-2 italic">{message.parent_message.content}</p>
                            </div>
                        )}

                        <div className="leading-relaxed break-words whitespace-pre-wrap font-medium text-[14px] text-foreground/90">
                            {renderContent()}
                        </div>

                        {/* Detailed Transaction Cards */}
                        {relevantTransactions.length > 0 && (
                            <div className="mt-4 space-y-2">
                                {relevantTransactions.map((t) => (
                                    <div
                                        key={t.id}
                                        onClick={() => onTransactionClick?.(t.id)}
                                        className="p-3 rounded-xl border bg-background/40 hover:bg-background/60 transition-colors cursor-pointer group/card shadow-soft border-border/40"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-soft",
                                                t.type === 'income' ? 'bg-success/20 text-success' :
                                                    t.type === 'expense' ? 'bg-warning/20 text-warning' : 'bg-accent/20 text-accent'
                                            )}>
                                                {t.type === 'income' ? <ArrowUpRight className="h-5 w-5" /> :
                                                    t.type === 'expense' ? <ArrowDownRight className="h-5 w-5" /> : <PiggyBank className="h-5 w-5" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold text-[11px] truncate uppercase tracking-tight text-foreground/80">
                                                    {t.description || t.subcategories?.name || 'Transaction'}
                                                </p>
                                                <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider opacity-60">
                                                    <span>{t.categories?.name}</span>
                                                    <span>•</span>
                                                    <span className={cn(
                                                        "font-bold",
                                                        t.type === 'income' ? 'text-success' :
                                                            t.type === 'expense' ? 'text-warning' : 'text-accent'
                                                    )}>
                                                        {t.type === 'income' ? '+' : '-'}{formatCurrency(t.converted_amount || t.amount)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Attachments */}
                        {message.chat_attachments && message.chat_attachments.length > 0 && (
                            <div className={cn(
                                "mt-4 gap-2",
                                message.chat_attachments.length === 1 ? "flex flex-col" : "grid grid-cols-2 lg:grid-cols-3"
                            )}>
                                {message.chat_attachments.map((att) => {
                                    const isImage = att.file_type?.startsWith('image/');

                                    return (
                                        <div key={att.id} className={cn(
                                            "rounded-xl overflow-hidden border border-border/40 shadow-soft bg-muted/20 group/att transition-all hover:shadow-medium",
                                            message.chat_attachments!.length === 1 && !isImage ? "w-full" : ""
                                        )}>
                                            {isImage ? (
                                                <div className="relative aspect-square sm:aspect-video min-h-[140px] bg-muted/10">
                                                    <img
                                                        src={attachmentService.getPublicUrlForBucket('chat_attachments', att.file_path)}
                                                        alt={att.file_name}
                                                        className="absolute inset-0 w-full h-full object-cover cursor-pointer hover:opacity-95 transition-opacity"
                                                        loading="lazy"
                                                        onClick={() => handlePreview(att.file_path)}
                                                    />
                                                </div>
                                            ) : (
                                                <div
                                                    onClick={() => handlePreview(att.file_path)}
                                                    className="flex items-center gap-3 p-3 hover:bg-background/80 transition-colors h-full cursor-pointer"
                                                >
                                                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shadow-soft flex-shrink-0">
                                                        <FileIcon className="h-5 w-5" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[12px] font-bold uppercase tracking-tight break-all text-foreground/80">{att.file_name}</p>
                                                        <p className="text-[9px] font-bold uppercase tracking-widest opacity-40">{att.file_type?.split('/')[1] || 'File'}</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Reply Button (visible on hover) */}
                    <button
                        onClick={() => onReply?.(message)}
                        className={cn(
                            "absolute top-4 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 h-8 w-8 flex items-center justify-center rounded-xl bg-background border border-border shadow-medium text-muted-foreground hover:text-primary",
                            isMe ? "-left-10" : "-right-10"
                        )}
                    >
                        <Reply className="h-4 w-4" />
                    </button>
                </div>

                {isMe && (
                    <div className="flex items-center gap-1.5 mt-2 px-2">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest opacity-60">
                            {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                        </span>
                        <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                        <span className="text-[10px] text-primary/60 font-bold uppercase tracking-widest">Seen</span>
                    </div>
                )}
            </div>

            <AttachmentPreview
                path={previewPath}
                url={previewUrl}
                onOpenChange={(open) => !open && (setPreviewPath(null), setPreviewUrl(null))}
            />
        </div>
    );
};
