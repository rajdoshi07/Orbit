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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Layout, Plane } from "lucide-react";

interface CreateBudgetBookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateBudgetBookDialog = ({ open, onOpenChange }: CreateBudgetBookDialogProps) => {
  const [name, setName] = useState("");
  const [bookType, setBookType] = useState<'standard' | 'event'>('standard');
  const { createBudgetBook, isCreating } = useBudgetBooks();
  const { refreshBudgetBooks } = useBudgetBook();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createBudgetBook({ name, book_type: bookType }, {
      onSuccess: () => {
        setName("");
        setBookType('standard');
        onOpenChange(false);
        refreshBudgetBooks();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Budget Book</DialogTitle>
            <DialogDescription>
              Choose the type of budget book that fits your needs.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Budget Book Name</Label>
              <Input
                id="name"
                placeholder={bookType === 'standard' ? "e.g., Personal Budget, Family Budget" : "e.g., Paris Trip, Birthday Party"}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isCreating}
                required
              />
            </div>

            <div className="grid gap-3">
              <Label>Management Style</Label>
              <Tabs value={bookType} onValueChange={(v) => setBookType(v as 'standard' | 'event')} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="standard" className="gap-2">
                    <Layout className="h-4 w-4" /> Standard
                  </TabsTrigger>
                  <TabsTrigger value="event" className="gap-2">
                    <Plane className="h-4 w-4" /> Travel/Event
                  </TabsTrigger>
                </TabsList>
                <div className="mt-3 text-xs text-muted-foreground px-1 italic">
                  {bookType === 'standard' ?
                    "Focuses on month-over-month daily expense management." :
                    "Focuses on a combined total for a specific journey or event (no monthly reset)."}
                </div>
              </Tabs>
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