
import Link from 'next/link';
import { TrendingUp } from 'lucide-react'; // Or any other suitable logo icon
import { APP_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface AppLogoProps {
  className?: string;
  iconSize?: number;
  textSize?: string;
}

export function AppLogo({ className, iconSize = 24, textSize = "text-xl" }: AppLogoProps) {
  return (
    <Link href="/dashboard" className={cn("flex items-center gap-3", className)}>
      <div className="p-1.5 bg-primary/20 rounded-lg">
        <TrendingUp size={iconSize} className="text-primary" />
      </div>
      <span className={cn("font-semibold group-data-[collapsible=icon]:hidden", textSize)}>{APP_NAME}</span>
    </Link>
  );
}
