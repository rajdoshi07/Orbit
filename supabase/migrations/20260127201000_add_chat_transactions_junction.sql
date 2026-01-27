-- Create junction table for many-to-many relationship between messages and transactions
begin;
  create table public.chat_message_transactions (
    message_id uuid not null references public.chat_messages(id) on delete cascade,
    transaction_id uuid not null references public.transactions(id) on delete cascade,
    primary key (message_id, transaction_id)
  );

  -- Enable RLS
  alter table public.chat_message_transactions enable row level security;

  -- RLS Policies
  create policy "Members can view chat message transactions"
  on public.chat_message_transactions
  for select
  using (
    exists (
      select 1 from public.chat_messages
      where chat_messages.id = chat_message_transactions.message_id
      and public.is_budget_book_member(auth.uid(), chat_messages.budget_book_id)
    )
  );

  create policy "Members can insert chat message transactions"
  on public.chat_message_transactions
  for insert
  with check (
    exists (
      select 1 from public.chat_messages
      where chat_messages.id = chat_message_transactions.message_id
      and chat_messages.user_id = auth.uid()
    )
  );

  -- Create indexes
  create index idx_chat_message_transactions_message_id on public.chat_message_transactions(message_id);
  create index idx_chat_message_transactions_transaction_id on public.chat_message_transactions(transaction_id);

  -- Migrate existing data from transaction_ids array if any (redundancy)
  insert into public.chat_message_transactions (message_id, transaction_id)
  select id, unnest(transaction_ids)
  from public.chat_messages
  where transaction_ids is not null and array_length(transaction_ids, 1) > 0
  on conflict do nothing;

commit;
