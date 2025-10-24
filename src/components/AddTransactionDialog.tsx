import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { toast } from "sonner";
import { SUPPORTED_CURRENCIES, convertToINR } from "@/lib/currencyConverter";

interface AddTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Mock categories with subcategories - will be replaced with real data
const expenseCategories = [
  { 
    value: "food", 
    label: "Food & Dining",
    subcategories: [
      { value: "groceries", label: "Groceries" },
      { value: "restaurants", label: "Restaurants" },
      { value: "cafes", label: "Cafes" },
    ]
  },
  { 
    value: "transport", 
    label: "Transportation",
    subcategories: [
      { value: "fuel", label: "Fuel" },
      { value: "public", label: "Public Transport" },
      { value: "taxi", label: "Taxi/Ride Share" },
    ]
  },
  { 
    value: "utilities", 
    label: "Utilities",
    subcategories: [
      { value: "electricity", label: "Electricity" },
      { value: "water", label: "Water" },
      { value: "internet", label: "Internet" },
    ]
  },
  { value: "entertainment", label: "Entertainment", subcategories: [] },
  { value: "healthcare", label: "Healthcare", subcategories: [] },
  { value: "other", label: "Other", subcategories: [] },
];

const incomeCategories = [
  { value: "salary", label: "Salary", subcategories: [] },
  { value: "freelance", label: "Freelance", subcategories: [] },
  { value: "investment", label: "Investment", subcategories: [] },
  { value: "other", label: "Other", subcategories: [] },
];

export const AddTransactionDialog = ({ open, onOpenChange }: AddTransactionDialogProps) => {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [currency, setCurrency] = useState("INR");
  const [isConverting, setIsConverting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConverting(true);

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const amount = parseFloat(formData.get("amount") as string);
      
      // Convert to INR if needed
      const amountInINR = await convertToINR(amount, currency);
      
      console.log("Transaction saved:", {
        type,
        originalAmount: amount,
        originalCurrency: currency,
        amountInINR,
        category: formData.get("category"),
        description: formData.get("description"),
        date: formData.get("date"),
      });

      toast.success(
        `${type === "income" ? "Income" : "Expense"} added successfully!${
          currency !== "INR" ? ` (Converted to ₹${amountInINR.toFixed(2)})` : ""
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

        <Tabs value={type} onValueChange={(v) => setType(v as "income" | "expense")}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="expense">Expense</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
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
              <Label htmlFor="category">Category</Label>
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
                  {(type === "expense" ? expenseCategories : incomeCategories).map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Subcategory - shown only if category has subcategories */}
            {selectedCategory && 
              (type === "expense" ? expenseCategories : incomeCategories)
                .find((cat) => cat.value === selectedCategory)
                ?.subcategories.length > 0 && (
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
                    {(type === "expense" ? expenseCategories : incomeCategories)
                      .find((cat) => cat.value === selectedCategory)
                      ?.subcategories.map((sub) => (
                        <SelectItem key={sub.value} value={sub.value}>
                          {sub.label}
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
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  name="date"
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

            <Button type="submit" className="w-full" disabled={isConverting}>
              {isConverting ? "Converting..." : `Add ${type === "income" ? "Income" : "Expense"}`}
            </Button>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
