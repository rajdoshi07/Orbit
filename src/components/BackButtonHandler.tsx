import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { App } from '@capacitor/app';

export const BackButtonHandler = () => {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const handleBackButton = async () => {
            // Check if any dialog/modal is open
            const isDialogOpen = document.querySelector('[role="dialog"][data-state="open"]');
            if (isDialogOpen) {
                // Let the dialog handle the back button (via its own listener)
                return;
            }

            // If we are on dashboard or home, exit the app
            if (location.pathname === '/dashboard' || location.pathname === '/') {
                await App.exitApp();
            } else {
                // Otherwise go back to dashboard
                navigate('/dashboard');
            }
        };

        const listener = App.addListener('backButton', handleBackButton);

        return () => {
            listener.then(l => l.remove());
        };
    }, [location, navigate]);

    return null;
};
