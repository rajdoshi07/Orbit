import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { Button } from "./ui/button";
import { Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState } from "react";

interface MembersListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const MembersListDialog = ({
  open,
  onOpenChange,
}: MembersListDialogProps) => {
  const { currentBudgetBook } = useBudgetBook();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [memberToRemove, setMemberToRemove] = useState<string | null>(null);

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

  const currentUserRole = members.find(m => m.user_id === user?.id)?.role;
  const isAdmin = currentUserRole === 'admin';

  const handleRemoveMember = async (memberId: string) => {
    try {
      const { error } = await supabase
        .from('budget_book_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      toast.success("Member removed successfully");
      queryClient.invalidateQueries({ queryKey: ['budget-book-members', currentBudgetBook?.id] });
      setMemberToRemove(null);
    } catch (error: any) {
      toast.error("Failed to remove member: " + error.message);
    }
  };

  return (
    <>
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

                      {isAdmin && member.user_id !== user?.id && currentBudgetBook?.status !== 'frozen' && (
                        <AlertDialog open={memberToRemove === member.id} onOpenChange={(open) => !open && setMemberToRemove(null)}>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => setMemberToRemove(member.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove Member?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to remove <b>{member.profile?.full_name}</b> from this budget book? they will lose access immediately.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleRemoveMember(member.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
};
