ALTER TABLE budget_books ADD COLUMN status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen'));
