-- Optimizing cron schedule from every minute to every hour
-- OLD: * * * * * (Every minute)
-- NEW: 0 * * * * (Every hour at minute 0)

-- Unschedule existing job if it exists to avoid duplicates or conflicts
SELECT cron.unschedule('process-recurring-transactions');

-- Schedule new hourly job
SELECT cron.schedule(
  'process-recurring-transactions',
  '0 * * * *', -- Run at minute 0 of every hour
  $$
  SELECT
    net.http_post(
      url := 'https://ankueldscrzcnorzexjz.supabase.co/functions/v1/process-recurring-transactions',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFua3VlbGRzY3J6Y25vcnpleGp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyODUyODIsImV4cCI6MjA3Njg2MTI4Mn0.bsWc85iViodovuqdIHKszT2wLd3-N9QOOF5XxaNrCJU"}'::jsonb,
      body := '{}'::jsonb
    ) as request_id;
  $$
);
