import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { SUPPORTED_CURRENCIES, convertToINR } from "@/lib/currencyConverter";
import { formatCurrency } from "@/lib/utils";
import { useCategories, useSubcategories } from "@/hooks/useCategories";
import { useAddRecurringTransaction } from "@/hooks/useRecurringTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";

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
        `Recurring ${typeLabel} scheduled successfully!${currency !== "INR" ? ` (Will be converted to ${formatCurrency(amountInINR)})` : ""
        }`
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to schedule recurring transaction");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schedule Recurring Transaction</DialogTitle>
        </DialogHeader>

        <Tabs value={type} onValueChange={(v) => setType(v as "income" | "expense")}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="expense">Expense</TabsTrigger>
            <TabsTrigger value="income">{currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}</TabsTrigger>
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
                  setSelectedSubcategory("");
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
                placeholder="What is this for?"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="frequency">Frequency</Label>
              <Select value={frequency} onValueChange={setFrequency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_date">Start Date</Label>
                <Input
                  id="start_date"
                  name="start_date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="time">Time</Label>
                <Input
                  id="time"
                  name="time"
                  type="time"
                  required
                  defaultValue="00:00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">End Date (Optional)</Label>
              <Input
                id="end_date"
                name="end_date"
                type="date"
                placeholder="Leave empty for no end date"
              />
              <p className="text-xs text-muted-foreground">Leave empty if this should continue indefinitely</p>
            </div>

            <Button type="submit" className="w-full">
              Schedule {type === "income" ? "Income" : "Expense"}
            </Button>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};