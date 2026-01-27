
-- Function to securely accept an invite by token
CREATE OR REPLACE FUNCTION public.accept_invite_by_token(token_text TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  invite_row public.budget_book_invites%ROWTYPE;
BEGIN
  -- 1. Get and validate the invite
  SELECT * INTO invite_row
  FROM public.budget_book_invites
  WHERE token = token_text
    AND used_at IS NULL;

  IF invite_row.id IS NULL THEN
    RAISE EXCEPTION 'Invalid or already used invite token';
  END IF;

  IF invite_row.expires_at < now() THEN
    RAISE EXCEPTION 'This invitation has expired';
  END IF;

  -- 2. Add the user as a member
  -- Note: role matches the default 'member'
  INSERT INTO public.budget_book_members (budget_book_id, user_id, role)
  VALUES (invite_row.budget_book_id, auth.uid(), 'member'::app_role)
  ON CONFLICT (budget_book_id, user_id) DO NOTHING;

  -- 3. Mark the invite as used
  UPDATE public.budget_book_invites
  SET used_at = now()
  WHERE id = invite_row.id;

  -- 4. Clean up any notifications for this user related to this invite
  DELETE FROM public.notifications
  WHERE user_id = auth.uid()
    AND type = 'invite_received'
    AND (data->>'token' = token_text OR (data->>'invite_id')::UUID = invite_row.id);

  RETURN invite_row.budget_book_id;
END;
$$;
