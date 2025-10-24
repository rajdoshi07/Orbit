import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingUp } from "lucide-react";

// Mock data - will be replaced with real data
const categoryBudgets = [
  {
    id: 1,
    name: "Food & Dining",
    spent: 1250,
    budget: 1500,
    color: "hsl(var(--chart-1))",
  },
  {
    id: 2,
    name: "Utilities",
    spent: 890,
    budget: 1000,
    color: "hsl(var(--chart-2))",
  },
  {
    id: 3,
    name: "Entertainment",
    spent: 750,
    budget: 600,
    color: "hsl(var(--chart-3))",
  },
  {
    id: 4,
    name: "Transport",
    spent: 540,
    budget: 800,
    color: "hsl(var(--chart-4))",
  },
  {
    id: 5,
    name: "Shopping",
    spent: 320,
    budget: 500,
    color: "hsl(var(--chart-5))",
  },
];

export const CategoryBudgetTracker = () => {
  const getProgressStatus = (spent: number, budget: number) => {
    const percentage = (spent / budget) * 100;
    if (percentage >= 100) return "overspent";
    if (percentage >= 80) return "warning";
    return "normal";
  };

  const getProgressColor = (status: string) => {
    switch (status) {
      case "overspent":
        return "bg-destructive";
      case "warning":
        return "bg-warning";
      default:
        return "bg-success";
    }
  };

  return (
    <Card className="shadow-medium">
      <CardHeader>
        <CardTitle className="text-xl md:text-2xl">Budget Tracker</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 md:space-y-6">
        {categoryBudgets.map((category) => {
          const percentage = Math.min((category.spent / category.budget) * 100, 100);
          const remaining = category.budget - category.spent;
          const status = getProgressStatus(category.spent, category.budget);

          return (
            <div key={category.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="font-medium text-sm md:text-base truncate">
                    {category.name}
                  </span>
                  {status === "overspent" && (
                    <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                  )}
                  {status === "warning" && (
                    <TrendingUp className="h-4 w-4 text-warning flex-shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {status === "overspent" ? (
                    <Badge variant="destructive" className="text-xs">
                      Over by ₹{Math.abs(remaining)}
                    </Badge>
                  ) : (
                    <span className="text-xs md:text-sm text-muted-foreground whitespace-nowrap">
                      ₹{remaining} left
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <Progress
                  value={percentage}
                  className="h-2 md:h-2.5"
                  indicatorClassName={getProgressColor(status)}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    ₹{category.spent} / ₹{category.budget}
                  </span>
                  <span className={status === "overspent" ? "text-destructive font-medium" : ""}>
                    {percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
