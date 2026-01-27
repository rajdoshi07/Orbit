import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { SUPPORTED_CURRENCIES, convertToINR } from "@/lib/currencyConverter";
import { formatCurrency, cn } from "@/lib/utils";
import { useCategories, useSubcategories } from "@/hooks/useCategories";
import { useAddTransaction, TransactionType } from "@/hooks/useTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { Paperclip, Camera, X, FileIcon, Loader2, Plus } from "lucide-react";
import { attachmentService } from "@/lib/attachmentService";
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

  const filteredCategories = categories.filter(cat => cat.type === type);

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
      const dateValue = formData.get("date") as string;
      const timeValue = formData.get("time") as string;

      const amountInINR = currency !== "INR" ? await convertToINR(amount, currency) : amount;
      const transactionDate = new Date(`${dateValue}T${timeValue}`).toISOString();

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
        `${typeLabel} added successfully!${currency !== "INR" ? ` (Converted to ${formatCurrency(amountInINR)})` : ""}`
      );
      onOpenChange(false);
      // Reset form
      setType("expense");
      setCurrency("INR");
      setAttachment(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add transaction");
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md w-[calc(100vw-24px)] rounded-[2.5rem] p-6 shadow-2xl bg-background/95 backdrop-blur-xl border-border/40">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-soft">
              <Plus className="h-6 w-6" />
            </div>
            Add Transaction
          </DialogTitle>
        </DialogHeader>

        <Tabs value={type} onValueChange={(v) => setType(v as TransactionType)} className="w-full">
          <TabsList className={cn(
            "grid w-full p-1 h-14 bg-muted/20 border border-border/40 rounded-3xl mb-6",
            currentBudgetBook?.book_type === 'event' ? 'grid-cols-2' : 'grid-cols-3'
          )}>
            <TabsTrigger
              value="expense"
              className="rounded-2xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-background data-[state=active]:shadow-soft data-[state=active]:text-primary transition-all h-full"
            >
              Expense
            </TabsTrigger>
            <TabsTrigger
              value="income"
              className="rounded-2xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-background data-[state=active]:shadow-soft data-[state=active]:text-primary transition-all h-full"
            >
              {currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}
            </TabsTrigger>
            {currentBudgetBook?.book_type !== 'event' && (
              <TabsTrigger
                value="investment"
                className="rounded-2xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-background data-[state=active]:shadow-soft data-[state=active]:text-primary transition-all h-full"
              >
                Investment
              </TabsTrigger>
            )}
          </TabsList>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="currency" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="h-12 bg-muted/20 border-border/40 rounded-2xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border/40">
                  {SUPPORTED_CURRENCIES.map((curr) => (
                    <SelectItem key={curr.code} value={curr.code} className="rounded-xl m-1">
                      {curr.symbol} {curr.name} ({curr.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Amount</Label>
              <div className="flex gap-2">
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  required
                  className="h-12 text-lg font-black bg-muted/20 border-border/40 focus:border-primary/50 transition-all rounded-2xl flex-1"
                />
                <div className="flex items-center px-4 bg-primary/10 text-primary rounded-2xl text-base font-black border border-primary/20 shadow-soft">
                  {SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.symbol}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">
                Category <span className="text-destructive">*</span>
              </Label>
              <Select
                name="category"
                required
                value={selectedCategory}
                onValueChange={(value) => {
                  setSelectedCategory(value);
                  setSelectedSubcategory("");
                }}
              >
                <SelectTrigger className="h-12 bg-muted/20 border-border/40 rounded-2xl text-left">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border/40">
                  {filteredCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id} className="rounded-xl m-1">
                      <span className="flex items-center gap-2">
                        <span className="text-lg">{cat.icon}</span>
                        <span>{cat.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedCategory && subcategories.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="subcategory" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Subcategory (Optional)</Label>
                <Select
                  name="subcategory"
                  value={selectedSubcategory}
                  onValueChange={setSelectedSubcategory}
                >
                  <SelectTrigger className="h-12 bg-muted/20 border-border/40 rounded-2xl">
                    <SelectValue placeholder="Select subcategory" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-border/40">
                    {subcategories.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id} className="rounded-xl m-1">
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="description" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Description</Label>
              <Input
                id="description"
                name="description"
                placeholder="What was this for?"
                className="h-12 bg-muted/20 border-border/40 rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Attachment (Optional)</Label>
              <div className="flex items-center gap-2">
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-11 px-5 gap-2 border-dashed border-2 hover:border-primary/40 hover:bg-primary/5 transition-all rounded-2xl font-black uppercase tracking-widest text-[9px]"
                      disabled={isUploading || !!attachment}
                    >
                      <Paperclip className="h-4 w-4" />
                      {attachment ? "Change Media" : "Add Media"}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="rounded-2xl border-border/40 p-1">
                    <DropdownMenuItem className="rounded-xl cursor-pointer py-2.5" onClick={() => fileInputRef.current?.click()}>
                      <FileIcon className="h-4 w-4 mr-2" />
                      Choose File
                    </DropdownMenuItem>
                    <DropdownMenuItem className="rounded-xl cursor-pointer py-2.5" onClick={handleTakePhoto}>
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

                {isUploading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
              </div>

              {attachment && (
                <div className="mt-3 relative group p-3 border border-border/40 rounded-[1.5rem] flex items-center gap-3 bg-muted/10 animate-in zoom-in-95 transition-all shadow-soft">
                  {attachment.blob.type.startsWith('image/') ? (
                    <div className="h-12 w-12 rounded-xl border border-border/40 overflow-hidden flex-shrink-0 shadow-soft">
                      <img src={attachment.previewUrl} alt="preview" className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="h-12 w-12 rounded-xl border border-border/40 flex items-center justify-center bg-muted flex-shrink-0">
                      <FileIcon className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-black uppercase tracking-tight truncate opacity-80">{attachment.fileName}</p>
                    <p className="text-[9px] text-muted-foreground font-black uppercase tracking-[0.2em] leading-none mt-1">{(attachment.blob.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full hover:bg-destructive hover:text-white transition-colors"
                    onClick={removeAttachment}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="space-y-2">
                <Label htmlFor="date" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Date</Label>
                <Input
                  id="date"
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toLocaleDateString('en-CA')}
                  className="h-12 bg-muted/20 border-border/40 rounded-2xl font-black text-xs"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="time" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Time</Label>
                <Input
                  id="time"
                  name="time"
                  type="time"
                  required
                  defaultValue={new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  className="h-12 bg-muted/20 border-border/40 rounded-2xl font-black text-xs"
                />
              </div>
            </div>

            <Button type="submit" className="w-full h-14 text-base font-black uppercase tracking-[0.2em] rounded-[1.5rem] shadow-glow transition-all active:scale-[0.98] mt-4" disabled={isConverting}>
              {isConverting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Syncing...
                </span>
              ) : (
                <>Add {type === "income" ? (currentBudgetBook?.book_type === 'event' ? "Target" : "Income") : type === "expense" ? "Expense" : "Investment"}</>
              )}
            </Button>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
