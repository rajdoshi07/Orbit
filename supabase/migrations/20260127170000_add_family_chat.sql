-- Create chat_messages table
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_book_id UUID NOT NULL REFERENCES public.budget_books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT,
  parent_id UUID REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  mentions JSONB DEFAULT '[]'::JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create chat_attachments table
CREATE TABLE public.chat_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_attachments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_messages
CREATE POLICY "Members can view chat messages in their budget books"
ON public.chat_messages
FOR SELECT
USING (public.is_budget_book_member(auth.uid(), budget_book_id));

CREATE POLICY "Members can insert chat messages in their budget books"
ON public.chat_messages
FOR INSERT
WITH CHECK (
  public.is_budget_book_member(auth.uid(), budget_book_id) 
  AND auth.uid() = user_id
);

CREATE POLICY "Users can delete their own messages"
ON public.chat_messages
FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for chat_attachments
CREATE POLICY "Members can view chat attachments"
ON public.chat_attachments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.chat_messages
    WHERE chat_messages.id = chat_attachments.message_id
    AND public.is_budget_book_member(auth.uid(), chat_messages.budget_book_id)
  )
);

CREATE POLICY "Members can insert chat attachments"
ON public.chat_attachments
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_messages
    WHERE chat_messages.id = chat_attachments.message_id
    AND chat_messages.user_id = auth.uid()
  )
);

-- Create indexes for performance
CREATE INDEX idx_chat_messages_budget_book_id ON public.chat_messages(budget_book_id);
CREATE INDEX idx_chat_messages_created_at ON public.chat_messages(created_at DESC);
CREATE INDEX idx_chat_attachments_message_id ON public.chat_attachments(message_id);

-- Update notification types
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type IN ('invite_received', 'system', 'member_joined', 'chat_message', 'chat_mention'));

-- Function to handle chat notifications
CREATE OR REPLACE FUNCTION public.handle_chat_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_name TEXT;
  book_name TEXT;
  recipient_id UUID;
  mention_id UUID;
BEGIN
  -- 1. Get sender's name
  SELECT full_name INTO sender_name
  FROM public.profiles
  WHERE id = NEW.user_id;

  -- 2. Get budget book name
  SELECT name INTO book_name
  FROM public.budget_books
  WHERE id = NEW.budget_book_id;

  -- 3. Handle Mentions first
  IF NEW.mentions IS NOT NULL AND jsonb_array_length(NEW.mentions) > 0 THEN
    FOR mention_id IN SELECT jsonb_array_elements_text(NEW.mentions)::UUID LOOP
      IF mention_id != NEW.user_id THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          mention_id,
          'chat_mention',
          'You were mentioned in ' || book_name,
          sender_name || ': ' || LEFT(NEW.content, 100),
          jsonb_build_object(
            'budget_book_id', NEW.budget_book_id,
            'message_id', NEW.id,
            'sender_id', NEW.user_id
          )
        );
      END IF;
    END LOOP;
  END IF;

  -- 4. Notify everyone else (if not already notified by mention)
  -- For now, simple logic: all members of the book except the sender and those already mentioned
  FOR recipient_id IN
    SELECT user_id
    FROM public.budget_book_members
    WHERE budget_book_id = NEW.budget_book_id
      AND user_id != NEW.user_id
      AND NOT (NEW.mentions ? user_id::TEXT)
  LOOP
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      recipient_id,
      'chat_message',
      'New message in ' || book_name,
      sender_name || ': ' || LEFT(NEW.content, 100),
      jsonb_build_object(
        'budget_book_id', NEW.budget_book_id,
        'message_id', NEW.id,
        'sender_id', NEW.user_id
      )
    );
  END LOOP;

  RETURN NEW;
END;
$$;

-- Trigger for chat notifications
DROP TRIGGER IF EXISTS on_chat_message_created ON public.chat_messages;
CREATE TRIGGER on_chat_message_created
  AFTER INSERT ON public.chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_chat_notification();

-- Add chat bucket to storage
INSERT INTO storage.buckets (id, name, public) VALUES ('chat_attachments', 'chat_attachments', false) ON CONFLICT DO NOTHING;

-- Storage policies for chat_attachments bucket
CREATE POLICY "Chat members can upload attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);

CREATE POLICY "Chat members can view attachments"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'chat_attachments' AND
  (SELECT public.is_budget_book_member(auth.uid(), (storage.foldername(name))[1]::uuid))
);
