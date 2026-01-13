import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "https://esm.sh/resend@2.0.0";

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

    // Send email using Resend
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const origin = req.headers.get("origin") || req.headers.get("referer") || "https://your-app-url.com";
    const inviteLink = `${origin}/accept-invite?token=${invite.token}`;

    if (resendApiKey) {
      try {
        const resend = new Resend(resendApiKey);
        await resend.emails.send({
          from: 'Family Finance <onboarding@resend.dev>',
          to: [email],
          subject: `You've been invited to join "${budgetBook.name}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Budget Book Invitation</h2>
              <p>You've been invited to join <strong>${budgetBook.name}</strong> on Family Finance.</p>
              <p>Click the button below to accept the invitation:</p>
              <a href="${inviteLink}" style="display: inline-block; padding: 12px 24px; background-color: #0066cc; color: white; text-decoration: none; border-radius: 5px; margin: 16px 0;">Accept Invitation</a>
              <p style="color: #666; font-size: 14px;">Or copy and paste this link into your browser:</p>
              <p style="color: #666; font-size: 14px; word-break: break-all;">${inviteLink}</p>
              <p style="color: #999; font-size: 12px; margin-top: 32px;">This invitation will expire in 7 days.</p>
            </div>
          `,
        });
        console.log(`Email sent to ${email} for budget book ${budgetBook.name}`);
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
        // Continue even if email fails - user can still use the invite link
      }
    } else {
      console.error("RESEND_API_KEY is missing. Skipping email sending.");
    }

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