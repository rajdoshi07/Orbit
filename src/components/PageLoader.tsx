import OrbitLogo from "./OrbitLogo";

interface PageLoaderProps {
    fullScreen?: boolean;
    size?: 'sm' | 'md' | 'lg';
}

const PageLoader = ({ fullScreen = true, size = 'lg' }: PageLoaderProps) => {
    return (
        <div className={`flex flex-col items-center justify-center gap-6 ${fullScreen ? 'fixed inset-0 min-h-screen z-[100] bg-background/80 backdrop-blur-sm' : 'py-12 w-full'}`}>
            <div className="relative animate-float">
                <OrbitLogo showText={false} size={size} className="scale-110" />
                <div className="absolute -inset-4 bg-primary/5 rounded-full blur-2xl -z-10 animate-pulse" />
            </div>

            <div className="flex flex-col items-center gap-2">
                <p className="text-sm font-medium text-muted-foreground tracking-[0.2em] uppercase animate-pulse">
                    Orbiting
                </p>
                <div className="flex gap-1">
                    <div className="h-1 w-1 rounded-full bg-primary/40 animate-bounce [animation-delay:-0.3s]" />
                    <div className="h-1 w-1 rounded-full bg-primary/40 animate-bounce [animation-delay:-0.15s]" />
                    <div className="h-1 w-1 rounded-full bg-primary/40 animate-bounce" />
                </div>
            </div>
        </div>
    );
};

export default PageLoader;
