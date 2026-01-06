import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { App } from '@capacitor/app';

export const BackButtonHandler = () => {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const handleBackButton = async () => {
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
