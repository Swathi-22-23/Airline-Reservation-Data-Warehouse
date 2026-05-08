'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, X, Calendar } from 'lucide-react';

interface FiltersProps {
  routes: string[];
  selectedRoute: string;
  onRouteChange: (route: string) => void;
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearFilters: () => void;
}

export function Filters({
  routes,
  selectedRoute,
  onRouteChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  searchQuery,
  onSearchChange,
  onClearFilters,
}: FiltersProps) {
  const hasActiveFilters = selectedRoute || startDate || endDate || searchQuery;

  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-end">
      {/* Search */}
      <div className="flex-1 space-y-2">
        <label className="text-sm font-medium text-muted-foreground">Search</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search routes or customers..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Route Filter */}
      <div className="w-full space-y-2 md:w-56">
        <label className="text-sm font-medium text-muted-foreground">Route</label>
        <Select value={selectedRoute} onValueChange={onRouteChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All routes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All routes</SelectItem>
            {routes.map((route) => (
              <SelectItem key={route} value={route}>
                {route}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Date Range */}
      <div className="w-full space-y-2 md:w-40">
        <label className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
          <Calendar className="h-3 w-3" />
          Start Date
        </label>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
        />
      </div>

      <div className="w-full space-y-2 md:w-40">
        <label className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
          <Calendar className="h-3 w-3" />
          End Date
        </label>
        <Input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
        />
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="outline"
          size="sm"
          onClick={onClearFilters}
          className="h-9 gap-1"
        >
          <X className="h-4 w-4" />
          Clear
        </Button>
      )}
    </div>
  );
}
