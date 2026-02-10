import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get optional transaction_id from request body
    const { transaction_id } = await req.json().catch(() => ({}));

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(transaction_id
      ? `Processing recurring transaction ${transaction_id}...`
      : 'Processing all due recurring transactions...');

    // Get all active recurring transactions that are due for execution
    const now = new Date().toISOString();

    let query = supabase
      .from('recurring_transactions')
      .select('*, budget_books!inner(status)')
      .eq('is_active', true)
      .neq('budget_books.status', 'frozen');

    // If transaction_id provided, process only that transaction
    // Otherwise, process all transactions due for execution
    if (transaction_id) {
      query = query.eq('id', transaction_id);
    } else {
      query = query.lte('next_execution_at', now);
    }

    const { data: dueTransactions, error: fetchError } = await query;

    if (fetchError) {
      console.error('Error fetching due transactions:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${dueTransactions?.length || 0} due transactions`);

    let processedCount = 0;
    let errorCount = 0;

    // Process each due transaction
    for (const recurring of dueTransactions || []) {
      try {
        console.log(`Processing recurring transaction ${recurring.id}`);

        // Create the actual transaction
        const { error: insertError } = await supabase
          .from('transactions')
          .insert({
            user_id: recurring.user_id,
            budget_book_id: recurring.budget_book_id,
            type: recurring.type,
            amount: recurring.amount,
            currency: recurring.currency,
            category_id: recurring.category_id,
            subcategory_id: recurring.subcategory_id,
            description: recurring.description || `Recurring: ${recurring.description}`,
            transaction_date: new Date().toISOString(),
            converted_amount: recurring.amount, // Assuming same currency for now
          });

        if (insertError) {
          console.error(`Error creating transaction for ${recurring.id}:`, insertError);
          errorCount++;
          continue;
        }

        // Calculate next execution date
        const currentExecution = new Date(recurring.next_execution_at);
        let nextExecution = new Date(currentExecution);

        switch (recurring.frequency) {
          case 'daily':
            nextExecution.setDate(nextExecution.getDate() + 1);
            break;
          case 'weekly':
            nextExecution.setDate(nextExecution.getDate() + 7);
            break;
          case 'monthly':
            // Safe month addition that handles end-of-month dates correctly
            // e.g., Jan 31 → Feb 28/29, not March 2/3
            const currentDay = nextExecution.getDate();
            nextExecution.setMonth(nextExecution.getMonth() + 1);

            // If the day changed (overflow occurred), set to last day of previous month
            if (nextExecution.getDate() !== currentDay) {
              nextExecution.setDate(0); // Sets to last day of previous month
            }
            break;
        }

        // Check if we've passed the end date
        const shouldDeactivate = recurring.end_date && new Date(recurring.end_date) < nextExecution;

        // Update the recurring transaction
        const { error: updateError } = await supabase
          .from('recurring_transactions')
          .update({
            last_executed_at: new Date().toISOString(),
            next_execution_at: nextExecution.toISOString(),
            is_active: shouldDeactivate ? false : true,
          })
          .eq('id', recurring.id);

        if (updateError) {
          console.error(`Error updating recurring transaction ${recurring.id}:`, updateError);
          errorCount++;
          continue;
        }

        processedCount++;
        console.log(`Successfully processed recurring transaction ${recurring.id}`);
      } catch (error) {
        console.error(`Error processing transaction ${recurring.id}:`, error);
        errorCount++;
      }
    }

    const result = {
      success: true,
      message: `Processed ${processedCount} recurring transactions`,
      processed: processedCount,
      errors: errorCount,
      total: dueTransactions?.length || 0,
    };

    console.log('Processing complete:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in process-recurring-transactions:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
