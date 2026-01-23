import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const AppUrlListener = () => {
    const navigate = useNavigate();

    useEffect(() => {
        App.addListener('appUrlOpen', async (event: { url: string }) => {
            console.log('App opened with URL:', event.url);

            // Handle Supabase OAuth Redirect
            if (event.url.includes('access_token') || event.url.includes('refresh_token') || event.url.includes('code=')) {
                console.log("Detecting OAuth callback...");

                // Supabase sends tokens after # in the URL
                const url = event.url.replace('#', '?');
                const urlObj = new URL(url);

                const accessToken = urlObj.searchParams.get('access_token');
                const refreshToken = urlObj.searchParams.get('refresh_token');

                if (accessToken && refreshToken) {
                    const { error } = await supabase.auth.setSession({
                        access_token: accessToken,
                        refresh_token: refreshToken,
                    });

                    if (error) {
                        console.error('Error setting session:', error);
                    } else {
                        toast.success("Signed in successfully!");
                        navigate('/dashboard');
                    }
                } else if (urlObj.host === 'login-callback' || urlObj.pathname.includes('login-callback')) {
                    // Fallback if tokens aren't directly in the URL but we're on the right path
                    navigate('/dashboard');
                }
            }
            // Handle Invite Deep Links
            else if (event.url.includes('accept-invite')) {
                const slug = event.url.split(".com").pop();
                if (slug) {
                    navigate(slug);
                }
                // If scheme is custom `orbit://accept-invite?token=...`
                if (event.url.startsWith('orbit://')) {
                    const url = new URL(event.url);
                    const path = url.host + url.search; // host is 'accept-invite', search is '?token=...'
                    navigate('/' + path);
                }
            }
        });

        return () => {
            App.removeAllListeners();
        };
    }, [navigate]);

    return null;
};
