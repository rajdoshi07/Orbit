
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useCategories, useSubcategories } from "@/hooks/useCategories";
import { useUpdateTransaction, Transaction, TransactionType } from "@/hooks/useTransactions";
import { useBudgetBook } from "@/contexts/BudgetBookContext";
import { Paperclip, Camera, X, FileIcon, Loader2, Save, Pencil } from "lucide-react";
import { attachmentService } from "@/lib/attachmentService";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface EditTransactionDialogProps {
    transaction: Transaction | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const EditTransactionDialog = ({ transaction, open, onOpenChange }: EditTransactionDialogProps) => {
    const { currentBudgetBook } = useBudgetBook();
    const [amount, setAmount] = useState("");
    const [description, setDescription] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedSubcategory, setSelectedSubcategory] = useState("");
    const [date, setDate] = useState("");
    const [time, setTime] = useState("");

    const [attachment, setAttachment] = useState<{ blob: Blob; fileName: string; previewUrl: string } | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [existingAttachmentUrl, setExistingAttachmentUrl] = useState<string | null>(null);
    const [existingThumbnailUrl, setExistingThumbnailUrl] = useState<string | null>(null);
    const [isExistingThumbnailLoading, setIsExistingThumbnailLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { data: categories = [] } = useCategories();
    const { data: subcategories = [] } = useSubcategories(selectedCategory);
    const updateTransaction = useUpdateTransaction();

    useEffect(() => {
        if (transaction && open) {
            setAmount(transaction.amount.toString());
            setDescription(transaction.description || "");
            setSelectedCategory(transaction.category_id || "");
            setSelectedSubcategory(transaction.subcategory_id || "");
            setExistingAttachmentUrl(transaction.attachment_url);
            setAttachment(null);
            setExistingThumbnailUrl(null);

            const tDate = new Date(transaction.transaction_date);
            setDate(tDate.toLocaleDateString('en-CA'));
            setTime(tDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));

            if (transaction.attachment_url && transaction.attachment_url.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
                setIsExistingThumbnailLoading(true);
                const publicUrl = attachmentService.getPublicUrl(transaction.attachment_url);
                setExistingThumbnailUrl(publicUrl);
                setIsExistingThumbnailLoading(false);
            }
        }
    }, [transaction, open]);

    const filteredCategories = categories.filter(cat => cat.type === transaction?.type);

    const handleTakePhoto = async () => {
        const result = await attachmentService.takePhoto();
        if (result) {
            if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
            const previewUrl = URL.createObjectURL(result.blob);
            setAttachment({ ...result, previewUrl });
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error("File size exceeds 5MB limit");
                return;
            }
            if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
            const previewUrl = URL.createObjectURL(file);
            setAttachment({ blob: file, fileName: file.name, previewUrl });
        }
    };

    const removeNewAttachment = () => {
        if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
        setAttachment(null);
    };

    const removeExistingAttachment = () => {
        setExistingAttachmentUrl(null);
        setExistingThumbnailUrl(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!transaction) return;

        if (!selectedCategory) {
            toast.error("Please select a category");
            return;
        }

        const parsedAmount = parseFloat(amount);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            toast.error("Please enter a valid amount");
            return;
        }

        try {
            const transactionDate = new Date(`${date}T${time}`).toISOString();
            let attachment_url = existingAttachmentUrl;

            if (attachment && currentBudgetBook) {
                setIsUploading(true);
                const result = await attachmentService.uploadFile(
                    attachment.blob,
                    currentBudgetBook.id,
                    attachment.fileName
                );
                if (result) {
                    attachment_url = result.path;
                }
                setIsUploading(false);
            }

            await updateTransaction.mutateAsync({
                id: transaction.id,
                amount: parsedAmount,
                category_id: selectedCategory || null,
                subcategory_id: selectedSubcategory || null,
                description,
                transaction_date: transactionDate,
                attachment_url,
            });

            toast.success("Transaction updated successfully!");
            onOpenChange(false);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to update transaction");
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md w-[calc(100vw-24px)] rounded-[2rem] p-6 shadow-2xl bg-background/95 backdrop-blur-xl border-border/40">
                <DialogHeader className="mb-6 relative">
                    <DialogTitle className="text-lg font-bold tracking-tight text-center w-full">
                        Edit Transaction
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="amount" className="text-sm font-semibold ml-1">Amount</Label>
                        <div className="relative">
                            <Input
                                id="amount"
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                                step="0.01"
                                required
                                className="h-12 text-base bg-muted/20 border-border/40 focus:border-primary/50 transition-all rounded-xl pl-4 pr-4"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="category" className="text-sm font-semibold ml-1">Category</Label>
                        <Select
                            value={selectedCategory}
                            onValueChange={(value) => {
                                setSelectedCategory(value);
                                setSelectedSubcategory("");
                            }}
                        >
                            <SelectTrigger className="h-12 bg-muted/20 border-border/40 rounded-xl text-left">
                                <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-border/40 bg-background/95 backdrop-blur-xl">
                                {filteredCategories.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id} className="rounded-lg m-1">
                                        <span className="flex items-center gap-2">
                                            <span className="text-lg">{cat.icon}</span>
                                            <span>{cat.name}</span>
                                        </span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedCategory && subcategories.length > 0 && (
                        <div className="space-y-2">
                            <Label htmlFor="subcategory" className="text-sm font-semibold ml-1">Subcategory (Optional)</Label>
                            <Select
                                value={selectedSubcategory}
                                onValueChange={setSelectedSubcategory}
                            >
                                <SelectTrigger className="h-12 bg-muted/20 border-border/40 rounded-xl text-left">
                                    <SelectValue placeholder="Select subcategory" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-border/40 bg-background/95 backdrop-blur-xl">
                                    {subcategories.map((sub) => (
                                        <SelectItem key={sub.id} value={sub.id} className="rounded-lg m-1">
                                            {sub.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="description" className="text-sm font-semibold ml-1">Description</Label>
                        <Input
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="What was this for?"
                            className="h-12 bg-muted/20 border-border/40 rounded-xl"
                        />
                    </div>

                    <div className="space-y-3">
                        <Label className="text-sm font-semibold ml-1">Attachment</Label>
                        <div className="flex items-center gap-2">
                            <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-10 px-4 gap-2 border-border/40 bg-muted/20 hover:bg-muted/40 transition-all rounded-full font-bold text-xs"
                                        disabled={isUploading}
                                    >
                                        <Paperclip className="h-4 w-4" />
                                        {attachment || existingAttachmentUrl ? "Change Media" : "Attach"}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="rounded-xl border-border/40 bg-background/95 backdrop-blur-xl p-1">
                                    <DropdownMenuItem className="rounded-lg cursor-pointer py-2" onClick={() => fileInputRef.current?.click()}>
                                        <FileIcon className="h-4 w-4 mr-2" />
                                        Choose File
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="rounded-lg cursor-pointer py-2" onClick={handleTakePhoto}>
                                        <Camera className="h-4 w-4 mr-2" />
                                        Take Photo
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                onChange={handleFileSelect}
                                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                            />
                            {isUploading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                        </div>

                        {(attachment || existingAttachmentUrl) && (
                            <div className="mt-2.5 relative group p-2.5 border border-border/40 rounded-xl flex items-center gap-3 bg-muted/20 animate-in zoom-in-95 transition-all">
                                {attachment ? (
                                    <>
                                        {attachment.blob.type.startsWith('image/') ? (
                                            <div className="h-10 w-10 rounded-lg border border-border/40 overflow-hidden flex-shrink-0">
                                                <img src={attachment.previewUrl} alt="preview" className="h-full w-full object-cover" />
                                            </div>
                                        ) : (
                                            <div className="h-10 w-10 rounded-lg border border-border/40 flex items-center justify-center bg-muted/40 flex-shrink-0">
                                                <FileIcon className="h-5 w-5 text-muted-foreground" />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold truncate opacity-80">{attachment.fileName}</p>
                                            <p className="text-[10px] text-muted-foreground">{(attachment.blob.size / 1024 / 1024).toFixed(2)} MB</p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 rounded-full hover:bg-destructive hover:text-white transition-colors"
                                            onClick={removeNewAttachment}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <div className="h-10 w-10 rounded-lg border border-border/40 overflow-hidden flex-shrink-0 bg-muted/40 flex items-center justify-center">
                                            {isExistingThumbnailLoading ? (
                                                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                            ) : existingThumbnailUrl ? (
                                                <img src={existingThumbnailUrl} alt="Existing" className="h-full w-full object-cover" />
                                            ) : (
                                                <Paperclip className="h-5 w-5 text-primary opacity-50" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold truncate opacity-80">Existing Attachment</p>
                                            <p className="text-[10px] text-muted-foreground">Cloud Storage</p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 rounded-full text-destructive hover:bg-destructive hover:text-white transition-colors"
                                            onClick={removeExistingAttachment}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="date" className="text-sm font-semibold ml-1">Date</Label>
                            <div className="relative">
                                <Input
                                    id="date"
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    required
                                    className="h-12 bg-muted/20 border-border/40 rounded-xl text-sm appearance-none"
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                                    <X className="h-4 w-4 rotate-45" />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="time" className="text-sm font-semibold ml-1">Time</Label>
                            <div className="relative">
                                <Input
                                    id="time"
                                    type="time"
                                    value={time}
                                    onChange={(e) => setTime(e.target.value)}
                                    required
                                    className="h-12 bg-muted/20 border-border/40 rounded-xl text-sm appearance-none"
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                                    <X className="h-4 w-4 rotate-45" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <Button type="submit" className="w-full h-14 text-base font-bold rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg transition-all active:scale-[0.98] mt-4">
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
};
