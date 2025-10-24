import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

// Mock data - will be replaced with real data
// This shows data for current month only
const categoryBudgets = [
  {
    id: 1,
    name: "Food & Dining",
    spent: 1250,
    budget: 1500,
    color: "hsl(var(--chart-1))",
    autoReinitialize: true, // Budget resets at month start
    subcategories: [
      { id: 11, name: "Groceries", spent: 650, budget: 800 },
      { id: 12, name: "Restaurants", spent: 450, budget: 500 },
      { id: 13, name: "Coffee & Snacks", spent: 150, budget: 200 },
    ],
  },
  {
    id: 2,
    name: "Utilities",
    spent: 890,
    budget: 1000,
    color: "hsl(var(--chart-2))",
    autoReinitialize: true,
    subcategories: [
      { id: 21, name: "Electricity", spent: 450, budget: 500 },
      { id: 22, name: "Water", spent: 200, budget: 250 },
      { id: 23, name: "Internet", spent: 240, budget: 250 },
    ],
  },
  {
    id: 3,
    name: "Entertainment",
    spent: 750,
    budget: 600,
    color: "hsl(var(--chart-3))",
    autoReinitialize: true,
    subcategories: [
      { id: 31, name: "Streaming Services", spent: 300, budget: 250 },
      { id: 32, name: "Movies & Events", spent: 350, budget: 250 },
      { id: 33, name: "Games", spent: 100, budget: 100 },
    ],
  },
  {
    id: 4,
    name: "Transport",
    spent: 540,
    budget: 800,
    color: "hsl(var(--chart-4))",
    autoReinitialize: true,
    subcategories: [
      { id: 41, name: "Fuel", spent: 350, budget: 500 },
      { id: 42, name: "Public Transport", spent: 120, budget: 200 },
      { id: 43, name: "Maintenance", spent: 70, budget: 100 },
    ],
  },
  {
    id: 5,
    name: "Shopping",
    spent: 320,
    budget: 500,
    color: "hsl(var(--chart-5))",
    autoReinitialize: true,
    subcategories: [
      { id: 51, name: "Clothing", spent: 200, budget: 300 },
      { id: 52, name: "Electronics", spent: 120, budget: 200 },
    ],
  },
];

// Helper to get current month name
const getCurrentMonth = () => {
  return new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
};

export const CategoryBudgetTracker = () => {
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());

  const toggleCategory = (categoryId: number) => {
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
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl md:text-2xl">Budget Tracker</CardTitle>
          <Badge variant="outline" className="text-xs">
            {getCurrentMonth()}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Budgets auto-reset at month start
        </p>
      </CardHeader>
      <CardContent className="space-y-4 md:space-y-6">
        {categoryBudgets.map((category) => {
          const percentage = Math.min((category.spent / category.budget) * 100, 100);
          const remaining = category.budget - category.spent;
          const status = getProgressStatus(category.spent, category.budget);
          const isExpanded = expandedCategories.has(category.id);

          return (
            <Collapsible
              key={category.id}
              open={isExpanded}
              onOpenChange={() => toggleCategory(category.id)}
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
                    </Button>
                  </CollapsibleTrigger>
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

                {/* Subcategories */}
                <CollapsibleContent className="space-y-3 pt-2">
                  <div className="ml-6 space-y-2 border-l-2 border-border pl-4">
                    {category.subcategories.map((sub) => {
                      const subPercentage = Math.min((sub.spent / sub.budget) * 100, 100);
                      const subRemaining = sub.budget - sub.spent;
                      const subStatus = getProgressStatus(sub.spent, sub.budget);

                      return (
                        <div key={sub.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs md:text-sm text-muted-foreground truncate">
                              {sub.name}
                            </span>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {subStatus === "overspent" ? (
                                <span className="text-destructive font-medium">
                                  +₹{Math.abs(subRemaining)}
                                </span>
                              ) : (
                                `₹${subRemaining} left`
                              )}
                            </span>
                          </div>
                          <Progress
                            value={subPercentage}
                            className="h-1.5"
                            indicatorClassName={getProgressColor(subStatus)}
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>₹{sub.spent} / ₹{sub.budget}</span>
                            <span className={subStatus === "overspent" ? "text-destructive" : ""}>
                              {subPercentage.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
};
