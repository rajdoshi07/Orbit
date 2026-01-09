import { useEffect } from 'react';
import { PushNotifications } from '@capacitor/push-notifications';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Capacitor } from '@capacitor/core';

export const usePushNotifications = () => {
    const { user } = useAuth();

    useEffect(() => {
        if (!user || !Capacitor.isNativePlatform()) return;

        const registerPush = async () => {
            console.log('Starting push registration...');

            // Request permission to use push notifications
            let permStatus = await PushNotifications.checkPermissions();
            console.log('Current push permissions:', permStatus.receive);

            if (permStatus.receive === 'prompt') {
                console.log('Requesting push permissions...');
                permStatus = await PushNotifications.requestPermissions();
            }

            if (permStatus.receive !== 'granted') {
                console.error('User denied push permissions!');
                return;
            }

            // ADD LISTENERS BEFORE REGISTERING

            // On success, save the token to Supabase
            await PushNotifications.addListener('registration', async (token) => {
                console.log('Push registration success, token acquired:', token.value);

                try {
                    const { error } = await supabase
                        .from('fcm_tokens' as any)
                        .upsert({
                            user_id: user.id,
                            token: token.value,
                            updated_at: new Date().toISOString()
                        }, { onConflict: 'user_id,token' });

                    if (error) {
                        console.error('Error saving FCM token to DB:', error);
                    } else {
                        console.log('FCM token successfully saved to Supabase');
                    }
                } catch (err) {
                    console.error('Exception saving FCM token:', err);
                }
            });

            // Handle errors
            await PushNotifications.addListener('registrationError', (error) => {
                console.error('Push registration error:', JSON.stringify(error));
            });

            // Handle foreground notifications
            await PushNotifications.addListener('pushNotificationReceived', (notification) => {
                console.log('Push received in foreground:', JSON.stringify(notification));
            });

            // Handle interaction
            await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
                console.log('Push action performed:', JSON.stringify(action.notification));
            });

            // Register with Google/Apple
            console.log('Calling PushNotifications.register()...');
            await PushNotifications.register();
        };

        registerPush();

        return () => {
            PushNotifications.removeAllListeners();
        };
    }, [user]);
};
