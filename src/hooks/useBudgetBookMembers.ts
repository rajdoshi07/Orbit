import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BudgetBookMember {
    id: string;
    budget_book_id: string;
    user_id: string;
    role: string;
    profiles?: {
        full_name: string;
        avatar_url: string | null;
    };
}

export const useBudgetBookMembers = (budgetBookId: string | undefined) => {
    return useQuery({
        queryKey: ["budget-book-members", budgetBookId],
        queryFn: async () => {
            if (!budgetBookId) return [];

            const { data, error } = await supabase
                .from("budget_book_members")
                .select(`
          *,
          profiles!user_id (id, full_name, avatar_url)
        `)
                .eq("budget_book_id", budgetBookId);

            if (error) throw error;
            return (data as any) as BudgetBookMember[];
        },
        enabled: !!budgetBookId,
    });
};
