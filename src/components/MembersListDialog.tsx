import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { useBudgetBook } from "@/contexts/BudgetBookContext";

interface MembersListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const MembersListDialog = ({
  open,
  onOpenChange,
}: MembersListDialogProps) => {
  const { currentBudgetBook } = useBudgetBook();

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['budget-book-members', currentBudgetBook?.id],
    queryFn: async () => {
      if (!currentBudgetBook) return [];
      
      const { data, error } = await supabase
        .from('budget_book_members')
        .select('*, profiles!budget_book_members_user_id_fkey(*)')
        .eq('budget_book_id', currentBudgetBook.id);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!currentBudgetBook,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Budget Book Members</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Total Members: {members.length}
          </p>
        </DialogHeader>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-3">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : members.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No members found</div>
            ) : (
              members.map((member) => (
                <Card
                  key={member.id}
                  className="p-4 hover:bg-accent/5 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={member.profiles?.avatar_url || undefined} />
                      <AvatarFallback className="text-lg font-semibold">
                        {member.profiles?.full_name?.[0] || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-semibold text-base">{member.profiles?.full_name}</p>
                      <Badge variant="outline" className="text-xs mt-1 capitalize">
                        {member.role}
                      </Badge>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
