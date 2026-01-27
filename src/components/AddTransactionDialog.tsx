import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { SUPPORTED_CURRENCIES, convertToINR } from "@/lib/currencyConverter";
import { formatCurrency } from "@/lib/utils";
import { useCategories, useSubcategories } from "@/hooks/useCategories";
import { useAddTransaction, TransactionType } from "@/hooks/useTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { Paperclip, Camera, X, FileIcon, Loader2 } from "lucide-react";
import { attachmentService } from "@/lib/attachmentService";
import { useRef } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AddTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AddTransactionDialog = ({ open, onOpenChange }: AddTransactionDialogProps) => {
  const { currentBudgetBook } = useBudgetBook();
  const [type, setType] = useState<TransactionType>("expense");
  const [currency, setCurrency] = useState("INR");
  const [isConverting, setIsConverting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");

  const [attachment, setAttachment] = useState<{ blob: Blob; fileName: string; previewUrl: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: categories = [] } = useCategories();
  const { data: subcategories = [] } = useSubcategories(selectedCategory);
  const addTransaction = useAddTransaction();

  // Filter categories by type
  const filteredCategories = categories.filter(cat => cat.type === type);

  // Reset selections when type changes
  useEffect(() => {
    setSelectedCategory("");
    setSelectedSubcategory("");
  }, [type]);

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

  const removeAttachment = () => {
    if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCategory) {
      toast.error("Please select a category");
      return;
    }

    setIsConverting(true);

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const amount = parseFloat(formData.get("amount") as string);
      const date = formData.get("date") as string;
      const time = formData.get("time") as string;

      // Convert to INR if needed
      const amountInINR = currency !== "INR" ? await convertToINR(amount, currency) : amount;

      // Combine date and time
      const transactionDate = new Date(`${date}T${time}`).toISOString();

      let attachment_url = undefined;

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

      await addTransaction.mutateAsync({
        type,
        amount,
        currency,
        converted_amount: currency !== "INR" ? amountInINR : undefined,
        category_id: selectedCategory || undefined,
        subcategory_id: selectedSubcategory || undefined,
        description: formData.get("description") as string,
        transaction_date: transactionDate,
        attachment_url,
      });

      const typeLabel = type === "income"
        ? (currentBudgetBook?.book_type === 'event' ? "Target" : "Income")
        : type === "expense" ? "Expense" : "Investment";
      toast.success(
        `${typeLabel} added successfully!${currency !== "INR" ? ` (Converted to ${formatCurrency(amountInINR)})` : ""
        }`
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add transaction");
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Transaction</DialogTitle>
        </DialogHeader>

        <Tabs value={type} onValueChange={(v) => setType(v as TransactionType)}>
          <TabsList className={`grid w-full ${currentBudgetBook?.book_type === 'event' ? 'grid-cols-2' : 'grid-cols-3'} mb-4`}>
            <TabsTrigger value="expense">Expense</TabsTrigger>
            <TabsTrigger value="income">{currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}</TabsTrigger>
            {currentBudgetBook?.book_type !== 'event' && (
              <TabsTrigger value="investment">Investment</TabsTrigger>
            )}
          </TabsList>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_CURRENCIES.map((curr) => (
                    <SelectItem key={curr.code} value={curr.code}>
                      {curr.symbol} {curr.name} ({curr.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <div className="flex gap-2">
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  required
                  className="flex-1"
                />
                <div className="flex items-center px-3 bg-muted rounded-md text-sm font-medium">
                  {SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.symbol}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category" className="flex items-center gap-1">
                Category <span className="text-destructive">*</span>
              </Label>
              <Select
                name="category"
                required
                value={selectedCategory}
                onValueChange={(value) => {
                  setSelectedCategory(value);
                  setSelectedSubcategory(""); // Reset subcategory when category changes
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {filteredCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Subcategory - shown only if category has subcategories */}
            {selectedCategory && subcategories.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="subcategory">Subcategory (Optional)</Label>
                <Select
                  name="subcategory"
                  value={selectedSubcategory}
                  onValueChange={setSelectedSubcategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subcategory" />
                  </SelectTrigger>
                  <SelectContent>
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                name="description"
                placeholder="What was this for?"
              //required
              />
            </div>

            <div className="space-y-2">
              <Label>Attachment (Optional)</Label>
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      disabled={isUploading || !!attachment}
                    >
                      <Paperclip className="h-4 w-4" />
                      {attachment ? "Change" : "Attach"}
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

                {isUploading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              </div>

              {attachment && (
                <div className="mt-2 relative group p-2 border rounded-md flex items-center gap-3 bg-muted/30">
                  {attachment.blob.type.startsWith('image/') ? (
                    <div className="h-10 w-10 rounded border overflow-hidden flex-shrink-0">
                      <img src={attachment.previewUrl} alt="preview" className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded border flex items-center justify-center bg-muted flex-shrink-0">
                      <FileIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{attachment.fileName}</p>
                    <p className="text-[10px] text-muted-foreground">{(attachment.blob.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 rounded-full"
                    onClick={removeAttachment}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toLocaleDateString('en-CA')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="time">Time</Label>
                <Input
                  id="time"
                  name="time"
                  type="time"
                  required
                  defaultValue={new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isConverting}>
              {isConverting ? "Converting..." : `Add ${type === "income" ? "Income" : type === "expense" ? "Expense" : "Investment"}`}
            </Button>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
