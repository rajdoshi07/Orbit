
-- Ensure notification types include member_joined
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type IN ('invite_received', 'system', 'member_joined'));

-- Function to handle new members and notify existing ones
CREATE OR REPLACE FUNCTION public.handle_new_member_joined_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_member_name TEXT;
  book_name TEXT;
  existing_member_id UUID;
BEGIN
  -- 1. Get new member's name from profiles
  SELECT full_name INTO new_member_name
  FROM public.profiles
  WHERE id = NEW.user_id;

  -- 2. Get budget book name
  SELECT name INTO book_name
  FROM public.budget_books
  WHERE id = NEW.budget_book_id;

  -- 3. Notify all OTHER existing members
  FOR existing_member_id IN
    SELECT user_id
    FROM public.budget_book_members
    WHERE budget_book_id = NEW.budget_book_id
      AND user_id != NEW.user_id
  LOOP
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      existing_member_id,
      'member_joined',
      'New Member Joined',
      COALESCE(new_member_name, 'A new member') || ' has joined ' || COALESCE(book_name, 'the budget book'),
      jsonb_build_object(
        'budget_book_id', NEW.budget_book_id,
        'new_member_id', NEW.user_id
      )
    );
  END LOOP;

  RETURN NEW;
END;
$$;

-- Trigger on budget_book_members insert
DROP TRIGGER IF EXISTS on_member_joined_notify ON public.budget_book_members;
CREATE TRIGGER on_member_joined_notify
  AFTER INSERT ON public.budget_book_members
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_member_joined_notification();
