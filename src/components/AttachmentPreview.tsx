import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
    Paperclip,
    FileIcon,
    Download,
    Maximize2,
    Minimize2,
    X
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AttachmentPreviewProps {
    path: string | null;
    url: string | null;
    onOpenChange: (open: boolean) => void;
}

export const AttachmentPreview = ({
    path,
    url,
    onOpenChange,
}: AttachmentPreviewProps) => {
    const [isMaximized, setIsMaximized] = useState(false);

    if (!path) return null;

    const fileName = path.split('/').pop() || 'Attachment';
    const isImage = path.match(/\.(jpg|jpeg|png|webp|gif)$/i);
    const isPdf = path.match(/\.pdf$/i);

    const toggleMaximize = () => setIsMaximized(!isMaximized);

    return (
        <Dialog open={!!path} onOpenChange={onOpenChange}>
            <DialogContent
                className={cn(
                    "transition-all duration-500 ease-in-out bg-background/95 backdrop-blur-xl border-border/40",
                    isMaximized
                        ? "max-w-[100vw] h-[100vh] rounded-none p-0"
                        : "sm:max-w-2xl w-[calc(100vw-24px)] rounded-[2.5rem] p-6 shadow-2xl"
                )}
            >
                <div className={cn(
                    "flex flex-col h-full",
                    isMaximized ? "p-4" : ""
                )}>
                    <DialogHeader className={cn(
                        "mb-4 flex flex-row items-center justify-between gap-4 space-y-0",
                        isMaximized ? "px-4 pt-2" : ""
                    )}>
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-soft">
                                <Paperclip className="h-5 w-5" />
                            </div>
                            <DialogTitle className="text-xl font-bold tracking-tight truncate max-w-[200px] sm:max-w-md">
                                {fileName}
                            </DialogTitle>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={toggleMaximize}
                                className="h-10 w-10 rounded-full hover:bg-primary/10 transition-all"
                                title={isMaximized ? "Minimize" : "Maximize"}
                            >
                                {isMaximized ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                            </Button>
                            {isMaximized && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => onOpenChange(false)}
                                    className="h-10 w-10 rounded-full hover:bg-destructive/10 text-destructive transition-all"
                                >
                                    <X className="h-5 w-5" />
                                </Button>
                            )}
                        </div>
                    </DialogHeader>

                    <div className="flex-1 min-h-[300px] relative flex items-center justify-center overflow-hidden">
                        {url ? (
                            <div className="w-full h-full flex flex-col gap-6">
                                {isImage ? (
                                    <div className={cn(
                                        "relative rounded-3xl border border-border/40 overflow-hidden bg-muted/20 flex items-center justify-center shadow-soft transition-all duration-500",
                                        isMaximized ? "flex-1 h-full border-none rounded-none" : "max-h-[60vh] h-full min-h-[400px]"
                                    )}>
                                        <img
                                            src={url}
                                            alt="Attachment"
                                            className={cn(
                                                "object-contain w-full h-full p-2 select-none",
                                                isMaximized ? "max-h-[85vh]" : ""
                                            )}
                                        />
                                    </div>
                                ) : isPdf ? (
                                    <div className={cn(
                                        "w-full rounded-2xl border border-border/40 overflow-hidden bg-muted/20 shadow-soft",
                                        isMaximized ? "flex-1" : "aspect-[1/1.4] h-full"
                                    )}>
                                        <iframe
                                            src={url}
                                            className="w-full h-full border-none"
                                            title="PDF Preview"
                                        />
                                    </div>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center py-16 gap-5 rounded-[2.5rem] border border-border/40 bg-muted/10 shadow-soft">
                                        <FileIcon className="h-24 w-24 text-muted-foreground opacity-20" />
                                        <div className="text-center px-8">
                                            <p className="text-sm font-bold uppercase tracking-widest opacity-80 mb-2 truncate max-w-[250px]">
                                                {fileName}
                                            </p>
                                            <p className="text-xs text-muted-foreground font-black uppercase tracking-tight leading-relaxed max-w-[200px]">
                                                This file format cannot be previewed in app.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className={cn(
                                    "flex justify-end gap-3",
                                    isMaximized ? "px-4 pb-4" : "pt-2"
                                )}>
                                    {!isMaximized && (
                                        <Button
                                            variant="ghost"
                                            onClick={() => onOpenChange(false)}
                                            className="rounded-2xl h-12 px-6 font-black uppercase tracking-widest text-[10px]"
                                        >
                                            Dismiss
                                        </Button>
                                    )}
                                    <Button asChild className="rounded-2xl h-12 px-6 font-black uppercase tracking-widest text-[10px] shadow-glow">
                                        <a href={url} target="_blank" rel="noopener noreferrer" download>
                                            <Download className="h-4 w-4 mr-2" />
                                            Download File
                                        </a>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <p className="text-sm text-destructive font-black uppercase tracking-widest mb-4">Error loading preview.</p>
                                <Button variant="link" onClick={() => onOpenChange(false)}>Close</Button>
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
