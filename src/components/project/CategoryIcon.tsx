import { Bot, Cpu, Globe, Sparkles, Terminal } from 'lucide-react';

interface CategoryIconProps {
  iconName: string | null;
  className?: string;
}

/**
 * Maps a category's configured icon_name to its corresponding Lucide icon.
 */
export function CategoryIcon({ iconName, className = 'h-5 w-5' }: CategoryIconProps) {
  switch (iconName) {
    case 'Globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'Sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'Bot':
      return <Bot className={className} aria-hidden="true" />;
    case 'Terminal':
      return <Terminal className={className} aria-hidden="true" />;
    case 'Cpu':
    default:
      return <Cpu className={className} aria-hidden="true" />;
  }
}
