'use client';
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, TrendingUp, Utensils, ShoppingBag, Star } from "lucide-react";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, doc, getDoc } from "firebase/firestore";
import { useMemo, useState, useEffect } from "react";
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, format } from 'date-fns';
import { useRouter } from "next/navigation";

type OrderItem = {
    itemId: string;
    name: string;
    qty: number;
    price: number;
}

type Order = {
    id: string;
    orderNumber: string;
    orderItems: OrderItem[];
    totalAmount: number;
    orderTime: { seconds: number; nanoseconds: number };
}

type SalesData = {
    name: string;
    revenue: number;
}

type TopItemData = {
    name: string;
    quantity: number;
}

const revenueChartConfig = {
  revenue: {
    label: "Revenue",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export default function ReportsPage() {
    const { firestore, user, isUserLoading } = useFirebase();
    const router = useRouter();
    const [timeRange, setTimeRange] = useState('daily');
    const [isAuthorized, setIsAuthorized] = useState(false);

    useEffect(() => {
        if (isUserLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }
        const checkAdmin = async () => {
            if (!firestore) return;
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists() && userDoc.data().role === 'admin') {
                setIsAuthorized(true);
            } else {
                router.push('/login'); // Redirect non-admins
            }
        };
        checkAdmin();
    }, [isUserLoading, user, firestore, router]);

    const ordersCollection = useMemoFirebase(() => {
        if (!firestore || !isAuthorized) return null;
        return collection(firestore, 'orders');
    }, [firestore, isAuthorized]);

    const { data: orders, isLoading } = useCollection<Order>(ordersCollection);

    const filteredData = useMemo(() => {
        if (!orders) return { filteredOrders: [], revenueChartData: [], topItems: [] };

        let startDate: Date;
        let endDate: Date = new Date();

        switch (timeRange) {
            case 'weekly':
                startDate = startOfWeek(new Date());
                endDate = endOfWeek(new Date());
                break;
            case 'monthly':
                startDate = startOfMonth(new Date());
                endDate = endOfMonth(new Date());
                break;
            case 'daily':
            default:
                startDate = startOfDay(new Date());
                endDate = endOfDay(new Date());
                break;
        }

        const filteredOrders = orders.filter(order => {
            const orderDate = new Date(order.orderTime.seconds * 1000);
            return orderDate >= startDate && orderDate <= endDate;
        });

        // Process data for charts
        const revenueByPeriod: { [key: string]: number } = {};
        const itemsCount: { [key: string]: { name: string; quantity: number } } = {};
        
        filteredOrders.forEach(order => {
            const orderDate = new Date(order.orderTime.seconds * 1000);
            let key: string;

            if (timeRange === 'daily') key = format(orderDate, 'ha'); // Hour
            else if (timeRange === 'weekly') key = format(orderDate, 'E'); // Day of week (Mon, Tue)
            else key = format(orderDate, 'dd'); // Day of month

            if (!revenueByPeriod[key]) revenueByPeriod[key] = 0;
            revenueByPeriod[key] += order.totalAmount;

            order.orderItems.forEach(item => {
                if(!itemsCount[item.itemId]) {
                    itemsCount[item.itemId] = { name: item.name, quantity: 0 };
                }
                itemsCount[item.itemId].quantity += item.qty;
            });
        });

        let revenueChartData: SalesData[] = [];
        if (timeRange === 'weekly') {
            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            revenueChartData = days.map(day => ({ name: day, revenue: revenueByPeriod[day] || 0 }));
        } else {
             revenueChartData = Object.keys(revenueByPeriod).map(key => ({
                name: key,
                revenue: revenueByPeriod[key]
            })).sort((a,b) => a.name.localeCompare(b.name));
        }

        const topItems: TopItemData[] = Object.values(itemsCount)
            .sort((a,b) => b.quantity - a.quantity)
            .slice(0, 5);


        return { filteredOrders, revenueChartData, topItems };

    }, [orders, timeRange]);

    const totalRevenue = useMemo(() => filteredData.filteredOrders.reduce((acc, order) => acc + order.totalAmount, 0), [filteredData.filteredOrders]);
    const totalOrders = filteredData.filteredOrders.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;


  if (!isAuthorized || isLoading) {
      return (
        <div className="p-4 sm:p-6 lg:p-8">
          <PageHeader title="Reports" />
          <div className="text-center">Loading reports...</div>
        </div>
      )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Reports">
        <Button variant="outline" disabled>
          <Download className="mr-2 h-4 w-4" />
          Export Data
        </Button>
      </PageHeader>

      <Tabs defaultValue="daily" onValueChange={setTimeRange}>
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
        </TabsList>
        <TabsContent value="daily">
            <ReportContent data={filteredData} totalRevenue={totalRevenue} totalOrders={totalOrders} avgOrderValue={avgOrderValue} />
        </TabsContent>
        <TabsContent value="weekly">
            <ReportContent data={filteredData} totalRevenue={totalRevenue} totalOrders={totalOrders} avgOrderValue={avgOrderValue} />
        </TabsContent>
        <TabsContent value="monthly">
            <ReportContent data={filteredData} totalRevenue={totalRevenue} totalOrders={totalOrders} avgOrderValue={avgOrderValue} />
        </TabsContent>
      </Tabs>
    </div>
  );
}


function ReportContent({ data, totalRevenue, totalOrders, avgOrderValue }: { data: any, totalRevenue: number, totalOrders: number, avgOrderValue: number }) {
    const { filteredOrders, revenueChartData, topItems } = data;

    return (
        <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{totalRevenue.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground">Across {totalOrders} orders</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
                        <Utensils className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{avgOrderValue.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground">Average amount per order</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                        <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalOrders}</div>
                        <p className="text-xs text-muted-foreground">Total orders placed</p>
                    </CardContent>
                </Card>
            </div>
            <div className="grid gap-4 md:grid-cols-5 mt-6">
                <Card className="md:col-span-3">
                    <CardHeader>
                        <CardTitle>Revenue Over Time</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={revenueChartConfig} className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                {revenueChartData.length > 0 ? (
                                <LineChart data={revenueChartData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                                    <XAxis dataKey="name" />
                                    <YAxis tickFormatter={(value) => `₹${value}`}/>
                                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                                    <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} />
                                </LineChart>
                                ) : (
                                    <div className="flex items-center justify-center h-full text-muted-foreground">No sales data for this period.</div>
                                )}
                            </ResponsiveContainer>
                        </ChartContainer>
                    </CardContent>
                </Card>
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Top Selling Items</CardTitle>
                        <CardDescription>The most popular items by quantity sold.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {topItems.length > 0 ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Item</TableHead>
                                        <TableHead className="text-right">Quantity Sold</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {topItems.map((item: TopItemData, index: number) => (
                                        <TableRow key={item.name}>
                                            <TableCell className="font-medium flex items-center gap-2">
                                                {index === 0 && <Star className="h-4 w-4 text-amber-500 fill-amber-500" />}
                                                {item.name}
                                            </TableCell>
                                            <TableCell className="text-right font-bold">{item.quantity}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                             <div className="flex items-center justify-center h-full text-muted-foreground">No items sold in this period.</div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

    