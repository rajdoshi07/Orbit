import { useState } from "react";
import { DashboardHeader } from "@/components/DashboardHeader";
import { RecurringTransactionsList } from "@/components/RecurringTransactionsList";
import { AddRecurringTransactionDialog } from "@/components/AddRecurringTransactionDialog";
import { Button } from "@/components/ui/button";
import { Plus, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBudgetBook } from "@/contexts/BudgetBookContext";

const RecurringTransactions = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { currentBudgetBook } = useBudgetBook();
  const [showAddDialog, setShowAddDialog] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <div className="animate-fade-in-up">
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

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">Recurring Transactions</h1>
              <p className="text-muted-foreground">
                Manage your automated {currentBudgetBook?.book_type === 'event' ? 'target' : 'income'} and expenses
              </p>
            </div>
            <Button onClick={() => setShowAddDialog(true)} className="w-full md:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Recurring
            </Button>
          </div>

          <RecurringTransactionsList />
        </main>

        {/* Fixed Add Button */}
        <div className="fixed bottom-6 right-4 z-50">
          <Button
            onClick={() => setShowAddDialog(true)}
            size={isMobile ? "icon" : "lg"}
            className={`rounded-full shadow-lg ${isMobile ? 'h-14 w-14' : 'gap-2 shadow-soft px-6'}`}
          >
            <Plus className={`${isMobile ? 'h-6 w-6' : 'h-5 w-5'}`} />
            {!isMobile && <span>Add Recurring Transaction</span>}
          </Button>
        </div>

        <AddRecurringTransactionDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
        />
      </div>
    </div>
  );
};

export default RecurringTransactions;
