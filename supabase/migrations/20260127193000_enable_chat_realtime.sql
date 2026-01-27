-- Enable real-time for chat_messages
begin;
  -- Add chat_messages to the realtime publication
  alter publication supabase_realtime add table public.chat_messages;
commit;
