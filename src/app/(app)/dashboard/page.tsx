'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from '@/components/ui/chart';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/page-header';
import {
  DollarSign,
  UtensilsCrossed,
  Package,
  FileText,
} from 'lucide-react';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { doc, getDoc, collection } from 'firebase/firestore';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

const chartConfig = {
  revenue: {
    label: 'Revenue',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

type Order = {
  id: string;
  tableId: string;
  totalAmount: number;
  status: string;
  orderTime: { seconds: number };
};

type Bill = {
    id: string;
    totalAmount: number;
    createdAt: { seconds: number };
};

type MenuItem = {
    id: string;
    isAvailable: boolean;
}

export default function Dashboard() {
  const { firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    if (!isUserLoading && user && firestore) {
      const getUserRole = async () => {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.role !== 'admin') {
            router.push('/login'); 
          }
        } else {
          router.push('/login');
        }
      };
      getUserRole();
    }
  }, [isUserLoading, user, firestore, router]);

  const ordersCollection = useMemoFirebase(() => firestore ? collection(firestore, 'orders') : null, [firestore]);
  const billsCollection = useMemoFirebase(() => firestore ? collection(firestore, 'bills') : null, [firestore]);
  const menuItemsCollection = useMemoFirebase(() => firestore ? collection(firestore, 'menuItems') : null, [firestore]);

  const { data: orders, isLoading: isLoadingOrders } = useCollection<Order>(ordersCollection);
  const { data: bills, isLoading: isLoadingBills } = useCollection<Bill>(billsCollection);
  const { data: menuItems, isLoading: isLoadingMenuItems } = useCollection<MenuItem>(menuItemsCollection);


  const { totalRevenue, todaysRevenue, salesData, totalOrders, lowStockItems } = useMemo(() => {
    const totalRevenue = bills?.reduce((acc, curr) => acc + curr.totalAmount, 0) || 0;
    
    const today = new Date();
    const startOfToday = startOfDay(today);
    const endOfToday = endOfDay(today);
    const todaysBills = bills?.filter(bill => {
        const billDate = new Date(bill.createdAt.seconds * 1000);
        return billDate >= startOfToday && billDate <= endOfToday;
    });
    const todaysRevenue = todaysBills?.reduce((acc, curr) => acc + curr.totalAmount, 0) || 0;
    
    const salesData: { name: string; revenue: number }[] = [];
    const days = Array.from({ length: 7 }, (_, i) => subDays(today, i)).reverse();
    days.forEach(day => {
        const dayKey = format(day, 'E'); // Mon, Tue, etc.
        const start = startOfDay(day);
        const end = endOfDay(day);

        const dailyBills = bills?.filter(bill => {
            const billDate = new Date(bill.createdAt.seconds * 1000);
            return billDate >= start && billDate <= end;
        });

        const dailyRevenue = dailyBills?.reduce((acc, curr) => acc + curr.totalAmount, 0) || 0;
        salesData.push({ name: dayKey, revenue: dailyRevenue });
    });

    const totalOrders = orders?.length || 0;

    const lowStockItems = menuItems?.filter(item => !item.isAvailable).length || 0;

    return { totalRevenue, todaysRevenue, salesData, totalOrders, lowStockItems };
  }, [bills, orders, menuItems]);


  if (isUserLoading || isLoadingOrders || isLoadingBills || isLoadingMenuItems) {
    return <div>Loading...</div>; // Or a spinner component
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Dashboard" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{totalRevenue.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              All time revenue
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <UtensilsCrossed className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{totalOrders}</div>
            <p className="text-xs text-muted-foreground">
              All time orders
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Bills</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{todaysRevenue.toLocaleString()}</div>
             <p className="text-xs text-muted-foreground">
              Total amount billed today
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Unavailable Items
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockItems}</div>
            <p className="text-xs text-muted-foreground">
              Items marked as unavailable
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-7 mt-6">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Sales Overview</CardTitle>
            <CardDescription>Last 7 days performance.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={salesData}
                  margin={{ top: 20, right: 20, left: -10, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={(value) => `₹${value / 1000}k`}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent />}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="var(--color-revenue)"
                    radius={8}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>A list of the most recent orders.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Table</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.sort((a,b) => b.orderTime.seconds - a.orderTime.seconds).slice(0, 5).map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.id.slice(-6)}</TableCell>
                    <TableCell>{order.tableId.replace('table-','')}</TableCell>
                    <TableCell>₹{order.totalAmount.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          order.status === 'billed'
                            ? 'secondary'
                            : order.status === 'preparing'
                            ? 'default'
                            : 'outline'
                        }
                        className={
                          order.status === 'preparing'
                            ? 'bg-accent text-accent-foreground'
                            : ''
                        }
                      >
                        {order.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

    