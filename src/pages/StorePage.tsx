import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Cpu, Package, ShoppingBag } from 'lucide-react';
import { Button, Card } from '../components/ui';

export function StorePage() {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#0069FD] opacity-[0.10] blur-3xl dark:opacity-[0.20]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#DC2626] opacity-[0.10] blur-3xl dark:bg-[#E11D48] dark:opacity-[0.20]"
      />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-8">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#0069FD]/30 bg-[#0069FD]/10 text-[#0069FD] shadow-sm dark:text-[#60A5FA]">
          <ShoppingBag className="h-8 w-8" aria-hidden="true" />
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#DC2626]/35 bg-[#DC2626]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#DC2626] dark:border-[#F43F5E]/40 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
          <span>Coming Soon</span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
          Netlist<span className="text-[#DC2626] dark:text-[#F43F5E]">Lab</span> Store
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-foreground-secondary sm:text-lg">
          Curated electronics kits, ESP32 bundles, sensors, and ready-to-build project packs—sourced
          directly for engineering students.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/explore">
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Explore Projects
            </Button>
          </Link>
          <Link to="/">
            <Button
              variant="outline"
              size="lg"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Back to Home
            </Button>
          </Link>
        </div>

        <div className="mt-12 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
          <Card padding="md" className="border-[#0069FD]/25">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
              <Cpu className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
              <span>Verified BOM Bundles</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-foreground-secondary">
              One-click component packs matched directly to popular NetlistLab hardware builds.
            </p>
          </Card>

          <Card padding="md" className="border-[#DC2626]/25 dark:border-[#F43F5E]/30">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
              <Package className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
              <span>Student-First Pricing</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-foreground-secondary">
              Pre-tested microcontroller kits, sensor arrays, and lab-ready starter packs.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
