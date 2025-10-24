import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Folder, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  budget?: number;
  subcategories: Subcategory[];
}

interface Subcategory {
  id: string;
  name: string;
  budget?: number;
}

interface CategoryManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CategoryManagementDialog = ({ open, onOpenChange }: CategoryManagementDialogProps) => {
  // Mock data - will be replaced with real data from Lovable Cloud
  const [categories, setCategories] = useState<Category[]>([
    {
      id: "1",
      name: "Food & Dining",
      type: "expense",
      budget: 5000,
      subcategories: [
        { id: "1-1", name: "Groceries", budget: 3000 },
        { id: "1-2", name: "Restaurants", budget: 2000 },
      ],
    },
    {
      id: "2",
      name: "Transportation",
      type: "expense",
      budget: 3000,
      subcategories: [
        { id: "2-1", name: "Fuel", budget: 2000 },
        { id: "2-2", name: "Public Transport", budget: 1000 },
      ],
    },
    {
      id: "3",
      name: "Salary",
      type: "income",
      subcategories: [],
    },
  ]);

  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddSubcategory, setShowAddSubcategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryType, setNewCategoryType] = useState<"income" | "expense">("expense");
  const [newCategoryBudget, setNewCategoryBudget] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");
  const [newSubcategoryBudget, setNewSubcategoryBudget] = useState("");

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    const newCategory: Category = {
      id: Date.now().toString(),
      name: newCategoryName,
      type: newCategoryType,
      budget: newCategoryBudget ? parseFloat(newCategoryBudget) : undefined,
      subcategories: [],
    };

    setCategories([...categories, newCategory]);
    setNewCategoryName("");
    setNewCategoryBudget("");
    setShowAddCategory(false);
    toast.success("Category added successfully!");
  };

  const handleAddSubcategory = (categoryId: string) => {
    if (!newSubcategoryName.trim()) {
      toast.error("Please enter a subcategory name");
      return;
    }

    setCategories(
      categories.map((cat) => {
        if (cat.id === categoryId) {
          const newSubcategory: Subcategory = {
            id: `${categoryId}-${Date.now()}`,
            name: newSubcategoryName,
            budget: newSubcategoryBudget ? parseFloat(newSubcategoryBudget) : undefined,
          };

          // Update category budget if subcategory has budget
          const totalSubcategoryBudget = [...cat.subcategories, newSubcategory]
            .reduce((sum, sub) => sum + (sub.budget || 0), 0);

          return {
            ...cat,
            subcategories: [...cat.subcategories, newSubcategory],
            budget: totalSubcategoryBudget > 0 ? totalSubcategoryBudget : cat.budget,
          };
        }
        return cat;
      })
    );

    setNewSubcategoryName("");
    setNewSubcategoryBudget("");
    setShowAddSubcategory(null);
    toast.success("Subcategory added successfully!");
  };

  const handleDeleteCategory = (categoryId: string) => {
    setCategories(categories.filter((cat) => cat.id !== categoryId));
    toast.success("Category deleted successfully!");
  };

  const handleDeleteSubcategory = (categoryId: string, subcategoryId: string) => {
    setCategories(
      categories.map((cat) => {
        if (cat.id === categoryId) {
          const updatedSubcategories = cat.subcategories.filter((sub) => sub.id !== subcategoryId);
          const totalSubcategoryBudget = updatedSubcategories.reduce((sum, sub) => sum + (sub.budget || 0), 0);

          return {
            ...cat,
            subcategories: updatedSubcategories,
            budget: totalSubcategoryBudget > 0 ? totalSubcategoryBudget : cat.budget,
          };
        }
        return cat;
      })
    );
    toast.success("Subcategory deleted successfully!");
  };

  const expenseCategories = categories.filter((cat) => cat.type === "expense");
  const incomeCategories = categories.filter((cat) => cat.type === "income");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Categories & Budgets</DialogTitle>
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

                <div className="space-y-2">
                  <Label htmlFor="categoryBudget">Target Budget (₹) - Optional</Label>
                  <Input
                    id="categoryBudget"
                    type="number"
                    value={newCategoryBudget}
                    onChange={(e) => setNewCategoryBudget(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleAddCategory}>Add Category</Button>
                  <Button variant="outline" onClick={() => setShowAddCategory(false)}>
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
                <Card key={category.id} className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Folder className="h-5 w-5 text-warning" />
                      <span className="font-semibold">{category.name}</span>
                      {category.budget && (
                        <Badge variant="secondary">Budget: ₹{category.budget}</Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory(category.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>

                  {/* Subcategories */}
                  {category.subcategories.length > 0 && (
                    <div className="ml-7 space-y-2 mb-3">
                      {category.subcategories.map((sub) => (
                        <div key={sub.id} className="flex items-center justify-between p-2 bg-muted rounded-md">
                          <div className="flex items-center gap-2">
                            <ChevronRight className="h-4 w-4" />
                            <span className="text-sm">{sub.name}</span>
                            {sub.budget && (
                              <Badge variant="outline" className="text-xs">₹{sub.budget}</Badge>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSubcategory(category.id, sub.id)}
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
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
                      <Input
                        type="number"
                        value={newSubcategoryBudget}
                        onChange={(e) => setNewSubcategoryBudget(e.target.value)}
                        placeholder="Budget (₹) - Optional"
                        step="0.01"
                        className="text-sm"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleAddSubcategory(category.id)}>
                          Add
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setShowAddSubcategory(null)}>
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
                <Card key={category.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Folder className="h-5 w-5 text-success" />
                      <span className="font-semibold">{category.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory(category.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
