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
import { ArrowUpRight, Pencil, Trash2, Save, X, Paperclip, Camera, FileIcon, Loader2 } from "lucide-react";
import { Transaction, useUpdateTransaction, useDeleteTransaction } from "@/hooks/useTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { toast } from "sonner";
import { attachmentService } from "@/lib/attachmentService";
import { useRef } from "react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatCurrency } from "@/lib/utils";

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [attachment, setAttachment] = useState<{ blob: Blob; fileName: string; previewUrl: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [existingAttachmentUrl, setExistingAttachmentUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();

  const handleEdit = (transaction: Transaction) => {
    setEditingId(transaction.id);
    setEditAmount(transaction.amount.toString());
    setEditDescription(transaction.description || "");
    setExistingAttachmentUrl(transaction.attachment_url);
    setAttachment(null);
  };

  const handleTakePhoto = async () => {
    const result = await attachmentService.takePhoto();
    if (result) {
      if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
      const previewUrl = URL.createObjectURL(result.blob);
      setAttachment({ ...result, previewUrl });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size exceeds 5MB limit");
        return;
      }
      if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
      const previewUrl = URL.createObjectURL(file);
      setAttachment({ blob: file, fileName: file.name, previewUrl });
    }
  };

  const removeNewAttachment = () => {
    if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment(null);
  };

  const removeExistingAttachment = () => {
    setExistingAttachmentUrl(null);
  };

  const handleSave = async (id: string) => {
    const amount = parseFloat(editAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    let attachment_url = existingAttachmentUrl;

    if (attachment && currentBudgetBook) {
      setIsUploading(true);
      const result = await attachmentService.uploadFile(
        attachment.blob,
        currentBudgetBook.id,
        attachment.fileName
      );
      if (result) {
        attachment_url = result.path;
      }
      setIsUploading(false);
    }

    updateMutation.mutate(
      {
        id,
        amount,
        description: editDescription,
        attachment_url,
      },
      {
        onSuccess: () => {
          toast.success("Transaction updated successfully!");
          setEditingId(null);
          setAttachment(null);
        },
        onError: () => {
          toast.error("Failed to update transaction");
        },
      }
    );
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

  const handleCancel = () => {
    setEditingId(null);
    setEditAmount("");
    setEditDescription("");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-24px)] max-w-lg max-h-[90vh] flex flex-col p-3 md:p-6 rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'} Details - {month} {year}
            </DialogTitle>
            <p className="text-sm text-muted-foreground">
              Total {currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}: {formatCurrency(totalIncome)}
            </p>
          </DialogHeader>
          <ScrollArea className="flex-1 min-h-0 h-[50vh]">
            <div className="space-y-3 p-1">
              {incomeTransactions.map((income) => (
                <div
                  key={income.id}
                  className="flex items-start gap-3 p-3 rounded-xl border bg-card hover:bg-accent/5 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-success/10">
                    <ArrowUpRight className="h-5 w-5 text-success" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {editingId === income.id ? (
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

                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="gap-1 h-8 text-xs"
                                  disabled={isUploading}
                                >
                                  <Paperclip className="h-3 w-3" />
                                  {attachment || existingAttachmentUrl ? "Change" : "Attach"}
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start">
                                <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                                  <FileIcon className="h-4 w-4 mr-2" />
                                  Choose File
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={handleTakePhoto}>
                                  <Camera className="h-4 w-4 mr-2" />
                                  Take Photo
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <input
                              type="file"
                              ref={fileInputRef}
                              className="hidden"
                              onChange={handleFileSelect}
                              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                            />
                            {isUploading && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                          </div>

                          {(attachment || existingAttachmentUrl) && (
                            <div className="mt-1 relative group p-2 border rounded-md flex items-center gap-2 bg-muted/30">
                              {attachment ? (
                                <>
                                  {attachment.blob.type.startsWith('image/') ? (
                                    <div className="h-8 w-8 rounded border overflow-hidden flex-shrink-0">
                                      <img src={attachment.previewUrl} alt="preview" className="h-full w-full object-cover" />
                                    </div>
                                  ) : (
                                    <div className="h-8 w-8 rounded border flex items-center justify-center bg-muted flex-shrink-0">
                                      <FileIcon className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-medium truncate">{attachment.fileName}</p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5 rounded-full"
                                    onClick={removeNewAttachment}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <div className="h-8 w-8 rounded border flex items-center justify-center bg-muted flex-shrink-0">
                                    <Paperclip className="h-4 w-4 text-primary" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-medium truncate">Existing Attachment</p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5 rounded-full text-destructive"
                                    onClick={removeExistingAttachment}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSave(income.id)}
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
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <p className="font-semibold text-sm md:text-base truncate flex-1">
                            {income.description || income.categories?.name || 'Income'}
                          </p>
                          <div className="text-sm md:text-base font-bold text-success flex-shrink-0 flex items-center gap-2">
                            {income.attachment_url && <Paperclip className="h-3.5 w-3.5 opacity-50" />}
                            +{formatCurrency(income.amount)}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 text-[10px] md:text-xs text-muted-foreground">
                          <div className="flex items-center justify-between w-full">
                            <Badge variant="outline" className="text-[10px] h-4">
                              {income.categories?.name}
                            </Badge>
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0"
                                onClick={() => handleEdit(income)}
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 text-destructive"
                                onClick={() => setDeleteId(income.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 font-medium">
                            <span className="truncate max-w-[100px]">{income.profiles?.full_name}</span>
                            <span>•</span>
                            <span>{new Date(income.transaction_date).toLocaleDateString()}</span>
                          </div>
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