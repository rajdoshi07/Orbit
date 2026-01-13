import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface TopSpenderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    spenders: Array<{
        id: string;
        name: string;
        amount: number;
        avatar?: string;
    }>;
}

export const TopSpenderDialog = ({ open, onOpenChange, spenders }: TopSpenderDialogProps) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Spending by Member</DialogTitle>
                </DialogHeader>
                <div className="mt-4 space-y-4">
                    {spenders.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No expenses recorded yet.
                        </div>
                    ) : (
                        spenders.map((spender, index) => (
                            <div
                                key={spender.id}
                                className="flex items-center justify-between p-3 rounded-lg bg-accent/5 border border-border/50"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                                        {index + 1}
                                    </div>
                                    <Avatar className="h-10 w-10">
                                        <AvatarFallback>{spender.name[0]}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold">{spender.name}</p>
                                        <p className="text-xs text-muted-foreground">Total Contributed</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-lg text-warning">{formatCurrency(spender.amount)}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};
