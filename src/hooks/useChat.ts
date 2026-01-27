import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { toast } from "sonner";
import { Transaction } from "./useTransactions";

export interface ChatMessage {
    id: string;
    budget_book_id: string;
    user_id: string;
    content: string;
    parent_id: string | null;
    mentions: string[];
    transaction_ids?: string[];
    created_at: string;
    profiles?: {
        full_name: string;
        avatar_url: string | null;
    };
    chat_attachments?: {
        id: string;
        file_path: string;
        file_name: string;
        file_type: string;
    }[];
    parent_message?: {
        content: string;
        profiles?: {
            full_name: string;
        };
    };
    transactions?: Transaction[];
}

const MESSAGES_PER_PAGE = 20;

export const useChat = (budgetBookId: string | undefined) => {
    const queryClient = useQueryClient();

    // 1. Fetch messages with pagination
    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
    } = useInfiniteQuery({
        queryKey: ["chat_messages", budgetBookId],
        initialPageParam: 0,
        queryFn: async ({ pageParam }) => {
            const offset = typeof pageParam === 'number' ? pageParam : 0;
            if (!budgetBookId) return [];

            const { data, error } = await supabase
                .from("chat_messages" as any)
                .select(`
          *,
          profiles!user_id (id, full_name, avatar_url),
          chat_attachments (*),
          chat_message_transactions (
            transaction:transactions(id, description, amount, type, transaction_date, categories(name), subcategories(name))
          ),
          parent_message:parent_id (
            content,
            profiles!user_id (full_name)
          )
        `)
                .eq("budget_book_id", budgetBookId)
                .order("created_at", { ascending: false })
                .range(offset, offset + MESSAGES_PER_PAGE - 1);

            if (error) throw error;
            // Map the joined transactions to a clean property
            const messages = (data as any[]).map(msg => ({
                ...msg,
                transactions: msg.chat_message_transactions?.map((cmt: any) => cmt.transaction) || []
            }));
            return messages as ChatMessage[];
        },
        getNextPageParam: (lastPage: any, allPages: any[]) => {
            if (!lastPage || lastPage.length < MESSAGES_PER_PAGE) return undefined;
            return allPages.length * MESSAGES_PER_PAGE;
        },
        enabled: !!budgetBookId,
    });

    // 2. Realtime Listener
    useEffect(() => {
        if (!budgetBookId) return;

        const channel = supabase
            .channel(`chat:${budgetBookId}`)
            .on(
                "postgres_changes" as any,
                {
                    event: "INSERT",
                    schema: "public",
                    table: "chat_messages",
                    filter: `budget_book_id=eq.${budgetBookId}`,
                },
                async (payload: any) => {
                    // Fetch full message data with profile and attachments
                    const { data: newMessage, error } = await supabase
                        .from("chat_messages" as any)
                        .select(`
              *,
              profiles!user_id (id, full_name, avatar_url),
              chat_attachments (*),
              chat_message_transactions (
                transaction:transactions(id, description, amount, type, transaction_date, categories(name), subcategories(name))
              ),
              parent_message:parent_id (
                content,
                profiles!user_id (full_name)
              )
            `)
                        .eq("id", payload.new.id)
                        .single();

                    if (!error && newMessage) {
                        const castedNew = newMessage as any;
                        const castedNewMessage = {
                            ...castedNew,
                            transactions: castedNew.chat_message_transactions?.map((cmt: any) => cmt.transaction) || []
                        } as any as ChatMessage;
                        queryClient.setQueryData(["chat_messages", budgetBookId], (oldData: any) => {
                            if (!oldData) {
                                return {
                                    pages: [[castedNewMessage]],
                                    pageParams: [0]
                                };
                            }
                            const pages = [...oldData.pages];

                            // Prevent duplicate messages (especially for the sender)
                            const messageExists = pages.some(page =>
                                page.some((m: ChatMessage) => m.id === castedNewMessage.id)
                            );

                            if (!messageExists) {
                                pages[0] = [castedNewMessage, ...pages[0]];
                            }

                            return { ...oldData, pages };
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [budgetBookId, queryClient]);

    // 3. Send Message Mutation
    const sendMessageMutation = useMutation({
        mutationFn: async ({
            content,
            parentId,
            transactionIds,
            mentions,
            files,
        }: {
            content: string;
            parentId?: string;
            transactionIds?: string[];
            mentions?: string[];
            files?: { blob: Blob; fileName: string; fileType: string }[];
        }) => {
            if (!budgetBookId) throw new Error("No budget book selected");

            const { data: userData } = await supabase.auth.getUser();
            if (!userData.user) throw new Error("Not authenticated");

            // A. Insert message
            const { data: message, error: messageError } = await supabase
                .from("chat_messages" as any)
                .insert({
                    budget_book_id: budgetBookId,
                    user_id: userData.user.id,
                    content,
                    parent_id: parentId,
                    transaction_ids: transactionIds || [],
                    mentions: mentions || [],
                } as any)
                .select(`
                    *,
                    profiles!user_id (id, full_name, avatar_url),
                    chat_attachments (*),
                    chat_message_transactions (
                        transaction:transactions(id, description, amount, type, transaction_date, categories(name), subcategories(name))
                    ),
                    parent_message:parent_id (
                        content,
                        profiles!user_id (full_name)
                    )
                `)
                .single();

            if (messageError) throw messageError;

            // C. Link transactions in junction table
            if (transactionIds && transactionIds.length > 0) {
                const { error: linkError } = await supabase
                    .from('chat_message_transactions' as any)
                    .insert(transactionIds.map(tid => ({
                        message_id: (message as any).id,
                        transaction_id: tid
                    })));
                if (linkError) throw linkError;
            }

            // D. Re-fetch the message with all joins to ensure we return the full state
            const { data: finalMessage, error: finalError } = await supabase
                .from("chat_messages" as any)
                .select(`
                    *,
                    profiles!user_id (id, full_name, avatar_url),
                    chat_attachments (*),
                    chat_message_transactions (
                        transaction:transactions(id, description, amount, type, transaction_date, categories(name), subcategories(name))
                    ),
                    parent_message:parent_id (
                        content,
                        profiles!user_id (full_name)
                    )
                `)
                .eq("id", (message as any).id)
                .single();

            if (finalError) throw finalError;

            const castedMsg = finalMessage as any;
            const castedMessage = {
                ...castedMsg,
                transactions: castedMsg.chat_message_transactions?.map((cmt: any) => cmt.transaction) || []
            } as any as ChatMessage;

            // B. Upload attachments if any
            if (files && files.length > 0) {
                for (const file of files) {
                    const filePath = `${budgetBookId}/${castedMessage.id}/${Date.now()}_${file.fileName}`;
                    const { error: uploadError } = await supabase.storage
                        .from("chat_attachments")
                        .upload(filePath, file.blob);

                    if (uploadError) {
                        console.error("Upload error:", uploadError);
                        continue;
                    }

                    // Insert attachment record
                    await supabase.from("chat_attachments" as any).insert({
                        message_id: castedMessage.id,
                        file_path: filePath,
                        file_name: file.fileName,
                        file_type: file.fileType,
                    } as any);
                }
            }

            return castedMessage;
        },
        onError: (error) => {
            console.error("Send message error:", error);
            toast.error("Failed to send message");
        },
    });

    return {
        messages: data?.pages.flat().reverse() || [], // Reverse for displaying bottom-to-top
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        sendMessage: sendMessageMutation.mutateAsync,
        isSending: sendMessageMutation.isPending,
    };
};
