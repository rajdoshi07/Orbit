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
                "flex items-center gap-3 p-3 md:p-4 rounded-3xl border bg-card/50 hover:bg-accent/5 transition-all group/item shadow-soft relative overflow-hidden",
                isHighlighted ? "ring-2 ring-primary bg-primary/5" : "",
                className
            )}
        >
            {/* Transaction Icon */}
            <div
                className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-soft transition-transform group-hover/item:scale-110",
                    getStyle()
                )}
            >
                {getIcon()}
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm md:text-base truncate leading-tight">
                            {transaction.description || transaction.subcategories?.name || transaction.categories?.name || 'No description'}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "text-sm md:text-base font-bold whitespace-nowrap tabular-nums",
                            isIncome ? 'text-success' : isExpense ? 'text-warning' : 'text-accent'
                        )}>
                            {isIncome ? '+' : isExpense ? '-' : ''}
                            {formatCurrency(transaction.converted_amount || transaction.amount)}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between w-full">
                        <div className="flex flex-wrap gap-1.5">
                            {transaction.categories && (
                                <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-wider h-5 bg-muted/20 border-border/40 px-1.5 opacity-80">
                                    {transaction.categories.name}
                                </Badge>
                            )}
                            {transaction.subcategories && (
                                <Badge variant="secondary" className="text-[9px] font-bold uppercase tracking-wider h-5 bg-secondary/10 text-foreground/60 px-1.5">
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
                                    className="h-8 w-8 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-all"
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
                                    className="h-8 w-8 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-all"
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            )}
                            {onDelete && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => onDelete(transaction.id)}
                                    className="h-8 w-8 p-0 rounded-full hover:bg-destructive/10 text-destructive transition-all"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* User & Date Meta */}
                    <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[8px] opacity-30">
                        {transaction.profiles && (
                            <div className="flex items-center gap-1 min-w-0 pr-1.5 border-r border-border/40">
                                <Avatar className="h-3.5 w-3.5 border border-border/40 shadow-soft">
                                    <AvatarFallback className="text-[6px]">
                                        {transaction.profiles.full_name[0]}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="truncate max-w-[80px]">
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
