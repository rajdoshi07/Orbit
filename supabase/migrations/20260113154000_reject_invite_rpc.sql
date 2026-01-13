
-- Function to securely reject (delete) an invite by ID
CREATE OR REPLACE FUNCTION public.reject_invite(invite_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  invite_email TEXT;
  notif_id UUID;
BEGIN
  -- 1. Get the email associated with the invite
  SELECT email INTO invite_email
  FROM public.budget_book_invites
  WHERE id = invite_id;

  -- 2. Verify that the CURRENT USER matches the email (simple ownership check)
  -- Or if we want strict security, we check if auth.email() matches invite_email
  -- BUT auth.users email might require lookup.
  -- Simplified: If the user has a notification for this invite, they are the target.
  
  -- Let's rely on finding a Notification that links this invite to the current user.
  -- Better: Check if auth.users(id).email matches invites.email.
  
  IF invite_email IS NULL THEN
    RAISE EXCEPTION 'Invite not found';
  END IF;

  IF (SELECT email FROM auth.users WHERE id = auth.uid()) <> invite_email THEN
    RAISE EXCEPTION 'Not authorized to reject this invite';
  END IF;

  -- 3. Delete the invite
  DELETE FROM public.budget_book_invites WHERE id = invite_id;
  
  -- 4. Delete the notification as well (optional, trigger might cascade but safe to do here)
  -- Actually, notification references user_id, no FK to invite.
  -- We should delete notifications related to this invite.
  DELETE FROM public.notifications 
  WHERE type = 'invite_received' 
  AND user_id = auth.uid() 
  AND (data->>'invite_id')::UUID = invite_id;

END;
$$;
