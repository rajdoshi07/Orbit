import { Circle } from 'lucide-react';

interface OrbitLogoProps {
    className?: string;
}

const OrbitLogo = ({ className = "" }: OrbitLogoProps) => {
    return (
        <div className={`flex items-center gap-0 ${className}`}>
            <div className="flex flex-col justify-center -ml-1">
                <span className="text-3xl font-black text-black tracking-tight leading-none italic font-poppins flex items-center isolate">
                    <div className="relative inline-flex items-center justify-center mr-[1px] perspective-300 preserve-3d">
                        <span
                            className="text-4xl text-black relative"
                            style={{ transform: 'translateZ(1px)' }}
                        >
                            O
                        </span>

                        {/* First Orbiting Comet (Forward) */}
                        <div className="absolute inset-0 w-full h-full animate-orbit-3d-true flex items-center justify-center preserve-3d">
                            <Circle className="fill-warning text-warning h-1.5 w-1.5" />
                        </div>
                        <div className="absolute inset-0 w-full h-full animate-orbit-3d-true trail-1 flex items-center justify-center preserve-3d">
                            <Circle className="fill-warning text-warning h-1.5 w-1.5" />
                        </div>
                        <div className="absolute inset-0 w-full h-full animate-orbit-3d-true trail-2 flex items-center justify-center preserve-3d">
                            <Circle className="fill-warning text-warning h-1.5 w-1.5" />
                        </div>

                        {/* Second Orbiting Comet (Reverse) */}
                        <div className="absolute inset-0 w-full h-full animate-orbit-3d-true-reverse flex items-center justify-center preserve-3d">
                            <Circle className="fill-warning text-warning h-1.5 w-1.5" />
                        </div>
                        <div className="absolute inset-0 w-full h-full animate-orbit-3d-true-reverse trail-1 flex items-center justify-center preserve-3d">
                            <Circle className="fill-warning text-warning h-1.5 w-1.5" />
                        </div>
                        <div className="absolute inset-0 w-full h-full animate-orbit-3d-true-reverse trail-2 flex items-center justify-center preserve-3d">
                            <Circle className="fill-warning text-warning h-1.5 w-1.5" />
                        </div>
                    </div>
                    rbit
                </span>
            </div>
        </div>
    );
};

export default OrbitLogo;
