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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting recurring transactions processing...');

    // Get all active recurring transactions that are due for execution
    const now = new Date().toISOString();
    const { data: dueTransactions, error: fetchError } = await supabase
      .from('recurring_transactions')
      .select('*')
      .eq('is_active', true)
      .lte('next_execution_at', now);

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
            nextExecution.setMonth(nextExecution.getMonth() + 1);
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
