'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { Spinner } from '@/components/ui/spinner';

interface RouteData {
  route: string;
  source: string;
  destination: string;
  bookings: number;
  revenue: number;
}

interface RoutesChartProps {
  data: RouteData[] | null;
  isLoading: boolean;
}

export function RoutesChart({ data, isLoading }: RoutesChartProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  // Truncate route names for display
  const chartData = data?.map((d) => ({
    ...d,
    displayRoute: d.route.length > 20 ? d.route.substring(0, 18) + '...' : d.route,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Routes by Bookings</CardTitle>
        <CardDescription>Most popular flight routes</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[300px] items-center justify-center">
            <Spinner className="h-8 w-8" />
          </div>
        ) : chartData && chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart 
              data={chartData} 
              layout="vertical"
              margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
              <XAxis 
                type="number"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis 
                dataKey="displayRoute" 
                type="category"
                width={140}
                tick={{ fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="rounded-lg border bg-background p-3 shadow-lg">
                        <p className="font-medium">{data.route}</p>
                        <p className="text-sm text-primary">
                          {data.bookings} bookings
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(data.revenue)} revenue
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="bookings" 
                fill="hsl(var(--chart-2))"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-[300px] items-center justify-center text-muted-foreground">
            No data available
          </div>
        )}
      </CardContent>
    </Card>
  );
}
