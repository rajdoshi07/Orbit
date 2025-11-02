import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { Plus, Trash2, Folder, ChevronRight, Edit, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCategoriesWithMutations, useSubcategoriesWithMutations } from "@/hooks/useCategoriesWithMutations";
import { useBudgets } from "@/hooks/useBudgets";
import { useSubcategoryBudgets } from "@/hooks/useSubcategoryBudgets";
import { toast } from "sonner";

interface CategoryManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CategoryManagementDialog = ({ open, onOpenChange }: CategoryManagementDialogProps) => {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  const { categories, addCategory, updateCategory, deleteCategory } = useCategoriesWithMutations();
  const { addSubcategory, deleteSubcategory } = useSubcategoriesWithMutations();
  const { upsertBudget } = useBudgets(currentMonth, currentYear);
  const { upsertSubcategoryBudget } = useSubcategoryBudgets(currentMonth, currentYear);

  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddSubcategory, setShowAddSubcategory] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryType, setNewCategoryType] = useState<"income" | "expense">("expense");
  const [newCategoryBudget, setNewCategoryBudget] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");
  const [newSubcategoryBudget, setNewSubcategoryBudget] = useState("");
  const [editedCategoryName, setEditedCategoryName] = useState("");

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;
    
    addCategory({
      name: newCategoryName,
      type: newCategoryType,
    });

    // If budget is provided, set it after category is created
    if (newCategoryBudget && newCategoryType === 'expense') {
      const budgetAmount = parseFloat(newCategoryBudget);
      if (!isNaN(budgetAmount) && budgetAmount > 0) {
        // Wait a bit for the category to be created
        setTimeout(() => {
          const newCategory = categories.find(c => c.name === newCategoryName && c.type === newCategoryType);
          if (newCategory) {
            upsertBudget({
              category_id: newCategory.id,
              budget_amount: budgetAmount,
              month: currentMonth,
              year: currentYear,
            });
          }
        }, 500);
      }
    }
    
    setNewCategoryName("");
    setNewCategoryBudget("");
    setShowAddCategory(false);
  };

  const handleUpdateCategory = (id: string) => {
    if (!editedCategoryName.trim()) return;
    
    updateCategory({ id, name: editedCategoryName });
    setEditingCategory(null);
    setEditedCategoryName("");
  };

  const handleAddSubcategory = (categoryId: string) => {
    if (!newSubcategoryName.trim()) return;

    addSubcategory({
      name: newSubcategoryName,
      category_id: categoryId,
    });

    setNewSubcategoryName("");
    setNewSubcategoryBudget("");
    setShowAddSubcategory(null);
  };

  const expenseCategories = categories.filter((cat) => cat.type === "expense");
  const incomeCategories = categories.filter((cat) => cat.type === "income");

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
                  <Select value={newCategoryType} onValueChange={(v) => setNewCategoryType(v as "income" | "expense")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {newCategoryType === 'expense' && (
                  <div className="space-y-2">
                    <Label htmlFor="categoryBudget">Budget (Optional, ₹)</Label>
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
            <Button onClick={() => setShowAddCategory(true)} variant="outline" className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add New Category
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
                  deleteCategory={deleteCategory}
                  showAddSubcategory={showAddSubcategory}
                  setShowAddSubcategory={setShowAddSubcategory}
                  newSubcategoryName={newSubcategoryName}
                  setNewSubcategoryName={setNewSubcategoryName}
                  newSubcategoryBudget={newSubcategoryBudget}
                  setNewSubcategoryBudget={setNewSubcategoryBudget}
                  handleAddSubcategory={handleAddSubcategory}
                  deleteSubcategory={deleteSubcategory}
                  upsertBudget={upsertBudget}
                  upsertSubcategoryBudget={upsertSubcategoryBudget}
                  currentMonth={currentMonth}
                  currentYear={currentYear}
                />
              ))}
            </div>
          </div>

          {/* Income Categories */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Badge variant="outline" className="bg-success/10">Income</Badge>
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
                  deleteCategory={deleteCategory}
                  showAddSubcategory={showAddSubcategory}
                  setShowAddSubcategory={setShowAddSubcategory}
                  newSubcategoryName={newSubcategoryName}
                  setNewSubcategoryName={setNewSubcategoryName}
                  newSubcategoryBudget={newSubcategoryBudget}
                  setNewSubcategoryBudget={setNewSubcategoryBudget}
                  handleAddSubcategory={handleAddSubcategory}
                  deleteSubcategory={deleteSubcategory}
                  upsertBudget={upsertBudget}
                  upsertSubcategoryBudget={upsertSubcategoryBudget}
                  currentMonth={currentMonth}
                  currentYear={currentYear}
                />
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Subcategory Item Component
const SubcategoryItem = ({ sub, deleteSubcategory, upsertSubcategoryBudget, currentMonth, currentYear, subcategoryBudgets, categoryType, categoryBudget, allSubcategories }: any) => {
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
        toast.error(`Subcategory budgets cannot exceed category budget of ₹${categoryBudget.budget_amount}. Current total: ₹${currentTotal}`);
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
        <div className="flex items-center gap-2">
          <ChevronRight className="h-4 w-4" />
          <span className="text-sm">{sub.name}</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => deleteSubcategory(sub.id)}
        >
          <Trash2 className="h-3 w-3 text-destructive" />
        </Button>
      </div>
      {categoryType === 'expense' && (
        <div className="flex gap-2 pl-6">
          <Input
            type="number"
            placeholder="Budget (₹)"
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
const CategoryCard = ({ category, editingCategory, editedCategoryName, setEditingCategory, setEditedCategoryName, handleUpdateCategory, deleteCategory, showAddSubcategory, setShowAddSubcategory, newSubcategoryName, setNewSubcategoryName, newSubcategoryBudget, setNewSubcategoryBudget, handleAddSubcategory, deleteSubcategory, upsertBudget, upsertSubcategoryBudget, currentMonth, currentYear }: any) => {
  const { subcategories } = useSubcategoriesWithMutations(category.id);
  const { budgets } = useBudgets(currentMonth, currentYear);
  const { subcategoryBudgets } = useSubcategoryBudgets(currentMonth, currentYear);
  
  const categoryBudget = budgets.find(b => b.category_id === category.id);
  const [categoryBudgetAmount, setCategoryBudgetAmount] = useState(categoryBudget?.budget_amount?.toString() || '');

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
            <div className="flex items-center gap-2">
              <Folder className={`h-5 w-5 ${category.type === 'expense' ? 'text-warning' : 'text-success'}`} />
              <span className="font-semibold">{category.name}</span>
            </div>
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
                onClick={() => deleteCategory(category.id)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Category Budget */}
      {category.type === 'expense' && (
        <div className="ml-7 mb-3 p-3 bg-primary/5 rounded-md border border-primary/20">
          <Label className="text-xs mb-2 flex items-center gap-1">
            <DollarSign className="h-3 w-3" />
            Category Budget (₹)
          </Label>
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Enter budget"
              value={categoryBudgetAmount}
              onChange={(e) => setCategoryBudgetAmount(e.target.value)}
              className="text-sm"
            />
            <Button
              size="sm"
              onClick={() => {
                const amount = parseFloat(categoryBudgetAmount);
                if (!isNaN(amount) && amount > 0) {
                  upsertBudget({
                    category_id: category.id,
                    budget_amount: amount,
                    month: currentMonth,
                    year: currentYear,
                  });
                }
              }}
            >
              Set
            </Button>
          </div>
        </div>
      )}

      {/* Subcategories */}
      {subcategories.length > 0 && (
        <div className="ml-7 space-y-2 mb-3">
          {subcategories.map((sub: any) => (
            <SubcategoryItem
              key={sub.id}
              sub={sub}
              deleteSubcategory={deleteSubcategory}
              upsertSubcategoryBudget={upsertSubcategoryBudget}
              currentMonth={currentMonth}
              currentYear={currentYear}
              subcategoryBudgets={subcategoryBudgets}
              categoryType={category.type}
              categoryBudget={categoryBudget}
              allSubcategories={subcategories}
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
              placeholder="Budget (Optional, ₹)"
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
        <Button
          variant="ghost"
          size="sm"
          className="ml-7 text-xs"
          onClick={() => setShowAddSubcategory(category.id)}
        >
          <Plus className="h-3 w-3 mr-1" />
          Add Subcategory
        </Button>
      )}
    </Card>
  );
};
