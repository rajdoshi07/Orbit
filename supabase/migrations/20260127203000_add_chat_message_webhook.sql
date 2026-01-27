
-- Trigger function to call the notification edge function when a chat message is created
CREATE OR REPLACE FUNCTION public.handle_chat_message_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Call the broadcast-notification edge function
  -- Note: The URL is derived from the project reference
  PERFORM
    net.http_post(
      url := 'https://ankueldscrzcnorzexjz.supabase.co/functions/v1/broadcast-notification',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('request.jwt.claims', true)::jsonb->>'role_key' -- Fallback to service role if possible, or just hardcode if needed for dev
      ),
      body := jsonb_build_object(
        'record', row_to_json(NEW),
        'type', 'INSERT',
        'table', 'chat_messages'
      )
    );
  
  RETURN NEW;
END;
$$;

-- Trigger for new chat messages
DROP TRIGGER IF EXISTS on_chat_message_created_notify ON public.chat_messages;
CREATE TRIGGER on_chat_message_created_notify
  AFTER INSERT ON public.chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_chat_message_notification();
