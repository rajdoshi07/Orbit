import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Transaction, useDeleteTransaction } from "@/hooks/useTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { toast } from "sonner";
import { attachmentService } from "@/lib/attachmentService";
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
import { TransactionItem } from "./TransactionItem";
import { AttachmentPreview } from "./AttachmentPreview";
import { formatCurrency } from "@/lib/utils";
import { EditTransactionDialog } from "./EditTransactionDialog";

interface IncomeDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  year: string;
  totalIncome: number;
  incomeTransactions: Transaction[]
}

export const IncomeDetailDialog = ({
  open,
  onOpenChange,
  month,
  year,
  totalIncome,
  incomeTransactions
}: IncomeDetailDialogProps) => {
  const { currentBudgetBook } = useBudgetBook();
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const deleteMutation = useDeleteTransaction();

  const handleEditInitiate = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsEditDialogOpen(true);
  };

  const handlePreview = (path: string) => {
    setPreviewPath(path);
    const url = attachmentService.getPublicUrl(path);
    setPreviewUrl(url);
  };

  const closePreview = () => {
    setPreviewPath(null);
    setPreviewUrl(null);
  };

  const handleDelete = async () => {
    const transaction = incomeTransactions.find(t => t.id === deleteId);
    if (!transaction) return;

    deleteMutation.mutate(transaction, {
      onSuccess: () => {
        toast.success("Transaction deleted successfully!");
        setDeleteId(null);
      },
      onError: () => {
        toast.error("Failed to delete transaction");
      },
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-24px)] max-w-lg max-h-[90vh] flex flex-col p-3 md:p-6 rounded-3xl">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-bold tracking-tight">
              {currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'} Details - {month} {year}
            </DialogTitle>
            <p className="text-sm font-black uppercase tracking-widest opacity-60">
              Total {currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}: {formatCurrency(totalIncome)}
            </p>
          </DialogHeader>
          <ScrollArea className="flex-1 min-h-0">
            <div className="space-y-3 p-1">
              {incomeTransactions.map((income) => (
                <TransactionItem
                  key={income.id}
                  transaction={income}
                  onEdit={currentBudgetBook?.status === 'frozen' ? undefined : handleEditInitiate}
                  onDelete={currentBudgetBook?.status === 'frozen' ? undefined : (id) => setDeleteId(id)}
                  onPreview={handlePreview}
                />
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <EditTransactionDialog
        transaction={editingTransaction}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
      />

      <AttachmentPreview
        path={previewPath}
        url={previewUrl}
        onOpenChange={(open) => !open && closePreview()}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="rounded-3xl p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold tracking-tight">Delete Transaction?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground font-medium">
              This action cannot be undone. This will permanently delete the transaction records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 gap-3">
            <AlertDialogCancel className="rounded-xl h-12 px-6 font-bold tracking-tight m-0 bg-muted/50 border-none">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-xl h-12 px-6 font-bold tracking-tight m-0 bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-glow-destructive">
              Delete Forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};