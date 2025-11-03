import { useState } from "react";
import { DashboardHeader } from "@/components/DashboardHeader";
import { RecurringTransactionsList } from "@/components/RecurringTransactionsList";
import { AddRecurringTransactionDialog } from "@/components/AddRecurringTransactionDialog";
import { Button } from "@/components/ui/button";
import { Plus, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RecurringTransactions = () => {
  const navigate = useNavigate();
  const [showAddDialog, setShowAddDialog] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <DashboardHeader />
      
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <Button
          variant="ghost"
          onClick={() => navigate("/dashboard")}
          className="mb-4 gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
        
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Recurring Transactions</h1>
            <p className="text-muted-foreground">
              Manage your automated income and expenses
            </p>
          </div>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Recurring
          </Button>
        </div>

        <RecurringTransactionsList />
      </main>

      <AddRecurringTransactionDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
      />
    </div>
  );
};

export default RecurringTransactions;
