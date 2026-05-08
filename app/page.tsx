'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { Navbar } from '@/components/dashboard/navbar';
import { KPICards } from '@/components/dashboard/kpi-cards';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { RoutesChart } from '@/components/dashboard/routes-chart';
import { SeatClassChart } from '@/components/dashboard/seat-class-chart';
import { CustomerChart } from '@/components/dashboard/customer-chart';
import { Filters } from '@/components/dashboard/filters';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

function getApiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
}

interface AnalyticsSummary {
  totalFlights: number;
  delayedFlights: number;
  averageDelay: number;
  totalRevenue: number;
}

interface AnalyticsData {
  summary?: AnalyticsSummary;
  totalFlights?: number;
  delayedFlights?: number;
  averageDelay?: number;
  totalRevenue?: number;
  kpi: {
    totalRevenue: number;
    totalBookings: number;
    uniqueCustomers: number;
    avgBookingValue: number;
    topRoute: string;
    topRouteBookings: number;
  };
  revenueByMonth: {
    month: string;
    year: number;
    revenue: number;
    bookings: number;
  }[];
  routePopularity: {
    route: string;
    source: string;
    destination: string;
    bookings: number;
    revenue: number;
  }[];
  seatClassDistribution: {
    seat_class: string;
    bookings: number;
    revenue: number;
    percentage: number;
  }[];
  customerSegmentation: {
    segment: string;
    customers: number;
    bookings: number;
    revenue: number;
    avg_revenue: number;
  }[];
  routes: string[];
  filters: {
    startDate?: string;
    endDate?: string;
    route?: string;
    search?: string;
    totalRecords: number;
  };
}

async function fetcher(url: string): Promise<AnalyticsData> {
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof body?.message === 'string'
        ? body.message
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return body as AnalyticsData;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default function Dashboard() {
  const [selectedRoute, setSelectedRoute] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const debouncedSearch = useDebounce(searchQuery, 300);
  const apiBase = useMemo(() => getApiBase(), []);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (selectedRoute && selectedRoute !== 'all') params.append('route', selectedRoute);
    if (debouncedSearch) params.append('search', debouncedSearch);
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
  }, [startDate, endDate, selectedRoute, debouncedSearch]);

  const analyticsUrl = `${apiBase}/api/analytics${buildQueryString()}`;

  const { data, error, isLoading, isValidating } = useSWR<AnalyticsData>(analyticsUrl, fetcher, {
    refreshInterval: 30000,
    revalidateOnFocus: true,
    shouldRetryOnError: true,
    errorRetryCount: 2,
  });

  const handleClearFilters = () => {
    setSelectedRoute('');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
  };

  const loadError = error instanceof Error ? error.message : error ? String(error) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container px-4 py-6 md:px-6 lg:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Analytics Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Comprehensive insights into airline reservation performance
            {data?.filters?.totalRecords !== undefined && (
              <span className="ml-2 text-sm">
                ({data.filters.totalRecords.toLocaleString()} records)
              </span>
            )}
            {isValidating && !isLoading && (
              <span className="ml-2 text-xs text-muted-foreground">Updating…</span>
            )}
          </p>
        </div>

        {loadError && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle />
            <AlertTitle>Could not load analytics</AlertTitle>
            <AlertDescription>
              {loadError}. Ensure the API is running at{' '}
              <span className="font-mono">{apiBase}</span> and MongoDB is seeded (
              <span className="font-mono">cd backend && npm run seed</span>).
            </AlertDescription>
          </Alert>
        )}

        <div className="mb-6">
          <Filters
            routes={data?.routes || []}
            selectedRoute={selectedRoute}
            onRouteChange={setSelectedRoute}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onClearFilters={handleClearFilters}
          />
        </div>

        <section className="mb-6">
          <KPICards data={data?.kpi || null} isLoading={isLoading && !data} />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <RevenueChart data={data?.revenueByMonth || null} isLoading={isLoading && !data} />

          <SeatClassChart
            data={data?.seatClassDistribution || null}
            isLoading={isLoading && !data}
          />

          <RoutesChart data={data?.routePopularity || null} isLoading={isLoading && !data} />

          <CustomerChart
            data={data?.customerSegmentation || null}
            isLoading={isLoading && !data}
          />
        </section>

        <footer className="mt-8 border-t pt-6 text-center text-sm text-muted-foreground">
          <p>SkyAnalytics Data Warehouse Dashboard</p>
          <p className="mt-1">Data refreshes automatically every 30 seconds</p>
        </footer>
      </main>
    </div>
  );
}

