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

const chartConfig = {
  expense: { label: "Expense", color: "hsl(var(--warning))" },
  income: { label: "Income", color: "hsl(var(--success))" },
  investment: { label: "Investment", color: "hsl(var(--accent))" },
};

const Analytics = () => {
  const navigate = useNavigate();
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  const [selectedCategory, setSelectedCategory] = useState<{ id: string, name: string } | null>(null);

  // Fetch data for last 7 months
  const monthsData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(currentYear, currentMonth - (6 - i));
      return { month: date.getMonth(), year: date.getFullYear() };
    });
  }, [currentMonth, currentYear]);

  // Fetch transactions for all 7 months
  const transactionsQueries = monthsData.map(({ month, year }) =>
    useTransactions(month, year)
  );

  const { data: categories = [] } = useCategories();
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*');
      if (error) throw error;
      return data;
    },
  });

  // Aggregate all transactions
  const allTransactions = useMemo(() => {
    return transactionsQueries.flatMap(query => query.data || []);
  }, [transactionsQueries]);

  // Category breakdown for current month
  const categoryData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};

    const currentMonthTransactions = transactionsQueries[6]?.data || [];
    currentMonthTransactions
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
    const currentMonthTransactions = transactionsQueries[6]?.data || [];

    currentMonthTransactions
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

    const currentMonthTransactions = transactionsQueries[6]?.data || [];
    currentMonthTransactions.forEach(t => {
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
  }, [transactionsQueries]);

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
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="category">By Category</TabsTrigger>
              <TabsTrigger value="member">By Member</TabsTrigger>
              <TabsTrigger value="time">Time Analysis</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                          <Line type="monotone" dataKey="income" stroke="hsl(var(--success))" strokeWidth={2} name="Income" />
                          <Line type="monotone" dataKey="investment" stroke="hsl(var(--accent))" strokeWidth={2} name="Investment" />
                        </LineChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle>{selectedCategory ? `Breakdown: ${selectedCategory.name}` : "Expense by Category"}</CardTitle>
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
                        <Bar dataKey="income" fill="hsl(var(--success))" name="Income" />
                        <Bar dataKey="investment" fill="hsl(var(--accent))" name="Investment" />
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
                      <div>
                        <p className="text-sm text-muted-foreground">Income</p>
                        <p className="text-xl font-bold text-success">{formatCurrency(member.income)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Investments</p>
                        <p className="text-xl font-bold text-accent">{formatCurrency(member.investment)}</p>
                      </div>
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
