import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBudgetBooks } from "@/hooks/useBudgetBooks";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { UserPlus } from "lucide-react";

export const InviteMemberDialog = () => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const { inviteMember, isInviting } = useBudgetBooks();
  const { currentBudgetBook } = useBudgetBook();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !currentBudgetBook) return;

    inviteMember(
      { budgetBookId: currentBudgetBook.id, email },
      {
        onSuccess: () => {
          setEmail("");
          setOpen(false);
        },
      }
    );
  };

  if (!currentBudgetBook) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <UserPlus className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Invite Member</DialogTitle>
            <DialogDescription>
              Send an invite to add a member to "{currentBudgetBook.name}"
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="member@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isInviting}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isInviting || !email.trim()}>
              {isInviting ? "Sending..." : "Send Invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};