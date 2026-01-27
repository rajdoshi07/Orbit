import React, { useEffect, useState } from 'react';
import { Network } from '@capacitor/network';
import { Button } from '@/components/ui/button';
import { WifiOff, RefreshCcw, Rocket, Satellite } from 'lucide-react';
import { cn } from '@/lib/utils';

export const NetworkStatusManager = ({ children }: { children: React.ReactNode }) => {
    const [isOnline, setIsOnline] = useState(true);
    const [isChecking, setIsChecking] = useState(false);

    useEffect(() => {
        // Initial check
        const checkInitialStatus = async () => {
            const status = await Network.getStatus();
            setIsOnline(status.connected);
        };
        checkInitialStatus();

        // Listen for changes
        const listenerPromise = Network.addListener('networkStatusChange', (status) => {
            setIsOnline(status.connected);
        });

        return () => {
            listenerPromise.then(h => h.remove());
        };
    }, []);

    const handleRetry = async () => {
        setIsChecking(true);
        const status = await Network.getStatus();
        setIsOnline(status.connected);
        setTimeout(() => setIsChecking(false), 800);
    };

    if (isOnline) {
        return <>{children}</>;
    }

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background p-6 overflow-hidden">
            {/* Space Background Decorations */}
            <div className="absolute inset-0 opacity-20 overflow-hidden pointer-events-none">
                <div className="absolute top-10 left-10 w-2 h-2 bg-white rounded-full animate-pulse" />
                <div className="absolute top-40 right-20 w-1 h-1 bg-white rounded-full animate-pulse delay-75" />
                <div className="absolute bottom-20 left-1/4 w-1.5 h-1.5 bg-white rounded-full animate-pulse delay-150" />
                <div className="absolute top-1/2 right-1/4 w-2 h-2 bg-primary/20 rounded-full blur-xl animate-pulse" />
            </div>

            <div className="relative z-10 w-full max-w-sm text-center animate-fade-in">
                {/* Space Animation Container */}
                <div className="relative h-48 w-48 mx-auto mb-8 flex items-center justify-center">
                    {/* Pulsing Orbits */}
                    <div className="absolute inset-0 border-2 border-primary/10 rounded-full animate-[spin_10s_linear_infinite]" />
                    <div className="absolute inset-4 border border-primary/5 rounded-full animate-[spin_15s_linear_infinite_reverse]" />

                    {/* Broken Satellite/Link Visual */}
                    <div className="relative">
                        <div className="absolute -top-12 -left-12 opacity-40 animate-[bounce_3s_ease-in-out_infinite]">
                            <Satellite className="h-8 w-8 text-muted-foreground rotate-12" />
                        </div>

                        <div className="bg-primary/10 p-8 rounded-full relative group">
                            <WifiOff className="h-16 w-16 text-primary animate-pulse" />

                            {/* Floating "Broken" Particles */}
                            <div className="absolute -top-2 right-0 h-2 w-2 bg-destructive rounded-full" />
                            <div className="absolute top-1/2 -left-4 h-1.5 w-1.5 bg-warning rounded-full" />
                        </div>

                        <div className="absolute -bottom-10 -right-8 opacity-40 animate-[bounce_4s_ease-in-out_infinite_reverse]">
                            <Rocket className="h-10 w-10 text-muted-foreground -rotate-45" />
                        </div>
                    </div>

                    {/* Glitch Effect Glow */}
                    <div className="absolute inset-0 bg-primary/5 rounded-full blur-3xl -z-10 animate-pulse" />
                </div>

                <h1 className="text-2xl font-bold tracking-tight mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/60">
                    Lost in Space?
                </h1>
                <p className="text-muted-foreground mb-8 px-4">
                    It looks like your connection drifted out of orbit. Please check your signal and try again.
                </p>

                <Button
                    onClick={handleRetry}
                    disabled={isChecking}
                    size="lg"
                    className="w-full h-12 text-base font-semibold group rounded-2xl shadow-lg shadow-primary/20 transition-all hover:scale-[1.02]"
                >
                    <RefreshCcw className={cn(
                        "mr-2 h-5 w-5 transition-transform",
                        isChecking && "animate-spin"
                    )} />
                    {isChecking ? "Re-establishing Link..." : "Retry Connection"}
                </Button>

                <p className="mt-6 text-[10px] text-muted-foreground uppercase tracking-[0.2em] opacity-50">
                    Mission Control Status: Offline
                </p>
            </div>
        </div>
    );
};
