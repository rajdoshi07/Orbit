import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InviteRequest {
  budgetBookId: string;
  email: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      throw new Error("Unauthorized");
    }

    const { budgetBookId, email }: InviteRequest = await req.json();

    // Check if user is admin of this budget book
    const { data: membership, error: membershipError } = await supabaseClient
      .from("budget_book_members")
      .select("role")
      .eq("budget_book_id", budgetBookId)
      .eq("user_id", user.id)
      .single();

    if (membershipError || membership.role !== "admin") {
      throw new Error("Only admins can invite members");
    }

    // Get budget book name
    const { data: budgetBook, error: bookError } = await supabaseClient
      .from("budget_books")
      .select("name")
      .eq("id", budgetBookId)
      .single();

    if (bookError) throw bookError;

    // Create invite
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

    const { data: invite, error: inviteError } = await supabaseClient
      .from("budget_book_invites")
      .insert({
        budget_book_id: budgetBookId,
        email: email,
        invited_by: user.id,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (inviteError) throw inviteError;

    // In a real implementation, you would send an email here using a service like Resend
    // For now, we'll just return the invite token
    const inviteLink = `${req.headers.get("origin")}/accept-invite?token=${invite.token}`;

    console.log(`Invite created for ${email} to join ${budgetBook.name}`);
    console.log(`Invite link: ${inviteLink}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Invite created successfully",
        inviteLink,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-budget-book-invite:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);