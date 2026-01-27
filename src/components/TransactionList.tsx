import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowDownRight, ArrowUpRight, PiggyBank, Trash2, Paperclip, Eye, Download, FileIcon } from "lucide-react";
import { useTransactions, useDeleteTransaction } from "@/hooks/useTransactions";
import { formatCurrency } from "@/lib/utils";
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

interface TransactionListProps {
  month: number;
  year: number;
  limit?: number;
}

export const TransactionList = ({ month, year, limit }: TransactionListProps) => {
  const { data: transactions = [], isLoading } = useTransactions(month, year);
  const deleteMutation = useDeleteTransaction();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const handlePreview = async (path: string) => {
    setIsPreviewLoading(true);
    setPreviewPath(path);
    try {
      const url = await attachmentService.getSignedUrl(path);
      if (url) {
        setPreviewUrl(url);
      } else {
        toast.error("Failed to generate preview link");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error opening attachment");
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setPreviewPath(null);
    setPreviewUrl(null);
  };

  const displayTransactions = limit ? transactions.slice(0, limit) : transactions;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <OrbitLogo showText={false} size="md" className="opacity-50" />
        <p className="text-sm text-muted-foreground animate-pulse">Fetching transactions...</p>
      </div>
    );
  }

  if (displayTransactions.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No transactions found for this period.
      </div>
    );
  }

  const getTransactionStyle = (type: string) => {
    switch (type) {
      case 'income':
        return { bg: 'bg-success/10', color: 'text-success', prefix: '+' };
      case 'expense':
        return { bg: 'bg-warning/10', color: 'text-warning', prefix: '-' };
      case 'investment':
        return { bg: 'bg-accent/10', color: 'text-accent', prefix: '' };
      default:
        return { bg: 'bg-muted', color: 'text-foreground', prefix: '' };
    }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'income':
        return <ArrowUpRight className="h-4 w-4 md:h-5 md:w-5 text-success" />;
      case 'expense':
        return <ArrowDownRight className="h-4 w-4 md:h-5 md:w-5 text-warning" />;
      case 'investment':
        return <PiggyBank className="h-4 w-4 md:h-5 md:w-5 text-accent" />;
      default:
        return null;
    }
  };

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
    <div className="space-y-2 md:space-y-3">
      {displayTransactions.map((transaction) => {
        const style = getTransactionStyle(transaction.type);

        return (
          <div
            key={transaction.id}
            className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${style.bg}`}>
              {getTransactionIcon(transaction.type)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm md:text-base truncate">
                    {transaction.description || transaction.subcategories?.name || transaction.categories?.name || 'No description'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`text-sm md:text-base font-bold flex-shrink-0 ${style.color}`}>
                    {style.prefix}{formatCurrency(transaction.converted_amount || transaction.amount)}
                  </div>
                  {transaction.attachment_url && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                      onClick={() => handlePreview(transaction.attachment_url!)}
                      disabled={isPreviewLoading}
                    >
                      <Paperclip className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteId(transaction.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-[10px] md:text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {transaction.categories && (
                    <span className="bg-muted px-1.5 py-0.5 rounded-md text-foreground font-medium flex items-center gap-1">
                      {transaction.categories.name}
                    </span>
                  )}
                  {transaction.subcategories && (
                    <span className="bg-secondary/20 px-1.5 py-0.5 rounded-md text-foreground font-medium">
                      {transaction.subcategories.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap font-medium">
                  {transaction.profiles && (
                    <>
                      <div className="flex items-center gap-1">
                        <Avatar className="h-3.5 w-3.5">
                          <AvatarFallback className="text-[8px]">
                            {transaction.profiles.full_name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate max-w-[60px] md:max-w-none">
                          {transaction.profiles.full_name.split(' ')[0]}
                        </span>
                      </div>
                      <span>•</span>
                    </>
                  )}
                  <span>
                    {new Date(transaction.transaction_date).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: 'numeric',
                      hour12: true
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}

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
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!previewPath} onOpenChange={(open) => !open && closePreview()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Paperclip className="h-5 w-5" />
              Attachment Preview
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col items-center justify-center min-h-[200px]">
            {isPreviewLoading ? (
              <div className="flex flex-col items-center gap-2">
                <OrbitLogo showText={false} size="md" className="animate-pulse" />
                <p className="text-sm text-muted-foreground">Loading attachment...</p>
              </div>
            ) : previewUrl ? (
              <div className="w-full space-y-4">
                {previewPath?.match(/\.(jpg|jpeg|png|webp|gif)$/i) ? (
                  <div className="relative rounded-lg border overflow-hidden bg-muted flex items-center justify-center max-h-[60vh]">
                    <img
                      src={previewUrl}
                      alt="Attachment"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                ) : previewPath?.match(/\.pdf$/i) ? (
                  <div className="w-full aspect-[1/1.4] rounded-lg border overflow-hidden bg-muted">
                    <iframe
                      src={previewUrl}
                      className="w-full h-full border-none"
                      title="PDF Preview"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 gap-4 rounded-lg border bg-muted/30">
                    <FileIcon className="h-16 w-16 text-muted-foreground" />
                    <p className="text-sm font-medium">{previewPath?.split('/').pop()}</p>
                    <p className="text-xs text-muted-foreground text-center px-8">
                      This file format cannot be previewed directly in the app.
                    </p>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={closePreview}>
                    Close
                  </Button>
                  <Button asChild>
                    <a href={previewUrl} target="_blank" rel="noopener noreferrer" download>
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </a>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-destructive font-medium">Failed to load preview.</p>
                <Button variant="link" onClick={closePreview}>Dismiss</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
