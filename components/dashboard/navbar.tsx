'use client';

import { Plane } from 'lucide-react';

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Plane className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight">SkyAnalytics</span>
            <span className="text-xs text-muted-foreground">Reservation Data Warehouse</span>
          </div>
        </div>
        <nav className="flex items-center gap-4">
          <span className="hidden text-sm text-muted-foreground md:block">
            Real-time airline analytics
          </span>
        </nav>
      </div>
    </header>
  );
}
