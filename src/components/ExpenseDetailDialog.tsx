import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowDownRight } from "lucide-react";
import { Transaction } from "@/hooks/useTransactions";

// Mock data - will be replaced with real data


interface ExpenseDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  year: string;
  totalExpense: number;
  expenseTransactions: Transaction[]
}

export const ExpenseDetailDialog = ({
  open,
  onOpenChange,
  month,
  year,
  totalExpense,
  expenseTransactions,
}: ExpenseDetailDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>
            Expense Details - {month} {year}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Total Expenses: ₹{totalExpense}
          </p>
        </DialogHeader>
        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-3">
            {expenseTransactions.map((expense) => (
              <div
                key={expense.id}
                className="flex items-start gap-4 p-4 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-warning/10">
                  <ArrowDownRight className="h-5 w-5 text-warning" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-base truncate">
                        {expense.description}
                      </p>
                      <div className="flex gap-1 mt-1">
                        <Badge variant="outline" className="text-xs w-fit">
                          {expense.categories.name}
                        </Badge>
                        {expense.subcategories && (
                          <Badge variant="secondary" className="text-xs w-fit">
                            {expense.subcategories.name}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-lg font-bold text-warning flex-shrink-0">
                      -₹{expense.amount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {/* <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-xs">
                        {expense.profiles?.full_name}
                      </AvatarFallback>
                    </Avatar> */}
                    <span>{expense.profiles?.full_name}</span>
                    <span>•</span>
                    <span>{new Date(expense.transaction_date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{new Date(expense.transaction_date).toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
