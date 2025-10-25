-- Fix categories RLS policies to allow users to manage their own categories
DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;

-- Allow users to insert their own categories
CREATE POLICY "Users can manage their own categories"
ON public.categories
FOR ALL
USING (
  created_by = auth.uid() OR has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  created_by = auth.uid() OR has_role(auth.uid(), 'admin'::app_role)
);

-- Enable pg_cron extension for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Create a cron job to process recurring transactions every minute
SELECT cron.schedule(
  'process-recurring-transactions',
  '* * * * *', -- Every minute
  $$
  SELECT
    net.http_post(
      url := 'https://ankueldscrzcnorzexjz.supabase.co/functions/v1/process-recurring-transactions',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFua3VlbGRzY3J6Y25vcnpleGp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyODUyODIsImV4cCI6MjA3Njg2MTI4Mn0.bsWc85iViodovuqdIHKszT2wLd3-N9QOOF5XxaNrCJU"}'::jsonb,
      body := '{}'::jsonb
    ) as request_id;
  $$
);