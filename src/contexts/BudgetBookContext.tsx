import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface BudgetBook {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface BudgetBookContextType {
  currentBudgetBook: BudgetBook | null;
  budgetBooks: BudgetBook[];
  setCurrentBudgetBook: (book: BudgetBook | null) => void;
  isLoading: boolean;
  refreshBudgetBooks: () => Promise<void>;
}

const BudgetBookContext = createContext<BudgetBookContextType | undefined>(undefined);

export const BudgetBookProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [currentBudgetBook, setCurrentBudgetBook] = useState<BudgetBook | null>(null);
  const [budgetBooks, setBudgetBooks] = useState<BudgetBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshBudgetBooks = async () => {
    if (!user) {
      setBudgetBooks([]);
      setCurrentBudgetBook(null);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('budget_books')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setBudgetBooks(data || []);
      
      // If no current book is set, set the first one
      if (!currentBudgetBook && data && data.length > 0) {
        const savedBookId = localStorage.getItem('currentBudgetBookId');
        const bookToSet = savedBookId 
          ? data.find(b => b.id === savedBookId) || data[0]
          : data[0];
        setCurrentBudgetBook(bookToSet);
      }
    } catch (error) {
      console.error('Error fetching budget books:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshBudgetBooks();
  }, [user]);

  useEffect(() => {
    if (currentBudgetBook) {
      localStorage.setItem('currentBudgetBookId', currentBudgetBook.id);
    }
  }, [currentBudgetBook]);

  return (
    <BudgetBookContext.Provider
      value={{
        currentBudgetBook,
        budgetBooks,
        setCurrentBudgetBook,
        isLoading,
        refreshBudgetBooks,
      }}
    >
      {children}
    </BudgetBookContext.Provider>
  );
};

export const useBudgetBook = () => {
  const context = useContext(BudgetBookContext);
  if (context === undefined) {
    throw new Error('useBudgetBook must be used within a BudgetBookProvider');
  }
  return context;
};