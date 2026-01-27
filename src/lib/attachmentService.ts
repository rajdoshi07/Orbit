import { supabase } from "@/integrations/supabase/client";
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { toast } from "sonner";

export interface AttachmentUploadResult {
    url: string;
    path: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export const attachmentService = {
    /**
     * Uploads a file (File object or Blob) to Supabase storage
     */
    async uploadFile(
        file: File | Blob,
        budgetBookId: string,
        fileName: string
    ): Promise<AttachmentUploadResult | null> {
        if (file.size > MAX_FILE_SIZE) {
            toast.error("File size exceeds 5MB limit");
            return null;
        }

        const user = (await supabase.auth.getUser()).data.user;
        if (!user) throw new Error("User not authenticated");

        // Path: budget_book_id/user_id/timestamp_filename
        const fileExt = fileName.split('.').pop();
        const timestamp = new Date().getTime();
        const path = `${budgetBookId}/${user.id}/${timestamp}.${fileExt}`;

        const { data, error } = await supabase.storage
            .from('transaction_attachments')
            .upload(path, file);

        if (error) {
            console.error("Upload error:", error);
            toast.error(`Upload failed: ${error.message}`);
            return null;
        }

        // Get public URL or private signed URL
        // Since the bucket is private, we store the path and use signed URLs for preview
        return {
            url: data.path, // We store the path in the database
            path: data.path
        };
    },

    /**
     * Captures a photo using the device camera
     */
    async takePhoto(): Promise<{ blob: Blob; fileName: string } | null> {
        try {
            const image = await Camera.getPhoto({
                quality: 90,
                allowEditing: true,
                resultType: CameraResultType.Base64,
                source: CameraSource.Prompt // Ask user: Camera or Gallery
            });

            if (!image.base64String) return null;

            const byteCharacters = atob(image.base64String);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: `image/${image.format}` });

            return {
                blob,
                fileName: `photo.${image.format}`
            };
        } catch (error: any) {
            if (error.message !== "User cancelled photos app") {
                console.error("Camera error:", error);
                toast.error("Failed to capture photo");
            }
            return null;
        }
    },

    /**
     * Gets a signed URL for an attachment
     */
    async getSignedUrl(path: string): Promise<string | null> {
        // If it's a transaction attachment, we use public URL now for performance
        const { data } = supabase.storage
            .from('transaction_attachments')
            .getPublicUrl(path);

        return data.publicUrl;
    },

    /**
     * Gets a public URL for an attachment in a specific bucket
     */
    getPublicUrlForBucket(bucketId: string, path: string): string {
        const { data } = supabase.storage
            .from(bucketId)
            .getPublicUrl(path);

        return data.publicUrl;
    },

    /**
     * Gets a public URL for an attachment (defaults to transaction_attachments)
     */
    getPublicUrl(path: string): string {
        return this.getPublicUrlForBucket('transaction_attachments', path);
    },

    /**
     * Deletes an attachment from storage
     */
    async deleteFile(path: string): Promise<boolean> {
        const { error } = await supabase.storage
            .from('transaction_attachments')
            .remove([path]);

        if (error) {
            console.error("Delete error:", error);
            return false;
        }

        return true;
    }
};
