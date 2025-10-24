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

// Mock data - will be replaced with real data
const expenseDetails = [
  {
    id: 1,
    memberName: "John",
    amount: 650,
    category: "Food & Dining",
    subcategory: "Groceries",
    description: "Weekly grocery shopping",
    date: "2025-10-23",
    time: "18:30",
  },
  {
    id: 2,
    memberName: "Sarah",
    amount: 450,
    category: "Utilities",
    subcategory: "Electricity",
    description: "Monthly electricity bill",
    date: "2025-10-22",
    time: "10:15",
  },
  {
    id: 3,
    memberName: "Emma",
    amount: 300,
    category: "Entertainment",
    subcategory: "Streaming Services",
    description: "Netflix, Prime, Spotify",
    date: "2025-10-20",
    time: "12:00",
  },
  {
    id: 4,
    memberName: "John",
    amount: 350,
    category: "Transport",
    subcategory: "Fuel",
    description: "Petrol refill",
    date: "2025-10-19",
    time: "08:45",
  },
  {
    id: 5,
    memberName: "Mike",
    amount: 200,
    category: "Shopping",
    subcategory: "Clothing",
    description: "New shirt and jeans",
    date: "2025-10-18",
    time: "16:20",
  },
];

interface ExpenseDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  year: string;
  totalExpense: number;
}

export const ExpenseDetailDialog = ({
  open,
  onOpenChange,
  month,
  year,
  totalExpense,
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
            {expenseDetails.map((expense) => (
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
                          {expense.category}
                        </Badge>
                        {expense.subcategory && (
                          <Badge variant="secondary" className="text-xs w-fit">
                            {expense.subcategory}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-lg font-bold text-warning flex-shrink-0">
                      -₹{expense.amount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-xs">
                        {expense.memberName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span>{expense.memberName}</span>
                    <span>•</span>
                    <span>{new Date(expense.date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{expense.time}</span>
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
