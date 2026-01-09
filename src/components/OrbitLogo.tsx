import { Circle } from 'lucide-react';

interface OrbitLogoProps {
    className?: string;
    showText?: boolean;
    size?: 'sm' | 'md' | 'lg';
}

const OrbitLogo = ({ className = "", showText = true, size = 'md' }: OrbitLogoProps) => {
    const sizeClasses = {
        sm: { text: "text-2xl", o: "text-3xl", orbit: 14 },
        md: { text: "text-3xl", o: "text-4xl", orbit: 18 },
        lg: { text: "text-5xl", o: "text-6xl", orbit: 24 }
    }[size];

    return (
        <div className={`flex items-center justify-center ${className}`}>
            <div className={`flex items-center ${showText ? '-ml-1' : ''}`}>
                <span className={`${sizeClasses.text} font-bold text-foreground tracking-tight leading-none italic font-poppins flex items-center isolate`}>
                    <div
                        className="relative inline-flex items-center justify-center perspective-300 preserve-3d"
                        style={{ width: `${sizeClasses.orbit * 2.2}px`, height: `${sizeClasses.orbit * 2.2}px` }}
                    >
                        <span
                            className={`${sizeClasses.o} text-foreground relative`}
                            style={{ transform: 'translateZ(1px)' }}
                        >
                            O
                        </span>

                        {/* Minimalist Single 3D Orbit */}
                        <div
                            className="absolute inset-0 w-full h-full animate-orbit-3d-true flex items-center justify-center preserve-3d"
                            style={{ '--orbit-radius': `${sizeClasses.orbit}px` } as any}
                        >
                            <Circle className="fill-warning text-warning h-1.5 w-1.5 opacity-90 shadow-glow" />
                        </div>
                    </div>
                    {showText && (
                        <span
                            style={{ marginLeft: `-${sizeClasses.orbit * 0.35}px` }}
                        >
                            rbit
                        </span>
                    )}
                </span>
            </div>
        </div>
    );
};

export default OrbitLogo;
