import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardHeader } from "@/components/DashboardHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer } from "recharts";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { useTransactions } from "@/hooks/useTransactions";
import { useCategories } from "@/hooks/useCategories";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/utils";
import { calculateSettlements } from "@/lib/settlement";
import { MultiSelect } from "@/components/ui/multi-select";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { useBudgetBook } from "@/contexts/BudgetBookContext";

const Analytics = () => {
  const navigate = useNavigate();
  const { currentBudgetBook } = useBudgetBook();
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  const [selectedCategory, setSelectedCategory] = useState<{ id: string, name: string } | null>(null);
  const [selectedSettlementMembers, setSelectedSettlementMembers] = useState<string[]>([]);

  // Month-based logic is only for standard books
  const isStandard = currentBudgetBook?.book_type === 'standard';

  const chartConfig = useMemo(() => ({
    expense: { label: "Expense", color: "hsl(var(--warning))" },
    income: { label: isStandard ? "Income" : "Target", color: "hsl(var(--success))" },
    investment: { label: "Investment", color: "hsl(var(--accent))" },
  }), [isStandard]);

  // Fetch data for last 7 months (only needed for standard books trend)
  const monthsData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(currentYear, currentMonth - (6 - i));
      return { month: date.getMonth(), year: date.getFullYear() };
    });
  }, [currentMonth, currentYear]);

  // For event books, we only need ONE call to get everything
  // For standard books, we still do the 7-month trend
  const transactionsQueries = monthsData.map(({ month, year }, index) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useTransactions(month, year)
  );

  // If it's an event book, just use the first query (which returns everything anyway because of useTransactions update)
  const eventTransactions = transactionsQueries[6]?.data || [];

  const { data: categories = [] } = useCategories();


  // Fetch ALL members of the budget book
  const { data: bookMembers = [] } = useQuery({
    queryKey: ['budget_book_members', currentBudgetBook?.id],
    enabled: !!currentBudgetBook?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_book_members')
        .select(`
          profile:profiles (
            full_name,
            id
          )
        `)
        .eq('budget_book_id', currentBudgetBook.id);

      if (error) throw error;
      return data.map((m: any) => m.profile);
    },
  });

  // Aggregate all transactions
  const allTransactions = useMemo(() => {
    return transactionsQueries.flatMap(query => query.data || []);
  }, [transactionsQueries]);

  // Category breakdown
  const categoryData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};

    const sourceTransactions = isStandard ? (transactionsQueries[6]?.data || []) : eventTransactions;
    sourceTransactions
      .filter(t => t.type === 'expense' && t.category_id)
      .forEach(t => {
        const category = categories.find(c => c.id === t.category_id);
        if (category) {
          categoryTotals[category.name] = (categoryTotals[category.name] || 0) + (t.converted_amount || t.amount);
        }
      });

    return Object.entries(categoryTotals).map(([name, value], index) => ({
      name,
      value,
      fill: `hsl(var(--chart-${(index % 5) + 1}))`,
    }));
  }, [transactionsQueries, categories]);

  // Subcategory breakdown for selected category
  const subcategoryData = useMemo(() => {
    if (!selectedCategory) return [];

    const subcategoryTotals: Record<string, number> = {};
    const sourceTransactions = isStandard ? (transactionsQueries[6]?.data || []) : eventTransactions;

    sourceTransactions
      .filter(t => t.type === 'expense' && t.category_id === selectedCategory.id && t.subcategory_id)
      .forEach(t => {
        const subcategoryName = t.subcategories?.name || 'Other';
        subcategoryTotals[subcategoryName] = (subcategoryTotals[subcategoryName] || 0) + (t.converted_amount || t.amount);
      });

    return Object.entries(subcategoryTotals).map(([name, value], index) => ({
      name,
      value,
      fill: `hsl(var(--chart-${(index % 5) + 1}))`,
    }));
  }, [transactionsQueries, selectedCategory]);

  // Member spending data
  const memberData = useMemo(() => {
    const memberTotals: Record<string, { expense: number; income: number; investment: number }> = {};

    // Initialize all members with 0
    bookMembers.forEach(member => {
      if (member?.full_name) {
        memberTotals[member.full_name] = { expense: 0, income: 0, investment: 0 };
      }
    });

    const sourceTransactions = isStandard ? (transactionsQueries[6]?.data || []) : eventTransactions;
    sourceTransactions.forEach(t => {
      const memberName = t.profiles?.full_name || 'Unknown';
      if (!memberTotals[memberName]) {
        memberTotals[memberName] = { expense: 0, income: 0, investment: 0 };
      }
      const amount = t.converted_amount || t.amount;
      if (t.type === 'expense') {
        memberTotals[memberName].expense += amount;
      } else if (t.type === 'income') {
        memberTotals[memberName].income += amount;
      } else if (t.type === 'investment') {
        memberTotals[memberName].investment += amount;
      }
    });

    return Object.entries(memberTotals).map(([name, totals]) => ({
      name,
      expense: totals.expense,
      income: totals.income,
      investment: totals.investment,
    }));
  }, [transactionsQueries, bookMembers, isStandard, eventTransactions]);

  // Monthly trend data
  const monthlyData = useMemo(() => {
    return monthsData.map(({ month, year }, index) => {
      const transactions = transactionsQueries[index]?.data || [];
      const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + (t.converted_amount || t.amount), 0);
      const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + (t.converted_amount || t.amount), 0);
      const investment = transactions
        .filter(t => t.type === 'investment')
        .reduce((sum, t) => sum + (t.converted_amount || t.amount), 0);

      const date = new Date(year, month);
      return {
        month: date.toLocaleDateString('default', { month: 'short' }),
        expense,
        income,
        investment,
      };
    });
  }, [monthsData, transactionsQueries]);

  const currentMonthExpense = monthlyData[6]?.expense || 0;
  const lastMonthExpense = monthlyData[5]?.expense || 0;
  const avgExpense = monthlyData.reduce((sum, m) => sum + m.expense, 0) / monthlyData.length;
  const totalExpense = monthlyData.reduce((sum, m) => sum + m.expense, 0);

  // Settlement Data
  const { settlements, settlementStats } = useMemo(() => {
    if (isStandard) return { settlements: [], settlementStats: null };

    // Determine active members for settlement
    // If filter is empty, use all members
    let activeMembers = memberData;
    if (selectedSettlementMembers.length > 0) {
      activeMembers = memberData.filter(m => selectedSettlementMembers.includes(m.name));
    }

    if (activeMembers.length === 0) return { settlements: [], settlementStats: null };

    // Calculate Summary Stats
    const totalPool = activeMembers.reduce((sum, m) => sum + m.expense, 0);
    const perPersonShare = totalPool / activeMembers.length;

    // Prepare expense data for settlement
    // We only care about how much each person PAID (expenses)
    const expenses = activeMembers.map(m => ({
      userId: m.name, // Using name as ID for simplicity since memberData groups by name
      userName: m.name,
      amount: m.expense
    }));

    return {
      settlements: calculateSettlements(expenses),
      settlementStats: { totalPool, perPersonShare, memberCount: activeMembers.length }
    };
  }, [memberData, isStandard, selectedSettlementMembers]);

  const settlementMemberOptions = useMemo(() => {
    return memberData.map(m => ({ label: m.name, value: m.name }));
  }, [memberData]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 pb-8">
      <div className="animate-fade-in-up">
        <DashboardHeader />

        <div className="container mx-auto px-4 py-4 md:py-8">
          <Button
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="mb-4 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>

          <h1 className="text-2xl md:text-3xl font-bold mb-6">Analytics & Insights</h1>

          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className={`grid w-full ${isStandard ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-4'}`}>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="category">By Category</TabsTrigger>
              <TabsTrigger value="member">By Member</TabsTrigger>
              {isStandard ? (
                <TabsTrigger value="time">Time Analysis</TabsTrigger>
              ) : (
                <TabsTrigger value="settlement">Settlement</TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className={`grid grid-cols-1 ${isStandard ? 'md:grid-cols-2' : ''} gap-6`}>
                {isStandard && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Monthly Trend</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={chartConfig} className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={monthlyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="month" stroke="hsl(var(--foreground))" />
                            <YAxis stroke="hsl(var(--foreground))" />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Legend />
                            <Line type="monotone" dataKey="expense" stroke="hsl(var(--warning))" strokeWidth={2} name="Expense" />
                            <Line type="monotone" dataKey="income" stroke="hsl(var(--success))" strokeWidth={2} name={isStandard ? "Income" : "Target"} />
                            <Line type="monotone" dataKey="investment" stroke="hsl(var(--accent))" strokeWidth={2} name="Investment" />
                          </LineChart>
                        </ResponsiveContainer>
                      </ChartContainer>
                    </CardContent>
                  </Card>
                )}

                <Card className={!isStandard ? 'max-w-3xl mx-auto w-full' : ''}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle>{selectedCategory ? `Breakdown: ${selectedCategory.name}` : (isStandard ? "Expense by Category" : "Total Expense by Category")}</CardTitle>
                    {selectedCategory && (
                      <Button variant="ghost" size="sm" onClick={() => setSelectedCategory(null)}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0">
                    <ChartContainer config={chartConfig} className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={selectedCategory ? subcategoryData : categoryData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            onClick={(data) => {
                              if (!selectedCategory) {
                                const category = categories.find(c => c.name === data.name);
                                if (category) setSelectedCategory(category);
                              }
                            }}
                            style={{ cursor: selectedCategory ? 'default' : 'pointer' }}
                          >
                            {(selectedCategory ? subcategoryData : categoryData).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Pie>
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Legend
                            verticalAlign="bottom"
                            height={36}
                            iconType="circle"
                            wrapperStyle={{ paddingTop: '20px' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="category" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {categoryData.map((cat) => (
                  <Card key={cat.name}>
                    <CardHeader>
                      <CardTitle className="text-lg">{cat.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-warning">{formatCurrency(cat.value)}</div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {((cat.value / categoryData.reduce((sum, c) => sum + c.value, 0)) * 100).toFixed(1)}% of total expenses
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="member" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Member Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={memberData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="name" stroke="hsl(var(--foreground))" />
                        <YAxis stroke="hsl(var(--foreground))" />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                        <Bar dataKey="expense" fill="hsl(var(--warning))" name="Expense" />
                        {isStandard && (
                          <Bar dataKey="income" fill="hsl(var(--success))" name="Income" />
                        )}
                        {isStandard && (
                          <Bar dataKey="investment" fill="hsl(var(--accent))" name="Investment" />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {memberData.map((member) => (
                  <Card key={member.name}>
                    <CardHeader>
                      <CardTitle className="text-lg">{member.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <p className="text-sm text-muted-foreground">Expenses</p>
                        <p className="text-xl font-bold text-warning">{formatCurrency(member.expense)}</p>
                      </div>
                      {isStandard && (
                        <div>
                          <p className="text-sm text-muted-foreground">Income</p>
                          <p className="text-xl font-bold text-success">{formatCurrency(member.income)}</p>
                        </div>
                      )}
                      {isStandard && (
                        <div>
                          <p className="text-sm text-muted-foreground">Investments</p>
                          <p className="text-xl font-bold text-accent">{formatCurrency(member.investment)}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-muted-foreground">Net</p>
                        <p className={`text-xl font-bold ${member.income - member.expense - member.investment >= 0 ? 'text-success' : 'text-warning'}`}>
                          {formatCurrency(member.income - member.expense - member.investment)}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="settlement" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Debt Settlement</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                        <div className="w-full md:w-auto min-w-[250px]">
                          <label className="text-sm font-medium mb-1.5 block">Filter Members</label>
                          <MultiSelect
                            options={settlementMemberOptions}
                            selected={selectedSettlementMembers}
                            onChange={setSelectedSettlementMembers}
                            placeholder="Select members for settlement..."
                          />
                        </div>

                        {settlementStats && (
                          <div className="flex gap-4 p-3 bg-muted/50 rounded-lg border text-sm">
                            <div className="space-y-0.5">
                              <div className="text-muted-foreground text-xs uppercase tracking-wider font-bold flex items-center gap-1">
                                Total Pool
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <Info className="h-3 w-3" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Total expenses paid by the {settlementStats.memberCount} selected members</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                              <div className="text-lg font-bold text-primary">{formatCurrency(settlementStats.totalPool)}</div>
                            </div>
                            <div className="w-px bg-border my-1" />
                            <div className="space-y-0.5">
                              <div className="text-muted-foreground text-xs uppercase tracking-wider font-bold">Per Person</div>
                              <div className="text-lg font-bold">{formatCurrency(settlementStats.perPersonShare)}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {settlements.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">No settlements required or data unavailable.</p>
                      ) : (
                        settlements.map((settlement, index) => (
                          <div key={index} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border/50">
                            <div className="flex items-center gap-3">
                              <div className="bg-primary/10 text-primary w-8 h-8 rounded-full flex items-center justify-center font-bold">
                                {index + 1}
                              </div>
                              <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
                                <span className="font-semibold text-lg">{settlement.from}</span>
                                <span className="text-muted-foreground text-sm md:text-base">pays</span>
                                <span className="font-semibold text-lg">{settlement.to}</span>
                              </div>
                            </div>
                            <div className="text-xl font-bold text-success">
                              {formatCurrency(settlement.amount)}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {memberData
                  .filter(m => selectedSettlementMembers.length === 0 || selectedSettlementMembers.includes(m.name))
                  .map((member) => {
                    const fairShare = settlementStats ? settlementStats.perPersonShare : (totalExpense / memberData.length);
                    const balance = member.expense - fairShare;

                    return (
                      <Card key={member.name} className="bg-card/50">
                        <CardContent className="pt-6">
                          <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold">{member.name}</h3>
                            {balance > 0 ? (
                              <span className="text-xs bg-success/10 text-success px-2 py-1 rounded-full">Gets back</span>
                            ) : (
                              <span className="text-xs bg-warning/10 text-warning px-2 py-1 rounded-full">Owes</span>
                            )}
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Paid:</span>
                              <span>{formatCurrency(member.expense)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Fair Share:</span>
                              <span>{formatCurrency(fairShare)}</span>
                            </div>
                            <div className="border-t border-border/50 my-1 pt-1" />
                            <div className="flex justify-between text-sm font-medium">
                              <span className="text-muted-foreground">Balance:</span>
                              <span className={balance > 0 ? "text-success" : "text-warning"}>
                                {formatCurrency(Math.abs(balance))}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            </TabsContent>

            <TabsContent value="time" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Comparison</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" stroke="hsl(var(--foreground))" />
                        <YAxis stroke="hsl(var(--foreground))" />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                        <Bar dataKey="expense" fill="hsl(var(--warning))" name="Expense" />
                        <Bar dataKey="income" fill="hsl(var(--success))" name="Income" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">This Month</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-warning">{formatCurrency(currentMonthExpense)}</p>
                      <p className="text-xs text-muted-foreground">Expenses</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Last Month</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-warning">{formatCurrency(lastMonthExpense)}</p>
                      <p className="text-xs text-muted-foreground">Expenses</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Avg/Month</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-warning">{formatCurrency(avgExpense)}</p>
                      <p className="text-xs text-muted-foreground">Last 7 months</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Total (7M)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-warning">{formatCurrency(totalExpense)}</p>
                      <p className="text-xs text-muted-foreground">Total Expenses</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
