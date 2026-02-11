import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RecurringTransaction {
  id: string;
  user_id: string;
  budget_book_id: string;
  type: 'income' | 'expense' | 'investment';
  amount: number;
  currency: string;
  category_id?: string;
  subcategory_id?: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  next_execution_at: string;
  last_executed_at?: string;
  is_active: boolean;
  end_date?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transaction_id } = await req.json().catch(() => ({}));
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(transaction_id
      ? `Processing recurring transaction ${transaction_id}...`
      : 'Processing all due recurring transactions...');

    const now = new Date().toISOString();

    let query = supabase
      .from('recurring_transactions')
      .select('*, budget_books!inner(status)')
      .eq('is_active', true)
      .neq('budget_books.status', 'frozen');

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

    for (const recurring of (dueTransactions as RecurringTransaction[]) || []) {
      try {
        console.log(`Processing recurring transaction ${recurring.id}`);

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
            converted_amount: recurring.amount,
          });

        if (insertError) {
          console.error(`Error creating transaction for ${recurring.id}:`, insertError);
          errorCount++;
          continue;
        }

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
            const currentDay = nextExecution.getDate();
            nextExecution.setMonth(nextExecution.getMonth() + 1);
            if (nextExecution.getDate() !== currentDay) {
              nextExecution.setDate(0);
            }
            break;
        }

        const shouldDeactivate = recurring.end_date && new Date(recurring.end_date) < nextExecution;

        const { error: updateError } = await supabase
          .from('recurring_transactions')
          .update({
            last_executed_at: new Date().toISOString(),
            next_execution_at: nextExecution.toISOString(),
            is_active: !shouldDeactivate,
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

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in process-recurring-transactions:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

