import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";
import {
    ArrowDownRight,
    ArrowUpRight,
    PiggyBank,
    Trash2,
    Paperclip,
    Pencil
} from "lucide-react";
import { Transaction } from "@/hooks/useTransactions";

interface TransactionItemProps {
    transaction: Transaction;
    onEdit?: (transaction: Transaction) => void;
    onDelete?: (id: string) => void;
    onPreview?: (path: string) => void;
    highlightId?: string | null;
    className?: string;
}

export const TransactionItem = ({
    transaction,
    onEdit,
    onDelete,
    onPreview,
    highlightId,
    className
}: TransactionItemProps) => {
    const isExpense = transaction.type === 'expense';
    const isIncome = transaction.type === 'income';
    const isInvestment = transaction.type === 'investment';
    const isHighlighted = highlightId === transaction.id;

    const getStyle = () => {
        if (isIncome) return 'bg-success/10 text-success';
        if (isExpense) return 'bg-warning/10 text-warning';
        return 'bg-accent/10 text-accent';
    };

    const getIcon = () => {
        if (isIncome) return <ArrowUpRight className="h-6 w-6" />;
        if (isExpense) return <ArrowDownRight className="h-6 w-6" />;
        return <PiggyBank className="h-6 w-6" />;
    };

    return (
        <div
            id={`transaction-${transaction.id}`}
            className={cn(
                "flex items-center gap-4 p-4 md:p-5 rounded-3xl border bg-card/50 hover:bg-accent/5 transition-all group/item shadow-soft relative overflow-hidden",
                isHighlighted ? "ring-2 ring-primary bg-primary/5" : "",
                className
            )}
        >
            {/* Transaction Icon */}
            <div
                className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-soft transition-transform group-hover/item:scale-110",
                    getStyle()
                )}
            >
                {getIcon()}
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-base md:text-xl truncate leading-tight">
                            {transaction.description || transaction.subcategories?.name || transaction.categories?.name || 'No description'}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "text-base md:text-xl font-black whitespace-nowrap tabular-nums",
                            isIncome ? 'text-success' : isExpense ? 'text-warning' : 'text-accent'
                        )}>
                            {isIncome ? '+' : isExpense ? '-' : ''}
                            {formatCurrency(transaction.converted_amount || transaction.amount)}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-2.5 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between w-full">
                        <div className="flex flex-wrap gap-2">
                            {transaction.categories && (
                                <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest h-6 bg-muted/20 border-border/40">
                                    {transaction.categories.name}
                                </Badge>
                            )}
                            {transaction.subcategories && (
                                <Badge variant="secondary" className="text-[10px] font-black uppercase tracking-widest h-6 bg-secondary/10 text-foreground/70">
                                    {transaction.subcategories.name}
                                </Badge>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center md:gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                            {transaction.attachment_url && onPreview && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-9 w-9 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-all"
                                    onClick={() => onPreview(transaction.attachment_url!)}
                                >
                                    <Paperclip className="h-4 w-4" />
                                </Button>
                            )}
                            {onEdit && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => onEdit(transaction)}
                                    className="h-9 w-9 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-all"
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            )}
                            {onDelete && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => onDelete(transaction.id)}
                                    className="h-9 w-9 p-0 rounded-full hover:bg-destructive/10 text-destructive transition-all"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* User & Date Meta */}
                    <div className="flex items-center gap-3 font-black uppercase tracking-widest text-[9px] opacity-40">
                        {transaction.profiles && (
                            <div className="flex items-center gap-1.5 min-w-0 pr-2 border-r border-border/40">
                                <Avatar className="h-4 w-4 border border-border/40 shadow-soft">
                                    <AvatarFallback className="text-[7px]">
                                        {transaction.profiles.full_name[0]}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="truncate max-w-[100px]">
                                    {transaction.profiles.full_name}
                                </span>
                            </div>
                        )}
                        <span className="whitespace-nowrap">
                            {new Date(transaction.transaction_date).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: 'numeric',
                                hour12: true
                            })}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
