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
      
      // Get budget book members
      const { data: membersData, error: membersError } = await supabase
        .from('budget_book_members')
        .select('*')
        .eq('budget_book_id', currentBudgetBook.id);
      
      if (membersError) throw membersError;
      if (!membersData || membersData.length === 0) return [];
      
      // Get profiles for these members
      const userIds = membersData.map(m => m.user_id);
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);
      
      if (profilesError) throw profilesError;
      
      // Combine the data
      return membersData.map(member => ({
        ...member,
        profile: profilesData?.find(p => p.id === member.user_id)
      }));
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
                      <AvatarImage src={member.profile?.avatar_url || undefined} />
                      <AvatarFallback className="text-lg font-semibold">
                        {member.profile?.full_name?.[0] || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-semibold text-base">{member.profile?.full_name}</p>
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
