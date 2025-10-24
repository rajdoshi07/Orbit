import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowUpRight } from "lucide-react";

// Mock data - will be replaced with real data
const incomeDetails = [
  {
    id: 1,
    memberName: "John",
    amount: 3200,
    category: "Salary",
    description: "Monthly salary",
    date: "2025-10-20",
    time: "09:00",
  },
  {
    id: 2,
    memberName: "Sarah",
    amount: 2800,
    category: "Salary",
    description: "Monthly salary",
    date: "2025-10-20",
    time: "09:15",
  },
  {
    id: 3,
    memberName: "John",
    amount: 500,
    category: "Freelance",
    description: "Design project",
    date: "2025-10-15",
    time: "14:30",
  },
  {
    id: 4,
    memberName: "Emma",
    amount: 350,
    category: "Bonus",
    description: "Performance bonus",
    date: "2025-10-10",
    time: "16:00",
  },
];

interface IncomeDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  year: string;
  totalIncome: number;
}

export const IncomeDetailDialog = ({
  open,
  onOpenChange,
  month,
  year,
  totalIncome,
}: IncomeDetailDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>
            Income Details - {month} {year}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Total Income: ₹{totalIncome}
          </p>
        </DialogHeader>
        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-3">
            {incomeDetails.map((income) => (
              <div
                key={income.id}
                className="flex items-start gap-4 p-4 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-success/10">
                  <ArrowUpRight className="h-5 w-5 text-success" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-base truncate">
                        {income.description}
                      </p>
                      <Badge variant="outline" className="text-xs mt-1 w-fit">
                        {income.category}
                      </Badge>
                    </div>
                    <div className="text-lg font-bold text-success flex-shrink-0">
                      +₹{income.amount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-xs">
                        {income.memberName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span>{income.memberName}</span>
                    <span>•</span>
                    <span>{new Date(income.date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{income.time}</span>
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
