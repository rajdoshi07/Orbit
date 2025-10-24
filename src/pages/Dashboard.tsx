import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, TrendingUp, TrendingDown, Wallet, Users, FolderTree, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { TransactionList } from "@/components/TransactionList";
import { DashboardHeader } from "@/components/DashboardHeader";
import { CategoryManagementDialog } from "@/components/CategoryManagementDialog";
import { CategoryBudgetTracker } from "@/components/CategoryBudgetTracker";

const Dashboard = () => {
  const navigate = useNavigate();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

  // Mock data - will be replaced with real data from Lovable Cloud
  const stats = {
    totalIncome: 5420,
    totalExpenses: 3240,
    balance: 2180,
    members: 4,
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 pb-24 md:pb-8">
      <DashboardHeader />

      <div className="container mx-auto px-4 py-4 md:py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
          <Card className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Balance</span>
              <Wallet className="h-4 w-4 md:h-5 md:w-5 text-primary" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-primary">₹{stats.balance}</div>
          </Card>

          <Card className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Income</span>
              <TrendingUp className="h-4 w-4 md:h-5 md:w-5 text-success" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-success">₹{stats.totalIncome}</div>
          </Card>

          <Card className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Expenses</span>
              <TrendingDown className="h-4 w-4 md:h-5 md:w-5 text-warning" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-warning">₹{stats.totalExpenses}</div>
          </Card>

          <Card className="p-4 md:p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs md:text-sm text-muted-foreground">Members</span>
              <Users className="h-4 w-4 md:h-5 md:w-5 text-accent" />
            </div>
            <div className="text-xl md:text-3xl font-bold">{stats.members}</div>
          </Card>
        </div>

        {/* Budget Tracker */}
        <div className="mb-6 md:mb-8">
          <CategoryBudgetTracker />
        </div>

        {/* Recent Transactions */}
        <Card className="p-4 md:p-6 shadow-medium mb-6 md:mb-0">
          <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">Recent Transactions</h2>
          <TransactionList />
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
    </div>
  );
};

export default Dashboard;
