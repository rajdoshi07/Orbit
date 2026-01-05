import { Button } from "@/components/ui/button";
import { ArrowBigUp, ArrowUp, ArrowUpFromDot, ChevronsUp, Circle, CircleArrowOutUpRight, CircleChevronUp, CircleDashed, CircleDollarSign, CircleDotDashed, CircleFadingArrowUp, CircleMinus, CirclePlus, Currency, DollarSign, Dot, IndianRupee, LogOut, Settings, Shield, Sprout, Sunrise, Waypoints } from "lucide-react";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { Line, LineChart } from "recharts";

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
    <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">


          <div className="flex items-center gap-1">

            {/* 1. Logo Container (Fixed Size and Alignment) */}
            <div
              // Set a small, fixed size using Tailwind units (h-8 w-8)
              className="relative flex items-center justify-center h-8 w-8 bottom-2"
            >


              {/* <Circle
                className="h-4 w-4 text-success absolute right-5 top-4"
                strokeWidth={2}
                fill="currentColor"
              />

             <Circle
                className="h-4 w-4 text-success absolute left-5 bottom-4"
                strokeWidth={2}
                fill="currentColor"
              />  */}

              {/* <Sunrise
                className="h-7 w-7 text-primary absolute rotate-45 text-warning"
                strokeWidth={2}
                fill="currentColor"
              /> */}


        

            </div>

            {/* 2. Text Container (Aligned with Logo) */}
            <div className="flex flex-col justify-center">

              {/* Heading: Sleek, high-impact style */}
              <h1 className="text-2xl font-black text-success tracking-tight leading-none italic">
                <span>Cash</span><span className="text-warning text-4xl ">/</span><span className="text-primary">Beam</span>
              </h1>

              {/* Subtitle: Subdued and clean */}
              <p className="text-xs font-light text-gray-500 mt-0.5">
                {user?.email}
              </p>
            </div>
          </div>









          <div className="flex items-center gap-2">
            <BudgetBookSelector />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Settings className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setCreateDialogOpen(true)}>
                  Create Budget Book
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setInviteDialogOpen(true)}>
                  Invite Member
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      <CreateBudgetBookDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
      <InviteMemberDialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen} />
    </header>
  );
};
