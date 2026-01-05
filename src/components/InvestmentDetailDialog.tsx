import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PiggyBank, Pencil, Trash2, Save, X } from "lucide-react";
import { Transaction, useUpdateTransaction, useDeleteTransaction } from "@/hooks/useTransactions";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface InvestmentDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  year: string;
  totalInvestment: number;
  investmentTransactions: Transaction[];
}

export const InvestmentDetailDialog = ({
  open,
  onOpenChange,
  month,
  year,
  totalInvestment,
  investmentTransactions,
}: InvestmentDetailDialogProps) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();

  const handleEdit = (transaction: Transaction) => {
    setEditingId(transaction.id);
    setEditAmount(transaction.amount.toString());
    setEditDescription(transaction.description || "");
  };

  const handleSave = async (id: string) => {
    const amount = parseFloat(editAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    updateMutation.mutate(
      {
        id,
        amount,
        description: editDescription,
      },
      {
        onSuccess: () => {
          toast.success("Transaction updated successfully!");
          setEditingId(null);
        },
        onError: () => {
          toast.error("Failed to update transaction");
        },
      }
    );
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Transaction deleted successfully!");
        setDeleteId(null);
      },
      onError: () => {
        toast.error("Failed to delete transaction");
      },
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditAmount("");
    setEditDescription("");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>
              Investment Details - {month} {year}
            </DialogTitle>
            <p className="text-sm text-muted-foreground">
              Total Investments: ₹{totalInvestment}
            </p>
          </DialogHeader>
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-3">
              {investmentTransactions.map((investment) => (
                <div
                  key={investment.id}
                  className="flex items-start gap-4 p-4 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-accent/10">
                    <PiggyBank className="h-5 w-5 text-accent" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {editingId === investment.id ? (
                      <div className="space-y-3">
                        <Input
                          type="number"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          placeholder="Amount"
                          className="w-full"
                        />
                        <Input
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Description"
                          className="w-full"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSave(investment.id)}
                            disabled={updateMutation.isPending}
                          >
                            <Save className="h-4 w-4 mr-1" />
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCancel}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-base truncate">
                              {investment.description}
                            </p>
                            <div className="flex gap-1 mt-1">
                              <Badge variant="outline" className="text-xs w-fit">
                                {investment.categories?.name}
                              </Badge>
                              {investment.subcategories && (
                                <Badge variant="secondary" className="text-xs w-fit">
                                  {investment.subcategories.name}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-lg font-bold text-accent flex-shrink-0">
                              ₹{investment.amount}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(investment)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDeleteId(investment.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>{investment.profiles?.full_name}</span>
                          <span>•</span>
                          <span>{new Date(investment.transaction_date).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{new Date(investment.transaction_date).toLocaleTimeString()}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the transaction.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
