import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";
import * as djwt from "https://deno.land/x/djwt@v3.0.1/mod.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Gets a Google OAuth2 access token for the FCM v1 API using djwt.
 */
async function getAccessToken(serviceAccount: any): Promise<string> {
    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + 3600;

    const payload = {
        iss: serviceAccount.client_email,
        sub: serviceAccount.client_email,
        aud: "https://oauth2.googleapis.com/token",
        iat,
        exp,
        scope: "https://www.googleapis.com/auth/cloud-platform",
    };

    const privateKey = serviceAccount.private_key;

    // Convert PEM to CryptoKey
    const pemContents = privateKey.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\n|\r/g, "");
    const binaryKey = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));
    const cryptoKey = await crypto.subtle.importKey(
        "pkcs8",
        binaryKey,
        {
            name: "RSASSA-PKCS1-v1_5",
            hash: "SHA-256",
        },
        false,
        ["sign"]
    );

    const jwt = await djwt.create({ alg: "RS256", typ: "JWT" }, payload, cryptoKey);

    const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
            grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
            assertion: jwt,
        }),
    });

    const data = await response.json();
    if (!data.access_token) {
        throw new Error(`Failed to get access token: ${JSON.stringify(data)}`);
    }
    return data.access_token;
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const serviceAccountJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");

        if (!serviceAccountJson) {
            throw new Error("FIREBASE_SERVICE_ACCOUNT secret is not set in Supabase Settings!");
        }

        const serviceAccount = JSON.parse(serviceAccountJson);
        const projectId = serviceAccount.project_id;

        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        const payload = await req.json();

        // Payload from Supabase Webhook (INSERT or UPDATE on transactions or chat_messages)
        const { record, type, table } = payload;

        if (table !== 'transactions' && table !== 'chat_messages') {
            return new Response(JSON.stringify({ message: `Table ${table} is not supported` }), { headers: corsHeaders });
        }

        if (type !== 'INSERT' && type !== 'UPDATE' && type !== 'DELETE') {
            return new Response(JSON.stringify({ message: "Only INSERT/UPDATE/DELETE are supported" }), { headers: corsHeaders });
        }

        const recordData = type === 'DELETE' ? payload.old_record : payload.record;
        const { budget_book_id, user_id } = recordData;

        let title = '';
        let body = '';
        let data = { budget_book_id };

        if (table === 'transactions') {
            const { amount, currency, description, type: transType, category_id, transaction_date } = recordData;

            // Get sender and category info
            const [{ data: sender }, { data: category }] = await Promise.all([
                supabase.from('profiles').select('full_name').eq('id', user_id).single(),
                category_id
                    ? supabase.from('categories').select('name').eq('id', category_id).single()
                    : Promise.resolve({ data: null })
            ]);

            const senderName = sender?.full_name || 'Family member';
            const categoryName = category?.name || 'Uncategorized';

            // Format time (HH:MM AM/PM)
            const timeStr = transaction_date
                ? new Date(transaction_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
                : '';

            let action = '';
            if (type === 'DELETE') {
                action = 'deleted';
                title = `Transaction Deleted in Orbit`;
            } else {
                action = type === 'INSERT' ? 'added' : 'updated';
                title = `${type === 'INSERT' ? 'New' : 'Updated'} ${transType} in Orbit`;
            }

            body = `${senderName} ${action} "${description || 'No description'}" in ${categoryName} for ${currency} ${amount}${timeStr ? ` at ${timeStr}` : ''}`;
            data = { ...data, transaction_id: recordData.id } as any;
        } else if (table === 'chat_messages') {
            // Chat message notification
            const { content } = recordData;

            // Get sender name
            const { data: sender } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', user_id)
                .single();

            const senderName = sender?.full_name || 'Family member';
            title = `New message from ${senderName}`;
            body = content && content.length > 100 ? `${content.substring(0, 97)}...` : content || 'Shared an attachment';
            data = { ...data, message_id: recordData.id } as any;
        }

        // 1. Get other members of this budget book
        const { data: members, error: membersError } = await supabase
            .from('budget_book_members')
            .select('user_id')
            .eq('budget_book_id', budget_book_id)
            .neq('user_id', user_id);

        if (membersError) throw membersError;
        if (!members || members.length === 0) {
            console.log("No other members in this budget book to notify.");
            return new Response(JSON.stringify({ message: "No other members to notify" }), { headers: corsHeaders });
        }

        // 2. Fetch FCM tokens for those members
        const { data: tokenRecords, error: tokensError } = await supabase
            .from('fcm_tokens' as any)
            .select('token')
            .in('user_id', members.map(m => m.user_id));

        if (tokensError) throw tokensError;
        const tokens = tokenRecords?.map((r: any) => r.token).filter(Boolean);

        if (!tokens || tokens.length === 0) {
            console.log("No active push tokens found for other members.");
            return new Response(JSON.stringify({ message: "No active FCM tokens found for other members" }), { headers: corsHeaders });
        }

        // 4. Get FCM Access Token
        const accessToken = await getAccessToken(serviceAccount);

        // 5. Send notifications
        console.log(`Sending to ${tokens.length} devices...`);
        const results = await Promise.all(tokens.map(async (token) => {
            try {
                const response = await fetch(
                    `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${accessToken}`,
                        },
                        body: JSON.stringify({
                            message: {
                                token: token,
                                notification: { title, body },
                                data,
                                android: {
                                    priority: "high",
                                    notification: {
                                        sound: "default",
                                        click_action: table === 'chat_messages' ? "OPEN_CHAT" : "OPEN_DASHBOARD"
                                    }
                                }
                            },
                        }),
                    }
                );
                return await response.json();
            } catch (err) {
                return { error: (err as any).message };
            }
        }));

        console.log("Broadcast Results:", JSON.stringify(results));

        return new Response(JSON.stringify({ success: true, results }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });

    } catch (error) {
        console.error("Broadcast Logic Error:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }
});
