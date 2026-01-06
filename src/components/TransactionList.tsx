import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight, PiggyBank } from "lucide-react";
import { useTransactions } from "@/hooks/useTransactions";
import { formatCurrency } from "@/lib/utils";

interface TransactionListProps {
  month: number;
  year: number;
  limit?: number;
}

export const TransactionList = ({ month, year, limit }: TransactionListProps) => {
  const { data: transactions = [], isLoading } = useTransactions(month, year);

  const displayTransactions = limit ? transactions.slice(0, limit) : transactions;

  if (isLoading) {
    return <div className="text-center py-4 text-muted-foreground">Loading...</div>;
  }

  if (displayTransactions.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No transactions found for this period.
      </div>
    );
  }

  const getTransactionStyle = (type: string) => {
    switch (type) {
      case 'income':
        return { bg: 'bg-success/10', color: 'text-success', prefix: '+' };
      case 'expense':
        return { bg: 'bg-warning/10', color: 'text-warning', prefix: '-' };
      case 'investment':
        return { bg: 'bg-accent/10', color: 'text-accent', prefix: '' };
      default:
        return { bg: 'bg-muted', color: 'text-foreground', prefix: '' };
    }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'income':
        return <ArrowUpRight className="h-4 w-4 md:h-5 md:w-5 text-success" />;
      case 'expense':
        return <ArrowDownRight className="h-4 w-4 md:h-5 md:w-5 text-warning" />;
      case 'investment':
        return <PiggyBank className="h-4 w-4 md:h-5 md:w-5 text-accent" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-2 md:space-y-3">
      {displayTransactions.map((transaction) => {
        const style = getTransactionStyle(transaction.type);

        return (
          <div
            key={transaction.id}
            className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${style.bg}`}>
              {getTransactionIcon(transaction.type)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <p className="font-semibold text-sm md:text-base truncate flex-1">
                  {transaction.description || transaction.subcategories?.name || transaction.categories?.name || 'No description'}
                </p>
                <div className={`text-sm md:text-base font-bold flex-shrink-0 ${style.color}`}>
                  {style.prefix}{formatCurrency(transaction.converted_amount || transaction.amount)}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-[10px] md:text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {transaction.categories && (
                    <span className="bg-muted px-1.5 py-0.5 rounded-md text-foreground font-medium flex items-center gap-1">
                      {transaction.categories.name}
                    </span>
                  )}
                  {transaction.subcategories && (
                    <span className="bg-secondary/20 px-1.5 py-0.5 rounded-md text-foreground font-medium">
                      {transaction.subcategories.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap font-medium">
                  {transaction.profiles && (
                    <>
                      <div className="flex items-center gap-1">
                        <Avatar className="h-3.5 w-3.5">
                          <AvatarFallback className="text-[8px]">
                            {transaction.profiles.full_name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate max-w-[60px] md:max-w-none">
                          {transaction.profiles.full_name.split(' ')[0]}
                        </span>
                      </div>
                      <span>•</span>
                    </>
                  )}
                  <span>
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
      })}
    </div>
  );
};
