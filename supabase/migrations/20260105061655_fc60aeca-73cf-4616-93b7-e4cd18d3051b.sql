-- Clear all data from tables (respecting foreign key order)
TRUNCATE TABLE 
  subcategory_budgets,
  category_budgets,
  subcategories,
  transactions,
  recurring_transactions,
  categories,
  budget_book_invites,
  budget_book_members,
  budget_books
CASCADE;