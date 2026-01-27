-- Add transaction_ids array to chat_messages and migrate data
begin;
  alter table public.chat_messages add column transaction_ids uuid[] default '{}'::uuid[];
  
  -- Migrate existing single transaction_id to the new array
  update public.chat_messages 
  set transaction_ids = array[transaction_id] 
  where transaction_id is not null;
  
  -- We'll keep transaction_id for now to avoid breaking existing queries until everything is updated
commit;
