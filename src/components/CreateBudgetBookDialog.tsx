import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBudgetBooks } from "@/hooks/useBudgetBooks";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { Plus } from "lucide-react";

export const CreateBudgetBookDialog = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const { createBudgetBook, isCreating } = useBudgetBooks();
  const { refreshBudgetBooks } = useBudgetBook();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createBudgetBook(name, {
      onSuccess: () => {
        setName("");
        setOpen(false);
        refreshBudgetBooks();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <Plus className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Budget Book</DialogTitle>
            <DialogDescription>
              Create a new budget book to manage your finances separately.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Budget Book Name</Label>
              <Input
                id="name"
                placeholder="e.g., Personal Budget, Family Budget"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isCreating}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isCreating || !name.trim()}>
              {isCreating ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};