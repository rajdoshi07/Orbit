import { useState, useMemo } from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArrowLeft, ArrowDownRight, ArrowUpRight, Edit, Trash2, Save, X, Search, Paperclip, Camera, FileIcon, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTransactions, useUpdateTransaction, useDeleteTransaction } from '@/hooks/useTransactions';
import { useBudgetBook } from '@/contexts/BudgetBookContext';
import { useCategories, useSubcategories } from '@/hooks/useCategories';
import { toast } from 'sonner';
import { attachmentService } from '@/lib/attachmentService';
import { useRef } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { formatCurrency } from '@/lib/utils';
import PageLoader from '@/components/PageLoader';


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

  const handleEdit = (transaction: typeof transactions[0]) => {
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

  const handleCancel = () => {
    setEditingId(null);
    setEditAmount("");
    setEditDescription("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 pb-8">
      <div className="animate-fade-in-up">
        <DashboardHeader />

        <div className="container mx-auto px-4 py-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>

          <h1 className="text-3xl font-bold mb-6">All Transactions</h1>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>

          {/* Month/Year Filter - Hidden for event-based books */}
          {currentBudgetBook?.book_type === 'standard' && (
            <div className="flex gap-3 mb-6">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year.value} value={year.value}>
                      {year.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3 mb-6">
            <Select value={filterType} onValueChange={(val) => {
              setFilterType(val);
              setFilterCategory("all");
              setFilterSubCategory("all");
            }}>
              <SelectTrigger className="w-full md:w-[150px]">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">{currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
                {currentBudgetBook?.book_type !== 'event' && (
                  <SelectItem value="investment">Investment</SelectItem>
                )}
              </SelectContent>
            </Select>

            <Select value={filterCategory} onValueChange={(val) => {
              setFilterCategory(val);
              setFilterSubCategory("all");
            }}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories
                  .filter(c => filterType === "all" || c.type === filterType)
                  .map((category) => (
                    <SelectItem key={category.id} value={category.id}>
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
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="All Subcategories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subcategories</SelectItem>
                {subcategories.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id}>
                    {sub.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(filterType !== "all" || filterCategory !== "all" || filterSubCategory !== "all") && (
              <Button
                variant="ghost"
                onClick={() => {
                  setFilterType("all");
                  setFilterCategory("all");
                  setFilterSubCategory("all");
                }}
                className="w-full md:w-auto"
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </div>

          {/* Transactions List */}
          {isLoading ? (
            <PageLoader fullScreen={false} />
          ) : sortedDates.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No transactions found for this period.</p>
            </Card>
          ) : (
            <div className="space-y-6">
              {sortedDates.map((date) => (
                <div key={date}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3">{date}</h3>
                  <div className="space-y-2">
                    {groupedTransactions[date].map((transaction) => (
                      <Card
                        key={transaction.id}
                        className="p-4 hover:bg-accent/5 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${transaction.type === 'income'
                              ? 'bg-success/10'
                              : 'bg-warning/10'
                              }`}
                          >
                            {transaction.type === 'income' ? (
                              <ArrowUpRight className="h-5 w-5 text-success" />
                            ) : (
                              <ArrowDownRight className="h-5 w-5 text-warning" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            {editingId === transaction.id ? (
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
                                    onClick={() => handleSave(transaction.id)}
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
                                    {transaction.description || transaction.subcategories?.name || transaction.categories?.name || 'No description'}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    <div
                                      className={`text-sm md:text-base font-bold flex-shrink-0 ${transaction.type === 'income'
                                        ? 'text-success'
                                        : 'text-warning'
                                        }`}
                                    >
                                      {transaction.type === 'income' ? '+' : '-'}
                                      {transaction.attachment_url && <Paperclip className="h-3.5 w-3.5 mr-1 inline opacity-50" />}
                                      {formatCurrency(transaction.converted_amount || transaction.amount)}
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => handleEdit(transaction)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <Edit className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setDeleteId(transaction.id)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>

                                <div className="flex flex-col gap-1 text-[10px] md:text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {transaction.categories && (
                                      <span className="bg-muted px-1.5 py-0.5 rounded-md text-foreground font-medium">
                                        {transaction.categories.name}
                                      </span>
                                    )}
                                    {transaction.subcategories && (
                                      <span className="bg-secondary/20 px-1.5 py-0.5 rounded-md text-foreground font-medium">
                                        {transaction.subcategories.name}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5 font-medium">
                                    {transaction.profiles && (
                                      <>
                                        <div className="flex items-center gap-1">
                                          <Avatar className="h-3.5 w-3.5">
                                            <AvatarFallback className="text-[8px]">
                                              {transaction.profiles.full_name[0]}
                                            </AvatarFallback>
                                          </Avatar>
                                          <span className="truncate">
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
                              </>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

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
      </div>
    </div>
  );
};

export default Transactions;
