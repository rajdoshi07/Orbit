import { useState } from "react";
import { BookOpen } from "lucide-react";
import { CreateBudgetBookDialog } from "./CreateBudgetBookDialog";
import { Button } from "./ui/button";

export const EmptyBudgetBookState = () => {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="w-20 h-20 rounded-xl bg-gradient-primary flex items-center justify-center shadow-soft mx-auto">
          <BookOpen className="h-10 w-10 text-primary-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">No Budget Books Yet</h1>
          <p className="text-muted-foreground">
            Create your first budget book to start managing your finances, or wait for an invite from a family member.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          Create Budget Book
        </Button>
        <CreateBudgetBookDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      </div>
    </div>
  );
};