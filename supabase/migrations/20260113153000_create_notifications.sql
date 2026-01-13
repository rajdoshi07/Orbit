
-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('invite_received', 'system')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own notifications"
  ON public.notifications
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON public.notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Create index for performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);

-- Function to handle new invites and dispatch notifications
CREATE OR REPLACE FUNCTION public.handle_new_invite_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_user_id UUID;
  book_name TEXT;
  inviter_name TEXT;
BEGIN
  -- 1. Check if the invited email belongs to an existing user
  SELECT id INTO target_user_id
  FROM auth.users
  WHERE email = NEW.email;

  -- If user exists, create a notification
  IF target_user_id IS NOT NULL THEN
    -- Get budget book name
    SELECT name INTO book_name
    FROM public.budget_books
    WHERE id = NEW.budget_book_id;

    -- Get inviter name (optional, from metadata or profile if avail, else use 'Someone')
    -- For now simpler: we can't easily join auth.users metadata here without robust profile table,
    -- but we can just say "You have been invited..."
    
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      target_user_id,
      'invite_received',
      'New Budget Book Invite',
      'You have been invited to join ' || COALESCE(book_name, 'a budget book'),
      jsonb_build_object(
        'invite_id', NEW.id,
        'budget_book_id', NEW.budget_book_id,
        'token', NEW.token
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger for new invites
DROP TRIGGER IF EXISTS on_invite_created_notify ON public.budget_book_invites;
CREATE TRIGGER on_invite_created_notify
  AFTER INSERT ON public.budget_book_invites
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_invite_notification();
