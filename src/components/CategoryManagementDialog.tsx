import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { Plus, Trash2, Folder, ChevronRight, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCategoriesWithMutations, useSubcategoriesWithMutations } from "@/hooks/useCategoriesWithMutations";
import { useBudgets } from "@/hooks/useBudgets";
import { useSubcategoryBudgets } from "@/hooks/useSubcategoryBudgets";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { useBudgetBook } from "@/contexts/BudgetBookContext";

interface CategoryManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CategoryManagementDialog = ({ open, onOpenChange }: CategoryManagementDialogProps) => {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth(); // 0-indexed, hooks handle conversion
  const currentYear = currentDate.getFullYear();

  const { categories, isLoading: categoriesLoading } = useCategoriesWithMutations();
  const { upsertBudget } = useBudgets(currentMonth, currentYear);
  const { upsertSubcategoryBudget } = useSubcategoryBudgets(currentMonth, currentYear);

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { currentBudgetBook } = useBudgetBook();

  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddSubcategory, setShowAddSubcategory] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryType, setNewCategoryType] = useState<"income" | "expense" | "investment">("expense");
  const [newCategoryBudget, setNewCategoryBudget] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");
  const [newSubcategoryBudget, setNewSubcategoryBudget] = useState("");
  const [editedCategoryName, setEditedCategoryName] = useState("");

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    if (!user) {
      toast.error('User not authenticated');
      return;
    }

    try {
      // Insert category
      const { data: newCategory, error: categoryError } = await supabase
        .from('categories')
        .insert({
          name: newCategoryName,
          type: newCategoryType,
          created_by: user.id,
          budget_book_id: currentBudgetBook.id
        })
        .select()
        .single();

      if (categoryError) throw categoryError;

      // If budget is provided, set it
      if (newCategoryBudget && newCategoryType === 'expense' && newCategory) {
        const budgetAmount = parseFloat(newCategoryBudget);
        if (!isNaN(budgetAmount) && budgetAmount > 0) {
          upsertBudget({
            category_id: newCategory.id,
            budget_amount: budgetAmount,
            month: currentMonth,
            year: currentYear
          });
        }
      }

      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category added successfully!');

      setNewCategoryName("");
      setNewCategoryBudget("");
      setShowAddCategory(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to add category');
    }
  };

  const handleUpdateCategory = async (id: string) => {
    if (!editedCategoryName.trim()) return;

    try {
      const { error } = await supabase
        .from('categories')
        .update({ name: editedCategoryName })
        .eq('id', id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category updated successfully!');
      setEditingCategory(null);
      setEditedCategoryName("");
    } catch (error: any) {
      toast.error(error.message || 'Failed to update category');
    }
  };

  const handleAddSubcategory = async (categoryId: string) => {
    if (!newSubcategoryName.trim()) return;

    try {
      // Insert subcategory
      const { data: newSubcategory, error: subcategoryError } = await supabase
        .from('subcategories')
        .insert({
          name: newSubcategoryName,
          category_id: categoryId,
        })
        .select()
        .single();

      if (subcategoryError) throw subcategoryError;

      // If budget is provided, set it
      if (newSubcategoryBudget && newSubcategory) {
        const budgetAmount = parseFloat(newSubcategoryBudget);
        if (!isNaN(budgetAmount) && budgetAmount > 0) {
          upsertSubcategoryBudget({
            subcategory_id: newSubcategory.id,
            budget_amount: budgetAmount,
            month: currentMonth,
            year: currentYear
          });
        }
      }

      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      toast.success('Subcategory added successfully!');

      setNewSubcategoryName("");
      setNewSubcategoryBudget("");
      setShowAddSubcategory(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to add subcategory');
    }
  };

  const expenseCategories = categories.filter((cat) => cat.type === "expense");
  const incomeCategories = categories.filter((cat) => cat.type === "income");
  const investmentCategories = categories.filter((cat) => cat.type === "investment");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Categories</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Add New Category */}
          {showAddCategory ? (
            <Card className="p-4 border-2 border-dashed">
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="categoryName">Category Name</Label>
                  <Input
                    id="categoryName"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Enter category name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="categoryType">Type</Label>
                  <Select value={newCategoryType} onValueChange={(v) => setNewCategoryType(v as "income" | "expense" | "investment")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">{currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}</SelectItem>
                      {currentBudgetBook?.book_type !== 'event' && (
                        <SelectItem value="investment">Investment</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {newCategoryType === 'expense' && (
                  <div className="space-y-2">
                    <Label htmlFor="categoryBudget">Budget (Optional)</Label>
                    <Input
                      id="categoryBudget"
                      type="number"
                      value={newCategoryBudget}
                      onChange={(e) => setNewCategoryBudget(e.target.value)}
                      placeholder="Enter budget amount"
                    />
                  </div>
                )}

                <div className="flex gap-2">
                  <Button onClick={handleAddCategory}>Add Category</Button>
                  <Button variant="outline" onClick={() => {
                    setShowAddCategory(false);
                    setNewCategoryBudget("");
                  }}>
                    Cancel
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <Button
              onClick={() => setShowAddCategory(true)}
              variant="outline"
              className="w-full"
              disabled={currentBudgetBook?.status === 'frozen'}
            >
              <Plus className="h-4 w-4 mr-2" />
              {currentBudgetBook?.status === 'frozen' ? 'Book Frozen' : 'Add New Category'}
            </Button>
          )}

          {/* Expense Categories */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Badge variant="outline" className="bg-warning/10">Expense</Badge>
              Categories
            </h3>
            <div className="space-y-3">
              {expenseCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  editingCategory={editingCategory}
                  editedCategoryName={editedCategoryName}
                  setEditingCategory={setEditingCategory}
                  setEditedCategoryName={setEditedCategoryName}
                  handleUpdateCategory={handleUpdateCategory}
                  showAddSubcategory={showAddSubcategory}
                  setShowAddSubcategory={setShowAddSubcategory}
                  newSubcategoryName={newSubcategoryName}
                  setNewSubcategoryName={setNewSubcategoryName}
                  newSubcategoryBudget={newSubcategoryBudget}
                  setNewSubcategoryBudget={setNewSubcategoryBudget}
                  handleAddSubcategory={handleAddSubcategory}
                  upsertBudget={upsertBudget}
                  upsertSubcategoryBudget={upsertSubcategoryBudget}
                  currentMonth={currentMonth}
                  currentYear={currentYear}
                  frozen={currentBudgetBook?.status === 'frozen'}
                />
              ))}
            </div>
          </div>

          {/* Income/Target Categories */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Badge variant="outline" className="bg-success/10">{currentBudgetBook?.book_type === 'event' ? 'Target' : 'Income'}</Badge>
              Categories
            </h3>
            <div className="space-y-3">
              {incomeCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  editingCategory={editingCategory}
                  editedCategoryName={editedCategoryName}
                  setEditingCategory={setEditingCategory}
                  setEditedCategoryName={setEditedCategoryName}
                  handleUpdateCategory={handleUpdateCategory}
                  showAddSubcategory={showAddSubcategory}
                  setShowAddSubcategory={setShowAddSubcategory}
                  newSubcategoryName={newSubcategoryName}
                  setNewSubcategoryName={setNewSubcategoryName}
                  newSubcategoryBudget={newSubcategoryBudget}
                  setNewSubcategoryBudget={setNewSubcategoryBudget}
                  handleAddSubcategory={handleAddSubcategory}
                  upsertBudget={upsertBudget}
                  upsertSubcategoryBudget={upsertSubcategoryBudget}
                  currentMonth={currentMonth}
                  currentYear={currentYear}
                  frozen={currentBudgetBook?.status === 'frozen'}
                />
              ))}
            </div>
          </div>

          {/* Investment Categories - Hide for event books */}
          {currentBudgetBook?.book_type !== 'event' && (
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Badge variant="outline" className="bg-accent/10">Investment</Badge>
                Categories
              </h3>
              <div className="space-y-3">
                {investmentCategories.map((category) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    editingCategory={editingCategory}
                    editedCategoryName={editedCategoryName}
                    setEditingCategory={setEditingCategory}
                    setEditedCategoryName={setEditedCategoryName}
                    handleUpdateCategory={handleUpdateCategory}
                    showAddSubcategory={showAddSubcategory}
                    setShowAddSubcategory={setShowAddSubcategory}
                    newSubcategoryName={newSubcategoryName}
                    setNewSubcategoryName={setNewSubcategoryName}
                    newSubcategoryBudget={newSubcategoryBudget}
                    setNewSubcategoryBudget={setNewSubcategoryBudget}
                    handleAddSubcategory={handleAddSubcategory}
                    upsertBudget={upsertBudget}
                    upsertSubcategoryBudget={upsertSubcategoryBudget}
                    currentMonth={currentMonth}
                    currentYear={currentYear}
                    frozen={currentBudgetBook?.status === 'frozen'}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent >
    </Dialog >
  );
};

// Subcategory Item Component
const SubcategoryItem = ({ sub, deleteSubcategory, upsertSubcategoryBudget, currentMonth, currentYear, subcategoryBudgets, categoryType, categoryBudget, allSubcategories, frozen }: any) => {
  const subBudget = subcategoryBudgets.find((sb: any) => sb.subcategory_id === sub.id);
  const [subBudgetAmount, setSubBudgetAmount] = useState(subBudget?.budget_amount?.toString() || '');

  const handleSetBudget = () => {
    const amount = parseFloat(subBudgetAmount);
    if (isNaN(amount) || amount <= 0) return;

    // If category has a budget, validate the total
    if (categoryBudget) {
      const currentTotal = subcategoryBudgets
        .filter((sb: any) => sb.subcategory_id !== sub.id && allSubcategories.some((s: any) => s.id === sb.subcategory_id))
        .reduce((sum: number, sb: any) => sum + Number(sb.budget_amount), 0);

      const newTotal = currentTotal + amount;

      if (newTotal > Number(categoryBudget.budget_amount)) {
        toast.error(`Subcategory budgets cannot exceed category budget of ${formatCurrency(categoryBudget.budget_amount)}. Current total: ${formatCurrency(currentTotal)}`);
        return;
      }
    }

    upsertSubcategoryBudget({
      subcategory_id: sub.id,
      budget_amount: amount,
      month: currentMonth,
      year: currentYear,
    });
  };

  return (
    <div className="p-2 bg-muted rounded-md space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1">
          <ChevronRight className="h-4 w-4" />
          <span className="text-sm">{sub.name}</span>
          {subBudget && categoryType === 'expense' && (
            <Badge variant="outline" className="ml-2 text-xs">
              Target: {formatCurrency(subBudget.budget_amount)}
            </Badge>
          )}
        </div>
        {!frozen && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => deleteSubcategory(sub.id)}
          >
            <Trash2 className="h-3 w-3 text-destructive" />
          </Button>
        )}
      </div>
      {categoryType === 'expense' && !frozen && (
        <div className="flex gap-2 pl-6">
          <Input
            type="number"
            placeholder="Budget"
            value={subBudgetAmount}
            onChange={(e) => setSubBudgetAmount(e.target.value)}
            className="text-xs h-8"
          />
          <Button
            size="sm"
            className="h-8"
            onClick={handleSetBudget}
          >
            Set
          </Button>
        </div>
      )}
    </div>
  );
};

// Category Card Component
const CategoryCard = ({ category, editingCategory, editedCategoryName, setEditingCategory, setEditedCategoryName, handleUpdateCategory, showAddSubcategory, setShowAddSubcategory, newSubcategoryName, setNewSubcategoryName, newSubcategoryBudget, setNewSubcategoryBudget, handleAddSubcategory, upsertBudget, upsertSubcategoryBudget, currentMonth, currentYear, frozen }: any) => {
  const queryClient = useQueryClient();
  const { subcategories } = useSubcategoriesWithMutations(category.id);
  const { budgets } = useBudgets(currentMonth, currentYear);
  const { subcategoryBudgets } = useSubcategoryBudgets(currentMonth, currentYear);

  const categoryBudget = budgets.find(b => b.category_id === category.id);
  const [categoryBudgetAmount, setCategoryBudgetAmount] = useState(categoryBudget?.budget_amount?.toString() || '');

  const handleDeleteCategory = async () => {
    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', category.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Category deleted successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete category');
    }
  };

  const handleDeleteSubcategory = async (subcategoryId: string) => {
    try {
      const { error } = await supabase
        .from('subcategories')
        .delete()
        .eq('id', subcategoryId);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['subcategories'] });
      toast.success('Subcategory deleted successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete subcategory');
    }
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        {editingCategory === category.id ? (
          <div className="flex items-center gap-2 flex-1">
            <Input
              value={editedCategoryName}
              onChange={(e) => setEditedCategoryName(e.target.value)}
              className="flex-1"
            />
            <Button size="sm" onClick={() => handleUpdateCategory(category.id)}>
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingCategory(null);
                setEditedCategoryName("");
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 flex-1">
              <Folder className={`h-5 w-5 ${category.type === 'expense' ? 'text-warning' : 'text-success'}`} />
              <span className="font-semibold">{category.name}</span>
              {categoryBudget && category.type === 'expense' && (
                <Badge variant="outline" className="ml-2 text-xs">
                  Target: {formatCurrency(categoryBudget.budget_amount)}
                </Badge>
              )}
            </div>
            {!frozen && (
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingCategory(category.id);
                    setEditedCategoryName(category.name);
                  }}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDeleteCategory}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>


      {/* Subcategories */}
      {subcategories.length > 0 && (
        <div className="ml-7 space-y-2 mb-3">
          {subcategories.map((sub: any) => (
            <SubcategoryItem
              key={sub.id}
              sub={sub}
              deleteSubcategory={handleDeleteSubcategory}
              upsertSubcategoryBudget={upsertSubcategoryBudget}
              currentMonth={currentMonth}
              currentYear={currentYear}
              subcategoryBudgets={subcategoryBudgets}
              categoryType={category.type}
              categoryBudget={categoryBudget}
              allSubcategories={subcategories}
              frozen={frozen}
            />
          ))}
        </div>
      )}

      {/* Add Subcategory */}
      {showAddSubcategory === category.id ? (
        <div className="ml-7 space-y-2 p-3 bg-muted/50 rounded-md">
          <Input
            value={newSubcategoryName}
            onChange={(e) => setNewSubcategoryName(e.target.value)}
            placeholder="Subcategory name"
            className="text-sm"
          />
          {category.type === 'expense' && (
            <Input
              type="number"
              value={newSubcategoryBudget}
              onChange={(e) => setNewSubcategoryBudget(e.target.value)}
              placeholder="Budget (Optional)"
              className="text-sm"
            />
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => handleAddSubcategory(category.id)}>
              Add
            </Button>
            <Button size="sm" variant="outline" onClick={() => {
              setShowAddSubcategory(null);
              setNewSubcategoryBudget("");
            }}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        !frozen && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-7 text-xs"
            onClick={() => setShowAddSubcategory(category.id)}
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Subcategory
          </Button>
        )
      )}
    </Card>
  );
};
