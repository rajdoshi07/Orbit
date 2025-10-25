import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useTransactions } from "@/hooks/useTransactions";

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

  return (
    <div className="space-y-2 md:space-y-3">
      {displayTransactions.map((transaction) => (
        <div
          key={transaction.id}
          className="flex items-center gap-2 md:gap-4 p-3 md:p-4 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
        >
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            transaction.type === "income" 
              ? "bg-success/10" 
              : "bg-warning/10"
          }`}>
            {transaction.type === "income" ? (
              <ArrowUpRight className="h-4 w-4 md:h-5 md:w-5 text-success" />
            ) : (
              <ArrowDownRight className="h-4 w-4 md:h-5 md:w-5 text-warning" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start md:items-center gap-1 md:gap-2 mb-1 flex-col md:flex-row">
              <p className="font-semibold text-sm md:text-base truncate">
                {transaction.description || 'No description'}
              </p>
              {transaction.categories && (
                <Badge variant="outline" className="text-xs w-fit">
                  {transaction.categories.name}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1 md:gap-2 text-xs md:text-sm text-muted-foreground">
              {transaction.profiles && (
                <>
                  <Avatar className="h-4 w-4 md:h-5 md:w-5">
                    <AvatarFallback className="text-xs">
                      {transaction.profiles.full_name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{transaction.profiles.full_name}</span>
                  <span className="hidden md:inline">•</span>
                </>
              )}
              <span className="hidden md:inline">
                {new Date(transaction.transaction_date).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className={`text-base md:text-lg font-bold flex-shrink-0 ${
            transaction.type === "income" ? "text-success" : "text-warning"
          }`}>
            {transaction.type === "income" ? "+" : "-"}₹
            {(transaction.converted_amount || transaction.amount).toFixed(2)}
          </div>
        </div>
      ))}
    </div>
  );
};
