import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

// Mock data - will be replaced with real data
const mockTransactions = [
  {
    id: 1,
    type: "expense",
    amount: 45.50,
    category: "Food & Dining",
    description: "Grocery shopping",
    date: "2025-10-23",
    memberName: "John",
  },
  {
    id: 2,
    type: "income",
    amount: 3200,
    category: "Salary",
    description: "Monthly salary",
    date: "2025-10-20",
    memberName: "Sarah",
  },
  {
    id: 3,
    type: "expense",
    amount: 120,
    category: "Utilities",
    description: "Electricity bill",
    date: "2025-10-19",
    memberName: "John",
  },
  {
    id: 4,
    type: "expense",
    amount: 89.99,
    category: "Entertainment",
    description: "Netflix subscription",
    date: "2025-10-18",
    memberName: "Emma",
  },
];

export const TransactionList = () => {
  return (
    <div className="space-y-2 md:space-y-3">
      {mockTransactions.map((transaction) => (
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
              <p className="font-semibold text-sm md:text-base truncate">{transaction.description}</p>
              <Badge variant="outline" className="text-xs w-fit">
                {transaction.category}
              </Badge>
            </div>
            <div className="flex items-center gap-1 md:gap-2 text-xs md:text-sm text-muted-foreground">
              <Avatar className="h-4 w-4 md:h-5 md:w-5">
                <AvatarFallback className="text-xs">
                  {transaction.memberName[0]}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">{transaction.memberName}</span>
              <span className="hidden md:inline">•</span>
              <span className="hidden md:inline">{new Date(transaction.date).toLocaleDateString()}</span>
            </div>
          </div>

          <div className={`text-base md:text-lg font-bold flex-shrink-0 ${
            transaction.type === "income" ? "text-success" : "text-warning"
          }`}>
            {transaction.type === "income" ? "+" : "-"}₹{transaction.amount.toFixed(2)}
          </div>
        </div>
      ))}
    </div>
  );
};
