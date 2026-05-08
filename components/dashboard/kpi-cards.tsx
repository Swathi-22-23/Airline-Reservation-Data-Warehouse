'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Ticket, Users, TrendingUp } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';

interface KPIData {
  totalRevenue: number;
  totalBookings: number;
  uniqueCustomers: number;
  avgBookingValue: number;
  topRoute: string;
  topRouteBookings: number;
}

interface KPICardsProps {
  data: KPIData | null;
  isLoading: boolean;
}

export function KPICards({ data, isLoading }: KPICardsProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const kpis = [
    {
      title: 'Total Revenue',
      value: data ? formatCurrency(data.totalRevenue) : '-',
      icon: DollarSign,
      description: 'Across all bookings',
    },
    {
      title: 'Total Bookings',
      value: data ? data.totalBookings.toLocaleString() : '-',
      icon: Ticket,
      description: 'Reservation count',
    },
    {
      title: 'Unique Customers',
      value: data ? data.uniqueCustomers.toLocaleString() : '-',
      icon: Users,
      description: 'Active travelers',
    },
    {
      title: 'Avg. Booking Value',
      value: data ? formatCurrency(data.avgBookingValue) : '-',
      icon: TrendingUp,
      description: 'Revenue per booking',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => (
        <Card key={kpi.title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {kpi.title}
            </CardTitle>
            <kpi.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex h-8 items-center">
                <Spinner className="h-5 w-5" />
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{kpi.value}</div>
                <p className="text-xs text-muted-foreground">{kpi.description}</p>
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
