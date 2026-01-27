import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Paperclip, Send, Camera, FileIcon, Loader2, Hash, AtSign, ArrowDownRight, ArrowUpRight, PiggyBank, X } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { attachmentService } from "@/lib/attachmentService";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { useAuth } from "@/hooks/useAuth";
import { useTransactions } from "@/hooks/useTransactions";
import { Transaction } from "@/hooks/useTransactions";
import { useBudgetBookMembers } from "@/hooks/useBudgetBookMembers";
import { cn, formatCurrency } from "@/lib/utils";
import { ScrollArea } from "./ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

interface ChatInputProps {
    onSendMessage: (content: string, options?: { transactionIds?: string[]; mentions?: string[]; files?: any[] }) => Promise<void>;
    isSending: boolean;
    onClose?: () => void;
}

export const ChatInput = ({ onSendMessage, isSending }: ChatInputProps) => {
    const [content, setContent] = useState("");
    const [files, setFiles] = useState<{ blob: Blob; fileName: string; fileType: string; previewUrl?: string }[]>([]);
    const [showMentions, setShowMentions] = useState(false);
    const [showTransactions, setShowTransactions] = useState(false);
    const [mentionFilter, setMentionFilter] = useState("");
    const [transactionFilter, setTransactionFilter] = useState("");
    const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);
    const [selectedTransactions, setSelectedTransactions] = useState<Transaction[]>([]);
    const [cursorPos, setCursorPos] = useState(0);

    const { currentBudgetBook } = useBudgetBook();
    const { user } = useAuth();
    const { data: members = [] } = useBudgetBookMembers(currentBudgetBook?.id);
    const { data: transactions = [] } = useTransactions(new Date().getMonth(), new Date().getFullYear());

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSendMessage = async () => {
        if (!content.trim() && files.length === 0) return;

        // Extract mentions from content (simple regex)
        const mentionRegex = /@(\w+)/g;
        const mentionsFound = content.match(mentionRegex);
        const mentionIds: string[] = [];

        if (mentionsFound) {
            mentionsFound.forEach(m => {
                const name = m.substring(1);
                const member = members.find(u => u.profiles?.full_name?.replace(/\s/g, '').toLowerCase().includes(name.toLowerCase()));
                if (member) mentionIds.push(member.user_id);
            });
        }

        await onSendMessage(content, {
            mentions: mentionIds,
            files,
            transactionIds: selectedTransactionIds.length > 0 ? selectedTransactionIds : undefined
        });

        setContent("");
        setFiles([]);
        setSelectedTransactionIds([]);
        setSelectedTransactions([]);
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
            setFiles([...files, { blob: file, fileName: file.name, fileType: file.type, previewUrl }]);
        }
    };

    const handleTakePhoto = async () => {
        const result = await attachmentService.takePhoto();
        if (result) {
            const previewUrl = URL.createObjectURL(result.blob);
            setFiles([...files, { ...result, fileType: "image/jpeg", previewUrl }]);
        }
    };

    const removeFile = (index: number) => {
        const file = files[index];
        if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
        setFiles(files.filter((_, i) => i !== index));
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        const position = e.target.selectionStart;
        setContent(value);
        setCursorPos(position);

        // Find the word being typed
        const textBeforeCursor = value.substring(0, position);
        const lastWordMatch = textBeforeCursor.match(/[@#](\w*)$/);

        if (lastWordMatch) {
            const trigger = lastWordMatch[0][0];
            const filter = lastWordMatch[1];

            if (trigger === "@") {
                setShowMentions(true);
                setShowTransactions(false);
                setMentionFilter(filter);
            } else if (trigger === "#") {
                setShowTransactions(true);
                setShowMentions(false);
                setTransactionFilter(filter);
            }
        } else {
            setShowMentions(false);
            setShowTransactions(false);
        }
    };

    const insertMention = (name: string, id: string) => {
        const before = content.substring(0, cursorPos - mentionFilter.length - 1);
        const after = content.substring(cursorPos);
        setContent(`${before}@${name} ${after}`);
        setShowMentions(false);
        setMentionFilter("");
        setTimeout(() => textareaRef.current?.focus(), 0);
    };

    const insertTransaction = (transaction: Transaction) => {
        const before = content.substring(0, cursorPos - transactionFilter.length - 1);
        const after = content.substring(cursorPos);

        // We add to the IDs list for sending, and the transactions list for previewing
        if (!selectedTransactionIds.includes(transaction.id)) {
            setSelectedTransactionIds(prev => [...prev, transaction.id]);
            setSelectedTransactions(prev => [...prev, transaction]);
        }

        // Clear the tag from the input as requested
        setContent(`${before}${after}`);
        setShowTransactions(false);
        setTransactionFilter("");
        setTimeout(() => {
            textareaRef.current?.focus();
            // Set cursor to the position after the text we just removed
            const newPos = before.length;
            textareaRef.current?.setSelectionRange(newPos, newPos);
        }, 0);
    };

    const removeTransaction = (id: string) => {
        setSelectedTransactionIds(prev => prev.filter(tid => tid !== id));
        setSelectedTransactions(prev => prev.filter(t => t.id !== id));
    };

    const getTransactionStyle = (type: string) => {
        switch (type) {
            case 'income': return { bg: 'bg-success/10', color: 'text-success' };
            case 'expense': return { bg: 'bg-warning/10', color: 'text-warning' };
            case 'investment': return { bg: 'bg-accent/10', color: 'text-accent' };
            default: return { bg: 'bg-muted', color: 'text-foreground' };
        }
    };

    return (
        <div className="flex flex-col gap-3 p-4 bg-background/95 backdrop-blur-md border-t border-border/50 z-30">
            {/* Transaction Previews */}
            {selectedTransactions.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-1 px-1">
                    {selectedTransactions.map((t) => {
                        const style = getTransactionStyle(t.type);
                        return (
                            <div key={t.id} className={cn(
                                "relative group p-2 rounded-xl border flex items-center gap-3 pr-8 min-w-[160px] animate-in zoom-in-95 transition-all bg-muted/40 border-border/40 hover:bg-muted/60",
                                style.color
                            )}>
                                <div className={cn(
                                    "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 shadow-soft",
                                    style.bg,
                                    style.color
                                )}>
                                    {t.type === 'income' ? <ArrowUpRight className="h-4 w-4" /> :
                                        t.type === 'expense' ? <ArrowDownRight className="h-4 w-4" /> : <PiggyBank className="h-4 w-4" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-black text-[10px] uppercase tracking-tight truncate opacity-80 text-foreground">{t.description || 'Transaction'}</p>
                                    <p className={cn("text-[10px] font-black", style.color)}>{formatCurrency(t.amount)}</p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute top-1 right-1 h-5 w-5 rounded-full bg-background/50 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive hover:text-white"
                                    onClick={() => removeTransaction(t.id)}
                                >
                                    <X className="h-3 w-3" />
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* File Previews */}
            {files.length > 0 && (
                <div className="flex flex-wrap gap-3 mb-1 px-2">
                    {files.map((file, i) => (
                        <div key={i} className="relative group p-1.5 border border-border/50 rounded-2xl bg-muted/30 transition-transform hover:scale-105">
                            {file.previewUrl ? (
                                <img src={file.previewUrl} alt="preview" className="h-14 w-14 object-cover rounded-xl shadow-medium" />
                            ) : (
                                <div className="h-14 w-14 flex items-center justify-center bg-primary/10 text-primary rounded-xl">
                                    <FileIcon className="h-7 w-7" />
                                </div>
                            )}
                            <Button
                                variant="destructive"
                                size="icon"
                                className="absolute -top-2 -right-2 h-6 w-6 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity border-2 border-background"
                                onClick={() => removeFile(i)}
                            >
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            {/* Mention/Transaction Popovers */}
            <div className="relative">
                {showMentions && (
                    <div className="absolute bottom-full mb-4 left-0 w-72 bg-card/95 backdrop-blur-xl border border-border/50 rounded-[2rem] shadow-glow z-50 overflow-hidden animate-in fade-in zoom-in-95 max-h-[350px] flex flex-col">
                        <div className="p-4 border-b border-border/50 bg-muted/20 text-[10px] uppercase tracking-[0.2em] font-black flex items-center gap-3 flex-shrink-0 text-primary">
                            <div className="h-6 w-6 rounded-lg bg-primary/10 flex items-center justify-center">
                                <AtSign className="h-3 w-3" />
                            </div>
                            Mention Member
                        </div>
                        <ScrollArea className="flex-1">
                            {members
                                .filter(m => m.user_id !== user?.id)
                                .filter(m => m.profiles?.full_name?.toLowerCase().includes(mentionFilter.toLowerCase()))
                                .length === 0 ? (
                                <div className="p-8 text-center text-xs text-muted-foreground italic font-medium opacity-60">No members found</div>
                            ) : (
                                <div className="p-2 space-y-1">
                                    {members
                                        .filter(m => m.user_id !== user?.id)
                                        .filter(m => (m.profiles?.full_name || '').toLowerCase().includes(mentionFilter.toLowerCase()))
                                        .map((member) => (
                                            <button
                                                key={member.user_id}
                                                className="w-full flex items-center gap-4 p-3 rounded-2xl hover:bg-primary/10 transition-all text-left group/m"
                                                onClick={() => insertMention(member.profiles?.full_name.split(' ')[0] || '', member.user_id)}
                                            >
                                                <Avatar className="h-10 w-10 border-2 border-background group-hover:border-primary/20 transition-all">
                                                    <AvatarImage src={member.profiles?.avatar_url || ''} />
                                                    <AvatarFallback className="bg-primary/5 text-primary text-xs font-black">
                                                        {member.profiles?.full_name?.[0] || '?'}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="font-black text-sm tracking-tight text-foreground group-hover:text-primary transition-colors">
                                                    {member.profiles?.full_name}
                                                </span>
                                            </button>
                                        ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                )}

                {showTransactions && (
                    <div className="absolute bottom-full mb-4 left-0 w-80 bg-card/95 backdrop-blur-xl border border-border/50 rounded-[2rem] shadow-glow z-50 overflow-hidden animate-in fade-in zoom-in-95 max-h-[350px] flex flex-col">
                        <div className="p-4 border-b border-border/50 bg-muted/20 text-[10px] uppercase tracking-[0.2em] font-black flex items-center gap-3 flex-shrink-0 text-warning">
                            <div className="h-6 w-6 rounded-lg bg-warning/10 flex items-center justify-center">
                                <Hash className="h-3 w-3" />
                            </div>
                            Tag Transaction
                        </div>
                        <ScrollArea className="flex-1">
                            {transactions
                                .filter(t => (t.description || t.categories?.name || '').toLowerCase().includes(transactionFilter.toLowerCase()))
                                .length === 0 ? (
                                <div className="p-8 text-center text-xs text-muted-foreground italic font-medium opacity-60">No matches found</div>
                            ) : (
                                <div className="p-2 space-y-1">
                                    {transactions
                                        .filter(t => (t.description || t.categories?.name || '').toLowerCase().includes(transactionFilter.toLowerCase()))
                                        .map((t) => {
                                            const style = getTransactionStyle(t.type);
                                            return (
                                                <button
                                                    key={t.id}
                                                    className="w-full p-3 rounded-2xl hover:bg-muted/40 transition-all text-left flex items-center gap-4 group/t"
                                                    onClick={() => insertTransaction(t)}
                                                >
                                                    <div className={cn(
                                                        "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-soft transition-transform group-hover:scale-110",
                                                        style.bg,
                                                        style.color
                                                    )}>
                                                        {t.type === 'income' ? <ArrowUpRight className="h-5 w-5" /> :
                                                            t.type === 'expense' ? <ArrowDownRight className="h-5 w-5" /> : <PiggyBank className="h-5 w-5" />}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-black text-sm tracking-tight text-foreground truncate">{t.description || t.categories?.name || 'Transaction'}</div>
                                                        <div className="text-[10px] font-black uppercase tracking-widest opacity-40 flex justify-between mt-0.5">
                                                            <span>{new Date(t.transaction_date).toLocaleDateString()}</span>
                                                            <span className={style.color}>
                                                                {t.type === 'income' ? '+' : '-'}{t.amount}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                )}
            </div>

            <div className="flex items-end gap-3 px-1">
                <div className="flex bg-muted/30 rounded-[2rem] p-1.5 border shadow-soft">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all">
                                <Paperclip className="h-5 w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" side="top" className="rounded-[1.5rem] border p-2 min-w-[160px] bg-card shadow-2xl">
                            <DropdownMenuItem className="gap-3 p-3 rounded-xl cursor-pointer hover:bg-primary/10" onClick={() => fileInputRef.current?.click()}>
                                <FileIcon className="h-4 w-4 text-primary" />
                                <span className="text-xs font-black uppercase tracking-widest opacity-80">Files</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-3 p-3 rounded-xl cursor-pointer hover:bg-primary/10" onClick={handleTakePhoto}>
                                <Camera className="h-4 w-4 text-primary" />
                                <span className="text-xs font-black uppercase tracking-widest opacity-80">Camera</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />

                <div className="flex-1 min-w-0 relative group/input">
                    <div className="absolute inset-0 bg-primary/5 rounded-[2rem] blur-xl opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                    <Textarea
                        ref={textareaRef}
                        value={content}
                        onChange={handleInputChange}
                        placeholder="Say something to the family..."
                        className="relative min-h-[52px] max-h-[160px] py-4 px-6 pr-14 resize-none rounded-[2rem] bg-muted/20 focus-visible:ring-0 border-transparent font-medium text-[15px] placeholder:text-muted-foreground/40 placeholder:font-black placeholder:uppercase placeholder:tracking-widest placeholder:text-[10px] transition-all focus:bg-muted/30 focus:border-primary/20"
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                    />
                    <Button
                        size="icon"
                        variant="ghost"
                        className={cn(
                            "absolute right-2.5 bottom-2.5 h-10 w-10 rounded-full transition-all duration-300",
                            content.trim() || files.length > 0 ? "bg-primary text-white scale-100 shadow-lg rotate-0" : "text-muted-foreground/40 scale-75 opacity-0 rotate-45"
                        )}
                        onClick={handleSendMessage}
                        disabled={isSending || (!content.trim() && files.length === 0)}
                    >
                        {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                    </Button>
                </div>
            </div>
        </div>
    );
};
