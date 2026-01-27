import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { SUPPORTED_CURRENCIES, convertToINR } from "@/lib/currencyConverter";
import { formatCurrency, cn } from "@/lib/utils";
import { useCategories, useSubcategories } from "@/hooks/useCategories";
import { useAddRecurringTransaction } from "@/hooks/useRecurringTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { CalendarClock, Loader2 } from "lucide-react";

interface AddRecurringTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AddRecurringTransactionDialog = ({ open, onOpenChange }: AddRecurringTransactionDialogProps) => {
  const { currentBudgetBook } = useBudgetBook();
  const [type, setType] = useState<"income" | "expense">("expense");
  const [currency, setCurrency] = useState("INR");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: categories = [] } = useCategories();
  const { data: subcategories = [] } = useSubcategories(selectedCategory);
  const addRecurringTransaction = useAddRecurringTransaction();

  const filteredCategories = categories.filter(cat => cat.type === type);

  useEffect(() => {
    setSelectedCategory("");
    setSelectedSubcategory("");
  }, [type]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCategory) {
      toast.error("Please select a category");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const amount = parseFloat(formData.get("amount") as string);
      const startDate = formData.get("start_date") as string;
      const time = formData.get("time") as string;
      const endDate = formData.get("end_date") as string;

      // Convert to INR if needed
      const amountInINR = currency !== "INR" ? await convertToINR(amount, currency) : amount;

      // Calculate next execution date
      const nextExecutionDate = new Date(`${startDate}T${time}`);

      await addRecurringTransaction.mutateAsync({
        type,
        amount,
        currency,
        category_id: selectedCategory || undefined,
        subcategory_id: selectedSubcategory || undefined,
        description: formData.get("description") as string,
        frequency,
        start_date: new Date(`${startDate}T${time}`).toISOString(),
        end_date: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined,
        next_execution_at: nextExecutionDate.toISOString(),
        is_active: true,
      });

      const typeLabel = type === "income"
        ? (currentBudgetBook?.book_type === 'event' ? "target" : "income")
        : "expense";
      toast.success(
        `Recurring ${typeLabel} scheduled successfully!${currency !== "INR" ? ` (Will be converted to ${formatCurrency(amountInINR)})` : ""}`
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to schedule recurring transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md w-[calc(100vw-24px)] rounded-[2.5rem] p-6 shadow-2xl bg-background/95 backdrop-blur-xl border-border/40 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3 text-left">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-soft flex-shrink-0">
              <CalendarClock className="h-6 w-6" />
            </div>
            Schedule Recurring
          </DialogTitle>
        </DialogHeader>

        <Tabs value={type} onValueChange={(v) => setType(v as "income" | "expense")} className="w-full">
          <TabsList className="grid w-full h-14 p-1 bg-muted/20 border border-border/40 rounded-3xl mb-6 grid-cols-2">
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
                placeholder="What is this for?"
                required
                className="h-12 bg-muted/20 border-border/40 rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="frequency" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Frequency</Label>
              <Select value={frequency} onValueChange={setFrequency}>
                <SelectTrigger className="h-12 bg-muted/20 border-border/40 rounded-2xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border/40">
                  <SelectItem value="daily" className="rounded-xl m-1">Daily</SelectItem>
                  <SelectItem value="weekly" className="rounded-xl m-1">Weekly</SelectItem>
                  <SelectItem value="monthly" className="rounded-xl m-1">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_date" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">Start Date</Label>
                <Input
                  id="start_date"
                  name="start_date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().split('T')[0]}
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
                  defaultValue="00:00"
                  className="h-12 bg-muted/20 border-border/40 rounded-2xl font-black text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date" className="text-xs font-black uppercase tracking-widest opacity-60 ml-1">End Date (Optional)</Label>
              <Input
                id="end_date"
                name="end_date"
                type="date"
                placeholder="Leave empty for no end date"
                className="h-12 bg-muted/20 border-border/40 rounded-2xl font-black text-xs"
              />
              <p className="text-[10px] text-muted-foreground font-black uppercase tracking-tight opacity-40 leading-relaxed ml-1">Leave empty for indefinite schedule</p>
            </div>

            <Button type="submit" className="w-full h-14 text-base font-black uppercase tracking-[0.2em] rounded-[1.5rem] shadow-glow transition-all active:scale-[0.98] mt-4" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Syncing...
                </span>
              ) : (
                <>Schedule {type === "income" ? (currentBudgetBook?.book_type === 'event' ? "Target" : "Income") : "Expense"}</>
              )}
            </Button>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};