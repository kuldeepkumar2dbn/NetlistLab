import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';

interface PlaceholderPageProps {
  title: string;
  description: string;
  phase: string;
}

export function PlaceholderPage({ title, description, phase }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <Construction className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <Badge variant="primary">{phase}</Badge>
            <h1 className="mt-1 text-2xl font-bold text-foreground">{title}</h1>
          </div>
        </div>
        <p className="text-base text-foreground-secondary">{description}</p>
        <div className="pt-2">
          <Link to="/">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
