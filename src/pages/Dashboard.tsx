import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, TrendingUp, TrendingDown, Wallet, Users, FolderTree } from "lucide-react";
import { useState } from "react";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { TransactionList } from "@/components/TransactionList";
import { DashboardHeader } from "@/components/DashboardHeader";
import { CategoryManagementDialog } from "@/components/CategoryManagementDialog";

const Dashboard = () => {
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
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <DashboardHeader />

      <div className="container mx-auto px-4 py-8">
        {/* Stats Overview */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Total Balance</span>
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="text-3xl font-bold text-primary">₹{stats.balance}</div>
          </Card>

          <Card className="p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Income</span>
              <TrendingUp className="h-5 w-5 text-success" />
            </div>
            <div className="text-3xl font-bold text-success">₹{stats.totalIncome}</div>
          </Card>

          <Card className="p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Expenses</span>
              <TrendingDown className="h-5 w-5 text-warning" />
            </div>
            <div className="text-3xl font-bold text-warning">₹{stats.totalExpenses}</div>
          </Card>

          <Card className="p-6 shadow-soft hover:shadow-medium transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Family Members</span>
              <Users className="h-5 w-5 text-accent" />
            </div>
            <div className="text-3xl font-bold">{stats.members}</div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-4 mb-8">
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
        </div>

        {/* Recent Transactions */}
        <Card className="p-6 shadow-medium">
          <h2 className="text-2xl font-bold mb-6">Recent Transactions</h2>
          <TransactionList />
        </Card>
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
