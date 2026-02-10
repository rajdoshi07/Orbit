import { useState, useMemo, useEffect } from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, X, Search, Calendar, Download, Paperclip, FileIcon } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Transaction, useTransactions, useDeleteTransaction } from '@/hooks/useTransactions';
import { useBudgetBook } from '@/contexts/BudgetBookContext';
import { useCategories, useSubcategories } from '@/hooks/useCategories';
import { toast } from 'sonner';
import { attachmentService } from '@/lib/attachmentService';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EditTransactionDialog } from '@/components/EditTransactionDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import OrbitLogo from '@/components/OrbitLogo';
import { TransactionItem } from '@/components/TransactionItem';
import { AttachmentPreview } from '@/components/AttachmentPreview';

const Transactions = () => {
  const navigate = useNavigate();
  const { currentBudgetBook } = useBudgetBook();
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth().toString());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear().toString());

  // Filter states
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterSubCategory, setFilterSubCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const deleteMutation = useDeleteTransaction();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const months = [
    { value: '0', label: 'January' },
    { value: '1', label: 'February' },
    { value: '2', label: 'March' },
    { value: '3', label: 'April' },
    { value: '4', label: 'May' },
    { value: '5', label: 'June' },
    { value: '6', label: 'July' },
    { value: '7', label: 'August' },
    { value: '8', label: 'September' },
    { value: '9', label: 'October' },
    { value: '10', label: 'November' },
    { value: '11', label: 'December' },
  ];

  const years = Array.from({ length: 4 }, (_, i) => {
    const year = currentDate.getFullYear() - i;
    return { value: year.toString(), label: year.toString() };
  });

  const { data: transactions = [], isLoading } = useTransactions(
    parseInt(selectedMonth),
    parseInt(selectedYear)
  );

  // Fetch highlighted transaction if it exists but might be in a different month
  const { data: highlightedTransaction } = useQuery({
    queryKey: ['transaction', highlightId],
    queryFn: async () => {
      if (!highlightId) return null;
      const { data, error } = await supabase
        .from('transactions' as any)
        .select('*, categories(*), subcategories(*), profiles(*)')
        .eq('id', highlightId)
        .single();
      if (error) throw error;
      return data as any as Transaction;
    },
    enabled: !!highlightId,
  });

  // Auto-switch month/year if highlighted transaction is in a different period
  useEffect(() => {
    if (highlightedTransaction) {
      const date = new Date(highlightedTransaction.transaction_date);
      const m = date.getMonth().toString();
      const y = date.getFullYear().toString();

      if (m !== selectedMonth || y !== selectedYear) {
        setSelectedMonth(m);
        setSelectedYear(y);
      }
    }
  }, [highlightedTransaction, selectedMonth, selectedYear]);

  const { data: categories = [] } = useCategories();
  const { data: subcategories = [] } = useSubcategories(filterCategory !== "all" ? filterCategory : undefined);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Filter by Type
      if (filterType !== "all" && t.type !== filterType) return false;

      // Filter by Category
      if (filterCategory !== "all" && t.category_id !== filterCategory) return false;

      // Filter by Subcategory
      if (filterSubCategory !== "all" && t.subcategory_id !== filterSubCategory) return false;

      // Search Filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesDescription = t.description?.toLowerCase().includes(query);
        const matchesCategory = t.categories?.name.toLowerCase().includes(query);
        const matchesSubcategory = t.subcategories?.name.toLowerCase().includes(query);
        if (!matchesDescription && !matchesCategory && !matchesSubcategory) return false;
      }

      return true;
    });
  }, [transactions, filterType, filterCategory, filterSubCategory, searchQuery]);

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    const grouped: Record<string, typeof transactions> = {};

    filteredTransactions.forEach((transaction) => {
      const date = new Date(transaction.transaction_date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(transaction);
    });

    return grouped;
  }, [filteredTransactions]);

  const sortedDates = Object.keys(groupedTransactions).sort((a, b) => {
    return new Date(b).getTime() - new Date(a).getTime();
  });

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

  // Handle auto-scroll to highlighted transaction
  useEffect(() => {
    if (highlightId && transactions.length > 0) {
      const element = document.getElementById(`transaction-${highlightId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'bg-primary/5');
        setTimeout(() => {
          element.classList.remove('ring-2', 'ring-primary', 'ring-offset-2', 'bg-primary/5');
        }, 3000);
      }
    }
  }, [highlightId, transactions]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 pb-24 md:pb-8">
      <div className="animate-fade-in-up">
        <DashboardHeader />

        <div className="container mx-auto px-4 py-4 md:py-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-6 gap-2 hover:bg-primary/5 rounded-2xl transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>

          <h1 className="text-3xl md:text-4xl font-bold mb-8 tracking-tight">All Transactions</h1>

          <div className="relative mb-8 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-12 h-14 bg-card/50 border border-border/40 rounded-3xl text-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            )}
          </div>

          {/* Month/Year Filter */}
          {currentBudgetBook?.book_type === 'standard' && (
            <div className="flex flex-col md:flex-row gap-4 mb-8">
              <div className="flex items-center gap-3 flex-1 w-full">
                <Calendar className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                <div className="flex gap-3 flex-1 w-full">
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="flex-1 h-12 bg-card/50 border-border/40 rounded-2xl">
                      <SelectValue placeholder="Select month" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-border/40">
                      {months.map((month) => (
                        <SelectItem key={month.value} value={month.value} className="rounded-xl m-1">
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger className="flex-1 h-12 bg-card/50 border-border/40 rounded-2xl">
                      <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-border/40">
                      {years.map((year) => (
                        <SelectItem key={year.value} value={year.value} className="rounded-xl m-1">
                          {year.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-10">
            <Select value={filterType} onValueChange={(val) => {
              setFilterType(val);
              setFilterCategory("all");
              setFilterSubCategory("all");
            }}>
              <SelectTrigger className="w-full md:w-[150px] h-12 bg-card/50 border-border/40 rounded-2xl">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-border/40">
                <SelectItem value="all" className="rounded-xl m-1">All Types</SelectItem>
                <SelectItem value="income" className="rounded-xl m-1">{currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}</SelectItem>
                <SelectItem value="expense" className="rounded-xl m-1">Expense</SelectItem>
                {currentBudgetBook?.book_type !== 'event' && (
                  <SelectItem value="investment" className="rounded-xl m-1">Investment</SelectItem>
                )}
              </SelectContent>
            </Select>

            <Select value={filterCategory} onValueChange={(val) => {
              setFilterCategory(val);
              setFilterSubCategory("all");
            }}>
              <SelectTrigger className="w-full md:w-[200px] h-12 bg-card/50 border-border/40 rounded-2xl">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-border/40">
                <SelectItem value="all" className="rounded-xl m-1">All Categories</SelectItem>
                {categories
                  .filter(c => filterType === "all" || c.type === filterType)
                  .map((category) => (
                    <SelectItem key={category.id} value={category.id} className="rounded-xl m-1">
                      {category.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select
              value={filterSubCategory}
              onValueChange={setFilterSubCategory}
              disabled={filterCategory === "all"}
            >
              <SelectTrigger className="w-full md:w-[200px] h-12 bg-card/50 border-border/40 rounded-2xl">
                <SelectValue placeholder="All Subcategories" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-border/40">
                <SelectItem value="all" className="rounded-xl m-1">All Subcategories</SelectItem>
                {subcategories.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id} className="rounded-xl m-1">
                    {sub.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(filterType !== "all" || filterCategory !== "all" || filterSubCategory !== "all") && (
              <Button
                variant="outline"
                onClick={() => {
                  setFilterType("all");
                  setFilterCategory("all");
                  setFilterSubCategory("all");
                }}
                className="w-full md:w-auto h-12 px-6 rounded-2xl hover:bg-destructive/10 hover:text-destructive border-destructive/20 transition-all font-bold uppercase tracking-widest text-[10px]"
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </div>

          {/* Transactions List */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <OrbitLogo showText={false} size="lg" className="opacity-50" />
              <p className="text-sm font-black uppercase tracking-widest opacity-60 animate-pulse">Loading Transaction History...</p>
            </div>
          ) : sortedDates.length === 0 ? (
            <Card className="p-12 text-center rounded-3xl border-dashed border-2 bg-muted/10">
              <p className="text-muted-foreground font-medium">No transactions match your current filters.</p>
            </Card>
          ) : (
            <div className="space-y-10">
              {sortedDates.map((date) => (
                <div key={date}>
                  <h3 className="text-xs font-semibold text-muted-foreground/60 mb-4 px-1">{date}</h3>
                  <div className="space-y-3">
                    {groupedTransactions[date].map((transaction) => (
                      <TransactionItem
                        key={transaction.id}
                        transaction={transaction}
                        onEdit={currentBudgetBook?.status === 'frozen' ? undefined : handleEditInitiate}
                        onDelete={currentBudgetBook?.status === 'frozen' ? undefined : (id) => setDeleteId(id)}
                        onPreview={handlePreview}
                        highlightId={highlightId}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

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
    </div>
  );
};

export default Transactions;
