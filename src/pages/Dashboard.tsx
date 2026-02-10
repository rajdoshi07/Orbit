import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, TrendingUp, TrendingDown, Wallet, Users, FolderTree, BarChart3, Calendar, Repeat, PiggyBank } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { DashboardHeader } from "@/components/DashboardHeader";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { EmptyBudgetBookState } from "@/components/EmptyBudgetBookState";
import { CategoryManagementDialog } from "@/components/CategoryManagementDialog";
import { CategoryBudgetTracker } from "@/components/CategoryBudgetTracker";
import { IncomeDetailDialog } from "@/components/IncomeDetailDialog";
import { ExpenseDetailDialog } from "@/components/ExpenseDetailDialog";
import { InvestmentDetailDialog } from "@/components/InvestmentDetailDialog";
import { TopSpenderDialog } from "@/components/TopSpenderDialog";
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
import PageLoader from "@/components/PageLoader";
import { useIsMobile } from "@/hooks/use-mobile";

const Dashboard = () => {
  const isMobile = useIsMobile();
  const { currentBudgetBook, isLoading: budgetBookLoading } = useBudgetBook();
  const navigate = useNavigate();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [isIncomeDetailOpen, setIsIncomeDetailOpen] = useState(false);
  const [isExpenseDetailOpen, setIsExpenseDetailOpen] = useState(false);
  const [isInvestmentDetailOpen, setIsInvestmentDetailOpen] = useState(false);
  const [isTopSpenderOpen, setIsTopSpenderOpen] = useState(false);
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

    // Calculate Top Spender
    const userSpending: Record<string, { name: string, amount: number }> = {};
    expenseTransactions.forEach(t => {
      const userId = t.user_id;
      const userName = t.profiles?.full_name || 'Unknown';
      if (!userSpending[userId]) {
        userSpending[userId] = { name: userName, amount: 0 };
      }
      userSpending[userId].amount += (t.converted_amount || t.amount);
    });

    const sortedSpenders = Object.entries(userSpending)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.amount - a.amount);

    const topSpender = sortedSpenders[0] || { name: 'None', amount: 0 };

    return {
      totalIncome: income,
      totalExpenses: expenses,
      totalInvestments: investments,
      balance: income - expenses - investments,
      incomeTransactions: incomeTransactions,
      expenseTransactions: expenseTransactions,
      investmentTransactions: investmentTransactions,
      topSpender,
      sortedSpenders
    };
  }, [transactions]);

  const ytdStats = useMemo(() => {
    return {
      totalIncome: stats.totalIncome,
      totalExpenses: stats.totalExpenses,
      totalInvestments: stats.totalInvestments,
      balance: stats.balance,
    };
  }, [stats]);

  // Handle transaction deep linking from chat
  useEffect(() => {
    const handleOpenTransaction = (e: any) => {
      const { id } = e.detail;
      const transaction = transactions.find(t => t.id === id);

      if (transaction) {
        if (transaction.type === 'income') setIsIncomeDetailOpen(true);
        else if (transaction.type === 'expense') setIsExpenseDetailOpen(true);
        else if (transaction.type === 'investment') setIsInvestmentDetailOpen(true);
      } else {
        // If not in current list (different month?), we could fetch it, but for now just toast
        toast.error("Transaction not found in current view. Try switching months.");
      }
    };

    window.addEventListener('orbit:open-transaction', handleOpenTransaction);
    return () => window.removeEventListener('orbit:open-transaction', handleOpenTransaction);
  }, [transactions]);



  // Show loading while budget books are being fetched
  if (budgetBookLoading) {
    return <PageLoader />;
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
      <div className="animate-fade-in-up">
        <DashboardHeader />

        <div className="container mx-auto px-4 py-3 md:py-6">
          {/* Month/Year Filter - Hidden for event-based books */}
          {currentBudgetBook.book_type === 'standard' && (
            <div className="flex flex-col md:flex-row gap-4 mb-4 md:mb-6">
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
          )}

          {/* Overview Summary - Hidden for event books */}
          {currentBudgetBook.book_type === 'standard' && (
            <Card className="mb-4 md:mb-6 p-4 md:p-5 glass-card overflow-hidden">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">
                {currentBudgetBook.book_type === 'standard'
                  ? `Year to Date (Jan - ${getMonthName(selectedMonth)} ${selectedYear})`
                  : 'Total Book Overview'}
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
          )}

          {currentBudgetBook.book_type === 'standard' && (
            <h3 className="text-sm font-semibold text-muted-foreground/80 mb-3">
              {getMonthName(selectedMonth)} {selectedYear} Overview
            </h3>
          )}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-3 mb-4 md:mb-6">
            <Card className="p-3 md:p-4 glass-card shadow-soft hover:shadow-medium transition-all cursor-default border-none">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs md:text-sm text-muted-foreground">Balance</span>
                <Wallet className="h-4 w-4 md:h-5 md:w-5 text-primary" />
              </div>
              <div className="text-xl md:text-3xl font-bold text-primary truncate">{formatCurrency(stats.balance)}</div>
            </Card>

            <Card
              className="p-3 md:p-4 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
              onClick={() => setIsIncomeDetailOpen(true)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs md:text-sm text-muted-foreground">{currentBudgetBook.book_type === 'event' ? 'Target' : 'Income'}</span>
                <TrendingUp className="h-4 w-4 md:h-5 md:w-5 text-success" />
              </div>
              <div className="text-xl md:text-3xl font-bold text-success truncate">{formatCurrency(stats.totalIncome)}</div>
              <p className="text-xs text-muted-foreground mt-2">Click for details</p>
            </Card>

            <Card
              className="p-3 md:p-4 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
              onClick={() => setIsExpenseDetailOpen(true)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs md:text-sm text-muted-foreground">Expenses</span>
                <TrendingDown className="h-4 w-4 md:h-5 md:w-5 text-warning" />
              </div>
              <div className="text-xl md:text-3xl font-bold text-warning truncate">{formatCurrency(stats.totalExpenses)}</div>
              <p className="text-xs text-muted-foreground mt-2">Click for details</p>
            </Card>

            {currentBudgetBook.book_type === 'standard' ? (
              <Card
                className="p-3 md:p-4 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
                onClick={() => setIsInvestmentDetailOpen(true)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs md:text-sm text-muted-foreground">Investments</span>
                  <PiggyBank className="h-4 w-4 md:h-5 md:w-5 text-accent" />
                </div>
                <div className="text-xl md:text-3xl font-bold text-accent">{formatCurrency(stats.totalInvestments)}</div>
                <p className="text-xs text-muted-foreground mt-2">Click for details</p>
              </Card>
            ) : (
              <Card
                className="p-3 md:p-4 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
                onClick={() => setIsTopSpenderOpen(true)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs md:text-sm text-muted-foreground">Top Spender</span>
                  <Users className="h-4 w-4 md:h-5 md:w-5 text-accent" />
                </div>
                <div className="text-lg md:text-2xl font-bold text-accent truncate">
                  {stats.topSpender.name}
                </div>
                <p className="text-xs text-muted-foreground mt-2">{formatCurrency(stats.topSpender.amount)} total</p>
              </Card>
            )}

            <Card
              className="p-3 md:p-4 shadow-soft hover:shadow-medium transition-all cursor-pointer hover:scale-105"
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
          <Card className="shadow-medium mb-4 md:mb-6">
            <CategoryBudgetTracker
              month={currentBudgetBook.book_type === 'event' ? 0 : Number(selectedMonth)}
              year={currentBudgetBook.book_type === 'event' ? 0 : Number(selectedYear)}
              budgetBookId={currentBudgetBook.id}
              isEvent={currentBudgetBook.book_type === 'event'}
            />
          </Card>

          {/* Recent Transactions */}
          <Card className="p-2 shadow-medium">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl md:text-2xl font-bold tracking-tight">Recent Transactions</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/transactions")}
                >
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <TransactionList
                month={parseInt(selectedMonth)}
                year={parseInt(selectedYear)}
                limit={5}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Unified Action Buttons - Fixed at bottom */}
      <div className="fixed bottom-6 right-4 flex flex-col md:flex-row items-end md:items-center gap-3 z-50">
        <Button
          onClick={() => navigate("/analytics")}
          variant="outline"
          size={isMobile ? "icon" : "lg"}
          className={`rounded-full shadow-lg bg-background border-2 ${isMobile ? 'h-12 w-12' : 'gap-2 shadow-soft px-6'}`}
        >
          <BarChart3 className="h-5 w-5" />
          {!isMobile && <span>View Analytics</span>}
        </Button>
        <Button
          onClick={() => setIsCategoryDialogOpen(true)}
          variant="outline"
          size={isMobile ? "icon" : "lg"}
          disabled={currentBudgetBook.status === 'frozen'}
          className={`rounded-full shadow-lg bg-background border-2 ${isMobile ? 'h-12 w-12' : 'gap-2 shadow-soft px-6'}`}
        >
          <FolderTree className="h-5 w-5" />
          {!isMobile && <span>Manage Categories</span>}
        </Button>
        <Button
          onClick={() => navigate("/recurring-transactions")}
          variant="outline"
          size={isMobile ? "icon" : "lg"}
          className={`rounded-full shadow-lg bg-background border-2 ${isMobile ? 'h-12 w-12' : 'gap-2 shadow-soft px-6'}`}
        >
          <Repeat className="h-5 w-5" />
          {!isMobile && <span>Recurring Transactions</span>}
        </Button>
        <Button
          onClick={() => setIsAddDialogOpen(true)}
          size={isMobile ? "icon" : "lg"}
          disabled={currentBudgetBook.status === 'frozen'}
          className={`rounded-full shadow-lg ${isMobile ? 'h-14 w-14' : 'gap-2 shadow-soft px-6'}`}
        >
          <Plus className={`${isMobile ? 'h-6 w-6' : 'h-5 w-5'}`} />
          {!isMobile && <span>{currentBudgetBook.status === 'frozen' ? 'Book Frozen' : 'Add Transaction'}</span>}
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

      <TopSpenderDialog
        open={isTopSpenderOpen}
        onOpenChange={setIsTopSpenderOpen}
        spenders={stats.sortedSpenders}
      />

      <MembersListDialog
        open={isMembersListOpen}
        onOpenChange={setIsMembersListOpen}
      />
    </div>
  );
};

export default Dashboard;
