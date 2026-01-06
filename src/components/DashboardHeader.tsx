import { Button } from "@/components/ui/button";
import { Zap, LogOut, Circle, Banknote } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { BudgetBookSelector } from "./BudgetBookSelector";
import { CreateBudgetBookDialog } from "./CreateBudgetBookDialog";
import { InviteMemberDialog } from "./InviteMemberDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState } from "react";


export const DashboardHeader = () => {
  const navigate = useNavigate();
  const MODERN_STROKE_WIDTH = 2;
  const { signOut, user } = useAuth();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    toast.success("Logged out successfully");
    navigate("/");
  };

  return (
    <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 4px)' }}>
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">


          <div className="flex items-center gap-3">
            {/* 2. Text Container */}
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-0">
                <div className="flex flex-col justify-center -ml-1">
                  <span className="text-3xl font-black text-black tracking-tight leading-none italic font-poppins flex items-center">
                    <div className="relative inline-flex items-center justify-center mr-[1px]">
                      <span className="text-4xl text-black">O</span>
                      <div className="absolute inset-0 w-full h-full animate-[spin_3s_linear_infinite]">
                        <Circle className="fill-warning text-warning h-2 w-2 absolute -top-1 left-1/2 -translate-x-1/2" />
                      </div>
                    </div>
                    rbit
                  </span>
                </div>
              </div>
            </div>

          </div>










          <div className="flex items-center gap-2">
            <BudgetBookSelector />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Avatar className="h-8 w-8 transition-transform hover:scale-110">
                    <AvatarImage src={user?.user_metadata?.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {user?.email?.substring(0, 2).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user?.user_metadata?.full_name || 'User'}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setCreateDialogOpen(true)}>
                  Create Budget Book
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setInviteDialogOpen(true)}>
                  Invite Member
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <CreateBudgetBookDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
      <InviteMemberDialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen} />
    </header >
  );
};
