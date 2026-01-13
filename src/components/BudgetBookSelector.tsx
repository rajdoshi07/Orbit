import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { BookOpen, Check, ChevronDown, Plus, Layout, Settings, Plane } from "lucide-react";
import OrbitLogo from "./OrbitLogo";

export const BudgetBookSelector = () => {
  const { currentBudgetBook, budgetBooks, setCurrentBudgetBook, isLoading } = useBudgetBook();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <OrbitLogo showText={false} size="sm" className="opacity-50" />
        <span>Loading...</span>
      </div>
    );
  }

  if (budgetBooks.length === 0) {
    return (
      <Button variant="outline" className="gap-2" disabled>
        <BookOpen className="h-4 w-4" />
        No Budget Books
      </Button>
    );
  }

  console.log(budgetBooks);
  // if (budgetBooks.length === 0) return null; // This line is now redundant due to the above block

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2">
          <BookOpen className="h-4 w-4 shrink-0" />
          <span className="truncate hidden md:inline-block max-w-[200px]">
            {currentBudgetBook?.name || 'Select Budget Book'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Switch Budget Book</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {budgetBooks.map((book) => (
          <DropdownMenuItem
            key={book.id}
            onClick={() => setCurrentBudgetBook(book)}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                {book.book_type === 'event' ? (
                  <Plane className="h-3.5 w-3.5 text-accent" />
                ) : (
                  <Layout className="h-3.5 w-3.5 text-primary" />
                )}
                <span>{book.name}</span>
              </div>
              {currentBudgetBook?.id === book.id && (
                <Check className="h-4 w-4" />
              )}
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};