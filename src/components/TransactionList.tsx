import { Trash2, Paperclip, Download, FileIcon } from "lucide-react";
import { useTransactions, useDeleteTransaction, Transaction } from "@/hooks/useTransactions";
import OrbitLogo from "./OrbitLogo";
import { useState } from "react";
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
import { Button } from "./ui/button";
import { attachmentService } from "@/lib/attachmentService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionItem } from "./TransactionItem";
import { EditTransactionDialog } from "./EditTransactionDialog";
import { AttachmentPreview } from "./AttachmentPreview";
import { useBudgetBook } from "@/contexts/BudgetBookContext";

interface TransactionListProps {
  month: number;
  year: number;
  limit?: number;
}

export const TransactionList = ({ month, year, limit }: TransactionListProps) => {
  const { data: transactions = [], isLoading } = useTransactions(month, year);
  const { currentBudgetBook } = useBudgetBook();
  const deleteMutation = useDeleteTransaction();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const handlePreview = (path: string) => {
    setPreviewPath(path);
    const url = attachmentService.getPublicUrl(path);
    setPreviewUrl(url);
  };

  const closePreview = () => {
    setPreviewPath(null);
    setPreviewUrl(null);
  };

  const handleEditInitiate = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsEditDialogOpen(true);
  };

  const displayTransactions = limit ? transactions.slice(0, limit) : transactions;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <OrbitLogo showText={false} size="md" className="opacity-50" />
        <p className="text-sm text-muted-foreground animate-pulse font-black uppercase tracking-widest text-[10px]">Fetching transactions...</p>
      </div>
    );
  }

  if (displayTransactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground bg-muted/10 rounded-3xl border border-dashed border-border/40">
        <p className="font-medium">No transactions found for this period.</p>
      </div>
    );
  }

  const handleDelete = async () => {
    const transaction = transactions.find(t => t.id === deleteId);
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
    <div className="space-y-2">
      {displayTransactions.map((transaction) => (
        <TransactionItem
          key={transaction.id}
          transaction={transaction}
          onEdit={currentBudgetBook?.status === 'frozen' ? undefined : handleEditInitiate}
          onDelete={currentBudgetBook?.status === 'frozen' ? undefined : (id) => setDeleteId(id)}
          onPreview={handlePreview}
        />
      ))}

      <AttachmentPreview
        path={previewPath}
        url={previewUrl}
        onOpenChange={(open) => !open && closePreview()}
      />

      <EditTransactionDialog
        transaction={editingTransaction}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="rounded-3xl p-6">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the transaction.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-3">
            <AlertDialogCancel className="rounded-2xl h-11 px-6 font-bold m-0 border-none bg-muted/50">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-2xl h-11 px-6 font-bold m-0 bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-glow-destructive"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
