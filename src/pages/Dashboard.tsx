import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, TrendingUp, TrendingDown, Wallet, Users, FolderTree, BarChart3, Calendar, Repeat, PiggyBank } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { DashboardHeader } from "@/components/DashboardHeader";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { EmptyBudgetBookState } from "@/components/EmptyBudgetBookState";
import { CategoryManagementDialog } from "@/components/CategoryManagementDialog";
import { CategoryBudgetTracker } from "@/components/CategoryBudgetTracker";
import { IncomeDetailDialog } from "@/components/IncomeDetailDialog";
import { ExpenseDetailDialog } from "@/components/ExpenseDetailDialog";
import { InvestmentDetailDialog } from "@/components/InvestmentDetailDialog";
import { TransactionList } from "@/components/TransactionList";
import { MembersListDialog } from "@/components/MembersListDialog";
import { useTransactions } from "@/hooks/useTransactions";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

const Dashboard = () => {
  const { currentBudgetBook, isLoading: budgetBookLoading } = useBudgetBook();
  const navigate = useNavigate();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [isIncomeDetailOpen, setIsIncomeDetailOpen] = useState(false);
  const [isExpenseDetailOpen, setIsExpenseDetailOpen] = useState(false);
  const [isInvestmentDetailOpen, setIsInvestmentDetailOpen] = useState(false);
  const [isMembersListOpen, setIsMembersListOpen] = useState(false);



  // Get current month and year
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth().toString());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear().toString());

  // Generate month options
  const months = [
    { value: "0", label: "January" },
    { value: "1", label: "February" },
    { value: "2", label: "March" },
    { value: "3", label: "April" },
    { value: "4", label: "May" },
    { value: "5", label: "June" },
    { value: "6", label: "July" },
    { value: "7", label: "August" },
    { value: "8", label: "September" },
    { value: "9", label: "October" },
    { value: "10", label: "November" },
    { value: "11", label: "December" },
  ];

  // Generate year options (current year and past 3 years)
  const years = Array.from({ length: 4 }, (_, i) => {
    const year = currentDate.getFullYear() - i;
    return { value: year.toString(), label: year.toString() };
  });

  const getMonthName = (monthIndex: string) => {
    return months[parseInt(monthIndex)].label;
  };

  // Fetch transactions for selected month
  const { data: transactions = [], isLoading } = useTransactions(
    parseInt(selectedMonth),
    parseInt(selectedYear)
  );

  // Fetch member count for current budget book
  const { data: memberCount = 0 } = useQuery({
    queryKey: ['budget-book-members-count', currentBudgetBook?.id],
    queryFn: async () => {
      if (!currentBudgetBook) return 0;
      const { count, error } = await supabase
        .from('budget_book_members')
        .select('*', { count: 'exact', head: true })
        .eq('budget_book_id', currentBudgetBook.id);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!currentBudgetBook,
  });

  // Calculate stats for selected month
  const stats = useMemo(() => {
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + (t.converted_amount || t.amount), 0);

    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + (t.converted_amount || t.amount), 0);

    const investments = transactions
      .filter(t => t.type === 'investment')
      .reduce((sum, t) => sum + (t.converted_amount || t.amount), 0);

    const incomeTransactions = transactions
      .filter(t => t.type === 'income');

    const expenseTransactions = transactions
      .filter(t => t.type === 'expense');

    const investmentTransactions = transactions
      .filter(t => t.type === 'investment');

    return {
      totalIncome: income,
      totalExpenses: expenses,
      totalInvestments: investments,
      balance: income - expenses - investments,
      incomeTransactions: incomeTransactions,
      expenseTransactions: expenseTransactions,
      investmentTransactions: investmentTransactions
    };
  }, [transactions]);

  // Calculate year to date stats
  const ytdStats = useMemo(() => {
    // We'll calculate this by fetching all transactions from Jan to selected month
    // For now, using monthly stats as placeholder
    return {
      totalIncome: stats.totalIncome,
      totalExpenses: stats.totalExpenses,
      totalInvestments: stats.totalInvestments,
      balance: stats.balance,
    };
  }, [stats]);



  // Show loading while budget books are being fetched
  if (budgetBookLoading) {
    return (
      <>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">Loading...</div>
        </div>
      </>
    );
  }

  // Show empty state if no budget book is selected
  if (!currentBudgetBook) {
    return (
      <>
        <DashboardHeader />
        <EmptyBudgetBookState />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 pb-24 md:pb-8">
      <DashboardHeader />

      <div className="container mx-auto px-4 py-4 md:py-8">
        {/* Month/Year Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 md:mb-8">
          <div className="flex items-center gap-2 md:gap-3 flex-1 w-full">
            <Calendar className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <div className="flex gap-2 flex-1 w-full">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="flex-1 min-w-[0] md:w-[180px]">
                  <SelectValue placeholder="Select month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="flex-1 min-w-[0] md:w-[120px]">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year.value} value={year.value}>
                      {year.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Year to Date Summary */}
        <Card className="mb-6 md:mb-8 p-4 md:p-6 shadow-medium bg-gradient-to-br from-primary/5 to-accent/5">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Year to Date (Jan - {getMonthName(selectedMonth)} {selectedYear})
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Total Income</p>
              <p className="text-xl md:text-2xl font-bold text-success">{formatCurrency(ytdStats.totalIncome)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Total Expenses</p>
              <p className="text-xl md:text-2xl font-bold text-warning">{formatCurrency(ytdStats.totalExpenses)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Investments</p>
              <p className="text-xl md:text-2xl font-bold text-accent">{formatCurrency(ytdStats.totalInvestments)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Net Balance</p>
              <p className="text-xl md:text-2xl font-bold text-primary">{formatCurrency(ytdStats.balance)}</p>
            </div>
          </div>
        </Card>

        {/* Monthly Stats Overview */}
        <h3 className="text-lg font-semibold mb-4">
          {getMonthName(selectedMonth)} {selectedYear} Overview
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-6 md:mb-8">
          <Card className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-all cursor-default">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Balance</span>
              <Wallet className="h-4 w-4 md:h-5 md:w-5 text-primary" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-primary truncate">{formatCurrency(stats.balance)}</div>
          </Card>

          <Card
            className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
            onClick={() => setIsIncomeDetailOpen(true)}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Income</span>
              <TrendingUp className="h-4 w-4 md:h-5 md:w-5 text-success" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-success truncate">{formatCurrency(stats.totalIncome)}</div>
            <p className="text-xs text-muted-foreground mt-2">Click for details</p>
          </Card>

          <Card
            className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
            onClick={() => setIsExpenseDetailOpen(true)}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Expenses</span>
              <TrendingDown className="h-4 w-4 md:h-5 md:w-5 text-warning" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-warning truncate">{formatCurrency(stats.totalExpenses)}</div>
            <p className="text-xs text-muted-foreground mt-2">Click for details</p>
          </Card>

          <Card
            className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
            onClick={() => setIsInvestmentDetailOpen(true)}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Investments</span>
              <PiggyBank className="h-4 w-4 md:h-5 md:w-5 text-accent" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-accent">{formatCurrency(stats.totalInvestments)}</div>
            <p className="text-xs text-muted-foreground mt-2">Click for details</p>
          </Card>

          <Card
            className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
            onClick={() => setIsMembersListOpen(true)}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Members</span>
              <Users className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
            </div>
            <div className="text-xl md:text-3xl font-bold">{memberCount}</div>
            <p className="text-xs text-muted-foreground mt-2">Click for details</p>
          </Card>
        </div>

        {/* Budget Tracker */}
        <Card className="shadow-medium">
          <CategoryBudgetTracker
            month={parseInt(selectedMonth)}
            year={parseInt(selectedYear)}
            budgetBookId={currentBudgetBook.id}
          /></Card>

        {/* Recent Transactions */}
        <Card className="p-4 shadow-medium">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl md:text-2xl">Recent Transactions</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/transactions")}
              >
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <TransactionList
              month={parseInt(selectedMonth)}
              year={parseInt(selectedYear)}
              limit={5}
            />
          </CardContent>
        </Card>
      </div>

      {/* Floating Action Buttons - Mobile */}
      <div className="fixed bottom-6 right-4 md:hidden flex flex-col gap-3 z-50">
        <Button
          onClick={() => navigate("/analytics")}
          variant="outline"
          size="icon"
          className="h-12 w-12 rounded-full shadow-lg bg-background border-2"
        >
          <BarChart3 className="h-5 w-5" />
        </Button>
        <Button
          onClick={() => setIsCategoryDialogOpen(true)}
          variant="outline"
          size="icon"
          className="h-12 w-12 rounded-full shadow-lg bg-background border-2"
        >
          <FolderTree className="h-5 w-5" />
        </Button>
        <Button
          onClick={() => navigate("/recurring-transactions")}
          variant="outline"
          size="icon"
          className="h-12 w-12 rounded-full shadow-lg bg-background border-2"
        >
          <Repeat className="h-5 w-5" />
        </Button>
        <Button
          onClick={() => setIsAddDialogOpen(true)}
          size="icon"
          className="h-14 w-14 rounded-full shadow-lg"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>

      {/* Desktop Action Buttons */}
      <div className="hidden md:flex gap-4 container mx-auto px-4 mb-8">
        <Button
          onClick={() => setIsAddDialogOpen(true)}
          className="gap-2 shadow-soft"
          size="lg"
        >
          <Plus className="h-5 w-5" />
          Add Transaction
        </Button>

        <Button
          onClick={() => navigate("/recurring-transactions")}
          variant="outline"
          className="gap-2 shadow-soft"
          size="lg"
        >
          <Repeat className="h-5 w-5" />
          Recurring Transactions
        </Button>

        <Button
          onClick={() => setIsCategoryDialogOpen(true)}
          variant="outline"
          className="gap-2 shadow-soft"
          size="lg"
        >
          <FolderTree className="h-5 w-5" />
          Manage Categories
        </Button>

        <Button
          onClick={() => navigate("/analytics")}
          variant="outline"
          className="gap-2 shadow-soft"
          size="lg"
        >
          <BarChart3 className="h-5 w-5" />
          View Analytics
        </Button>
      </div>

      <AddTransactionDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      />

      <CategoryManagementDialog
        open={isCategoryDialogOpen}
        onOpenChange={setIsCategoryDialogOpen}
      />

      <IncomeDetailDialog
        open={isIncomeDetailOpen}
        onOpenChange={setIsIncomeDetailOpen}
        month={getMonthName(selectedMonth)}
        year={selectedYear}
        totalIncome={stats.totalIncome}
        incomeTransactions={stats.incomeTransactions}
      />

      <ExpenseDetailDialog
        open={isExpenseDetailOpen}
        onOpenChange={setIsExpenseDetailOpen}
        month={getMonthName(selectedMonth)}
        year={selectedYear}
        totalExpense={stats.totalExpenses}
        expenseTransactions={stats.expenseTransactions}
      />

      <InvestmentDetailDialog
        open={isInvestmentDetailOpen}
        onOpenChange={setIsInvestmentDetailOpen}
        month={getMonthName(selectedMonth)}
        year={selectedYear}
        totalInvestment={stats.totalInvestments}
        investmentTransactions={stats.investmentTransactions}
      />

      <MembersListDialog
        open={isMembersListOpen}
        onOpenChange={setIsMembersListOpen}
      />
    </div>
  );
};

export default Dashboard;
