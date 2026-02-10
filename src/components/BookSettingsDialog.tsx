import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Table, Lock, Activity, Download } from "lucide-react";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";

interface BookSettingsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const BookSettingsDialog = ({ open, onOpenChange }: BookSettingsDialogProps) => {
    const { currentBudgetBook, refreshBudgetBooks } = useBudgetBook();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [isFrozen, setIsFrozen] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    // Initialize frozen state from book data
    useEffect(() => {
        if (currentBudgetBook) {
            // @ts-ignore - status column might not be in types yet if migration hasn't run
            setIsFrozen(currentBudgetBook.status === 'frozen');
        }
    }, [currentBudgetBook]);

    const handleFreezeToggle = async (checked: boolean) => {
        if (!currentBudgetBook) return;

        try {
            const newStatus = checked ? 'frozen' : 'active';
            const { error } = await supabase
                .from('budget_books')
                .update({ status: newStatus } as any) // Type assertion until types are updated
                .eq('id', currentBudgetBook.id);

            if (error) throw error;

            setIsFrozen(checked);
            toast.success(checked ? "Book frozen successfully" : "Book unfrozen successfully");
            refreshBudgetBooks(); // Refresh context to propagate changes
        } catch (error: any) {
            toast.error("Failed to update book status: " + error.message);
            // Revert toggle if failed
            setIsFrozen(!checked);
        }
    };

    const fetchExportData = async (monthsBack: number | null) => {
        if (!currentBudgetBook) return [];

        let query = supabase
            .from('transactions')
            .select(`
            *,
            profiles!user_id (full_name),
            categories!category_id (name),
            subcategories!subcategory_id (name)
        `)
            .eq('budget_book_id', currentBudgetBook.id)
            .order('transaction_date', { ascending: false });

        if (monthsBack) {
            const date = new Date();
            date.setMonth(date.getMonth() - monthsBack);
            query = query.gte('transaction_date', date.toISOString());
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
    };

    const exportPDF = async () => {
        if (!currentBudgetBook) return;
        setExportLoading(true);
        try {
            const isStandard = currentBudgetBook.book_type === 'standard';
            // Standard = 3 months, Event = All time (null)
            const data = await fetchExportData(isStandard ? 3 : null);

            const doc = new jsPDF();

            doc.setFontSize(18);
            doc.text(currentBudgetBook.name + " - Ledger", 14, 22);

            doc.setFontSize(11);
            doc.text("Generated on: " + format(new Date(), "PPpp"), 14, 30);

            const tableData = data.map((t: any) => [
                format(new Date(t.transaction_date), "MMM d, yyyy"),
                t.profiles?.full_name || 'Unknown',
                t.categories?.name || '-',
                t.subcategories?.name || '-',
                t.description || '-',
                t.type?.toUpperCase(),
                t.amount.toLocaleString(undefined, { style: 'currency', currency: t.currency })
            ]);

            autoTable(doc, {
                head: [['Date', 'User', 'Category', 'Subcategory', 'Description', 'Type', 'Amount']],
                body: tableData,
                startY: 40,
            });

            doc.save(`${currentBudgetBook.name}_ledger.pdf`);
            toast.success("PDF Downloaded");
        } catch (error: any) {
            toast.error("Export failed: " + error.message);
        } finally {
            setExportLoading(false);
        }
    };

    const exportExcel = async () => {
        if (!currentBudgetBook) return;
        setExportLoading(true);
        try {
            const isStandard = currentBudgetBook.book_type === 'standard';
            const data = await fetchExportData(isStandard ? 3 : null);

            const rows = data.map((t: any) => ({
                Date: format(new Date(t.transaction_date), "yyyy-MM-dd"),
                User: t.profiles?.full_name || 'Unknown',
                Category: t.categories?.name || '-',
                Subcategory: t.subcategories?.name || '-',
                Description: t.description || '-',
                Type: t.type,
                Amount: t.amount,
                Currency: t.currency
            }));

            const ws = XLSX.utils.json_to_sheet(rows);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Transactions");
            XLSX.writeFile(wb, `${currentBudgetBook.name}_ledger.xlsx`);
            toast.success("Excel Downloaded");
        } catch (error: any) {
            toast.error("Export failed: " + error.message);
        } finally {
            setExportLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Book Settings</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="general" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="general">General</TabsTrigger>
                        <TabsTrigger value="export">Export Data</TabsTrigger>
                    </TabsList>

                    <TabsContent value="general" className="space-y-4 pt-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-2">
                                    <Lock className="h-5 w-5 text-muted-foreground" />
                                    <CardTitle className="text-base">Freeze Book</CardTitle>
                                </div>
                                <CardDescription>
                                    Prevent any further updates to this book (Read-only mode).
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex items-center justify-between">
                                <Label htmlFor="freeze-mode">Frozen State</Label>
                                <Switch
                                    id="freeze-mode"
                                    checked={isFrozen}
                                    onCheckedChange={handleFreezeToggle}
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="export" className="space-y-4 pt-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-2">
                                    <Download className="h-5 w-5 text-muted-foreground" />
                                    <CardTitle className="text-base">Export Ledger</CardTitle>
                                </div>
                                <CardDescription>
                                    Download transaction history as PDF or Excel.
                                    {currentBudgetBook?.book_type === 'standard' ? ' (Last 3 Months)' : ' (All Time)'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Button variant="outline" className="w-full justify-start gap-2" onClick={exportPDF} disabled={exportLoading}>
                                    <FileText className="h-4 w-4" />
                                    Download PDF
                                </Button>
                                <Button variant="outline" className="w-full justify-start gap-2" onClick={exportExcel} disabled={exportLoading}>
                                    <Table className="h-4 w-4" />
                                    Download Excel
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
};
