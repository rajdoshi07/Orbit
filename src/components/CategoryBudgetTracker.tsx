import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import { useState, useMemo } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { useBudgets } from "@/hooks/useBudgets";
import { useTransactions } from "@/hooks/useTransactions";
import { useCategories } from "@/hooks/useCategories";

interface CategoryBudgetTrackerProps {
  month: number;
  year: number;
}

export const CategoryBudgetTracker = ({ month, year }: CategoryBudgetTrackerProps) => {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const { budgets, isLoading: budgetsLoading } = useBudgets(month, year);
  const { data: transactions = [] } = useTransactions(month, year);
  const { data: categories = [] } = useCategories();

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  // Calculate spending per category
  const categorySpending = useMemo(() => {
    const spending: Record<string, number> = {};
    
    transactions
      .filter(t => t.type === 'expense' && t.category_id)
      .forEach(t => {
        const categoryId = t.category_id!;
        spending[categoryId] = (spending[categoryId] || 0) + (t.converted_amount || t.amount);
      });
    
    return spending;
  }, [transactions]);

  // Combine budgets with spending data
  const budgetData = useMemo(() => {
    return budgets.map(budget => {
      const spent = categorySpending[budget.category_id] || 0;
      const categoryName = budget.categories?.name || 'Unknown';
      
      return {
        id: budget.id,
        categoryId: budget.category_id,
        name: categoryName,
        spent,
        budget: budget.budget_amount,
        autoReinitialize: budget.auto_reinitialize,
      };
    });
  }, [budgets, categorySpending]);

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

  const getMonthName = () => {
    const date = new Date(year, month);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  if (budgetsLoading) {
    return (
      <Card className="shadow-medium">
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading budgets...
        </CardContent>
      </Card>
    );
  }

  if (budgetData.length === 0) {
    return (
      <Card className="shadow-medium">
        <CardHeader>
          <CardTitle className="text-xl md:text-2xl">Budget Tracker</CardTitle>
        </CardHeader>
        <CardContent className="text-center text-muted-foreground py-8">
          No budgets set for this month. Use the Manage Categories dialog to set budgets.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-medium">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl md:text-2xl">Budget Tracker</CardTitle>
          <Badge variant="outline" className="text-xs">
            {getMonthName()}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Track your spending against budgets
        </p>
      </CardHeader>
      <CardContent className="space-y-4 md:space-y-6">
        {budgetData.map((category) => {
          const percentage = Math.min((category.spent / category.budget) * 100, 100);
          const remaining = category.budget - category.spent;
          const status = getProgressStatus(category.spent, category.budget);
          const isExpanded = expandedCategories.has(category.categoryId);

          return (
            <Collapsible
              key={category.id}
              open={isExpanded}
              onOpenChange={() => toggleCategory(category.categoryId)}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex items-center gap-2 min-w-0 p-0 h-auto hover:bg-transparent"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 flex-shrink-0" />
                      )}
                      <span className="font-medium text-sm md:text-base truncate">
                        {category.name}
                      </span>
                      {status === "overspent" && (
                        <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                      )}
                      {status === "warning" && (
                        <TrendingUp className="h-4 w-4 text-warning flex-shrink-0" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {status === "overspent" ? (
                      <Badge variant="destructive" className="text-xs">
                        Over by ₹{Math.abs(remaining).toFixed(2)}
                      </Badge>
                    ) : (
                      <span className="text-xs md:text-sm text-muted-foreground whitespace-nowrap">
                        ₹{remaining.toFixed(2)} left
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
                      ₹{category.spent.toFixed(2)} / ₹{category.budget.toFixed(2)}
                    </span>
                    <span className={status === "overspent" ? "text-destructive font-medium" : ""}>
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
};
