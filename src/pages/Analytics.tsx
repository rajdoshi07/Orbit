import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardHeader } from "@/components/DashboardHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer } from "recharts";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

// Mock data for analytics
const categoryData = [
  { name: "Food & Dining", value: 1250, fill: "hsl(var(--chart-1))" },
  { name: "Utilities", value: 890, fill: "hsl(var(--chart-2))" },
  { name: "Entertainment", value: 650, fill: "hsl(var(--chart-3))" },
  { name: "Transport", value: 540, fill: "hsl(var(--chart-4))" },
  { name: "Shopping", value: 320, fill: "hsl(var(--chart-5))" },
];

const memberData = [
  { name: "John", expense: 1820, income: 3200 },
  { name: "Sarah", expense: 980, income: 2800 },
  { name: "Emma", expense: 1150, income: 0 },
  { name: "Mike", expense: 290, income: 1500 },
];

const monthlyData = [
  { month: "Apr", expense: 2890, income: 5200 },
  { month: "May", expense: 3120, income: 4800 },
  { month: "Jun", expense: 2780, income: 5500 },
  { month: "Jul", expense: 3450, income: 5200 },
  { month: "Aug", expense: 2950, income: 6100 },
  { month: "Sep", expense: 3240, income: 5800 },
  { month: "Oct", expense: 3240, income: 7500 },
];

const categoryMemberData = [
  { category: "Food", John: 450, Sarah: 320, Emma: 280, Mike: 200 },
  { category: "Utilities", John: 340, Sarah: 280, Emma: 180, Mike: 90 },
  { category: "Entertainment", John: 220, Sarah: 180, Emma: 190, Mike: 60 },
  { category: "Transport", John: 180, Sarah: 120, Emma: 200, Mike: 40 },
  { category: "Shopping", John: 90, Sarah: 80, Emma: 100, Mike: 50 },
];

const chartConfig = {
  expense: { label: "Expense", color: "hsl(var(--warning))" },
  income: { label: "Income", color: "hsl(var(--success))" },
};

const Analytics = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 pb-8">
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
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Expense by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="category" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Category Breakdown by Member</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryMemberData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="category" stroke="hsl(var(--foreground))" />
                      <YAxis stroke="hsl(var(--foreground))" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Legend />
                      <Bar dataKey="John" fill="hsl(var(--chart-1))" />
                      <Bar dataKey="Sarah" fill="hsl(var(--chart-2))" />
                      <Bar dataKey="Emma" fill="hsl(var(--chart-3))" />
                      <Bar dataKey="Mike" fill="hsl(var(--chart-4))" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {categoryData.map((cat) => (
                <Card key={cat.name}>
                  <CardHeader>
                    <CardTitle className="text-lg">{cat.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-warning">₹{cat.value}</div>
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
                <CardTitle>Member Expense vs Income</CardTitle>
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
                      <p className="text-xl font-bold text-warning">₹{member.expense}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Income</p>
                      <p className="text-xl font-bold text-success">₹{member.income}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Net</p>
                      <p className={`text-xl font-bold ${member.income - member.expense >= 0 ? 'text-success' : 'text-warning'}`}>
                        ₹{member.income - member.expense}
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
                    <p className="text-lg font-bold text-warning">₹3,240</p>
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
                    <p className="text-lg font-bold text-warning">₹2,950</p>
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
                    <p className="text-lg font-bold text-warning">₹3,096</p>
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
                    <p className="text-lg font-bold text-warning">₹21,670</p>
                    <p className="text-xs text-muted-foreground">Total Expenses</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Analytics;
