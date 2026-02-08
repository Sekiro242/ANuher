import { cn } from "@/lib/utils";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-base",
    xl: "w-24 h-24 text-xl",
  };

  // Generate consistent color based on name
  const getInitials = (name: string) => name.slice(0, 2).toUpperCase();
  const getRandomColor = (name: string) => {
    const colors = [
      "bg-red-500", "bg-orange-500", "bg-amber-500", 
      "bg-green-500", "bg-emerald-500", "bg-teal-500", 
      "bg-cyan-500", "bg-sky-500", "bg-blue-500", 
      "bg-indigo-500", "bg-violet-500", "bg-purple-500", 
      "bg-fuchsia-500", "bg-pink-500", "bg-rose-500"
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div 
      className={cn(
        "rounded-full flex items-center justify-center font-bold text-white shadow-sm overflow-hidden shrink-0",
        sizeClasses[size],
        !src && getRandomColor(name),
        className
      )}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}
