-- Fix relationship between budget_book_members and profiles to enable joins
begin;
  -- Drop the existing foreign key to auth.users if possible, or just add the new one to profiles
  -- Since profiles(id) references auth.users(id), this is safe and enables PostgREST joins
  
  alter table public.budget_book_members
    drop constraint if exists budget_book_members_user_id_fkey,
    add constraint budget_book_members_user_id_fkey 
      foreign key (user_id) 
      references public.profiles(id) 
      on delete cascade;

commit;
