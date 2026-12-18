import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function NotFound() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-primary">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">This page isn&apos;t on the roadmap</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The address you opened doesn&apos;t match any page. Head back to today&apos;s plan or browse the full schedule.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link to="/">
              <ArrowLeft aria-hidden="true" /> Today&apos;s plan
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/roadmap">Full roadmap</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
