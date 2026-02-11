import { Button } from "@/components/ui/button";
import { Zap, LogOut, Circle, Banknote, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import OrbitLogo from './OrbitLogo';
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { BudgetBookSelector } from "./BudgetBookSelector";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState, lazy, Suspense } from "react";
import { NotificationCenter } from "./NotificationCenter";

// Lazy load dialogs
const CreateBudgetBookDialog = lazy(() => import("./CreateBudgetBookDialog").then(m => ({ default: m.CreateBudgetBookDialog })));
const InviteMemberDialog = lazy(() => import("./InviteMemberDialog").then(m => ({ default: m.InviteMemberDialog })));
const BookSettingsDialog = lazy(() => import("./BookSettingsDialog").then(m => ({ default: m.BookSettingsDialog })));
const ChatDialog = lazy(() => import("./ChatDialog").then(m => ({ default: m.ChatDialog })));


export const DashboardHeader = () => {
  const navigate = useNavigate();
  const MODERN_STROKE_WIDTH = 2;
  const { signOut, user } = useAuth();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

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
                <OrbitLogo />
              </div>
            </div>

          </div>










          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="relative rounded-full text-muted-foreground hover:text-primary transition-colors"
              onClick={() => setChatOpen(true)}
            >
              <MessageSquare className="h-5 w-5" />
            </Button>
            <BudgetBookSelector />
            <NotificationCenter />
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
                <DropdownMenuItem onClick={() => setSettingsDialogOpen(true)}>
                  Book Settings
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

      <Suspense fallback={null}>
        <CreateBudgetBookDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
        <InviteMemberDialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen} />
        <BookSettingsDialog open={settingsDialogOpen} onOpenChange={setSettingsDialogOpen} />
        <ChatDialog
          open={chatOpen}
          onOpenChange={setChatOpen}
          onTransactionClick={(id) => {
            setChatOpen(false);
            navigate(`/transactions?highlight=${id}`);
          }}
        />
      </Suspense>
    </header>
  );
};

export default DashboardHeader;
