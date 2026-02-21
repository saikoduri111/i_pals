import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageTitleProps {
  title: string;
  icon?: LucideIcon;
  description?: string;
  className?: string;
}

export function PageTitle({ title, icon: Icon, description, className }: PageTitleProps) {
  return (
    <div className={cn("mb-6 md:mb-8", className)}>
      <div className="flex items-center gap-3">
        {Icon && <Icon className="h-7 w-7 text-primary" />}
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
      </div>
      {description && (
        <p className="mt-1 text-sm md:text-base text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
