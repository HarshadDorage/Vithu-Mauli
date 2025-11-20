'use client';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, updateDoc, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Order = {
  id: string;
  orderNumber: string;
  tableId: string;
  orderItems: { name: string; qty: number }[];
  status: 'pending' | 'preparing' | 'ready' | 'served' | 'billed';
  orderTime: { seconds: number; nanoseconds: number };
};

export default function ChefOrdersPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'pending' | 'preparing' | 'all-active'>('all-active');

  const ordersCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'orders'),
      where('status', 'in', ['pending', 'preparing', 'ready'])
    );
  }, [firestore]);

  const { data: orders, isLoading } = useCollection<Order>(ordersCollection);
  const prevOrdersRef = useRef<Order[] | null>(null);

  useEffect(() => {
    if (orders && prevOrdersRef.current) {
      if (orders.length > prevOrdersRef.current.length) {
        const newOrders = orders.filter(
          (order) =>
            !prevOrdersRef.current?.some(
              (prevOrder) => prevOrder.id === order.id
            ) && order.status === 'pending'
        );
        if (newOrders.length > 0) {
          toast({
            title: 'New Order Received!',
            description: `Order #${newOrders[0].orderNumber} for Table ${newOrders[0].tableId.replace('table-','')}`,
          });
          // Optional: play a sound
          // new Audio('/notification.mp3').play();
        }
      }
    }
    prevOrdersRef.current = orders;
  }, [orders, toast]);

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    if (!firestore) return;
    const orderRef = doc(firestore, 'orders', orderId);
    try {
      await updateDoc(orderRef, { status });
      toast({
        title: 'Order Status Updated',
        description: `Order is now "${status}". Waiter has been notified.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error updating status',
        description: error.message,
      });
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-red-500 hover:bg-red-600';
      case 'preparing':
        return 'bg-amber-500 hover:bg-amber-600';
      case 'ready':
        return 'bg-green-500 hover:bg-green-600';
      case 'served':
        return 'bg-blue-500 hover:bg-blue-600';
      default:
        return 'bg-gray-500';
    }
  };
  
  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    const sorted = [...orders].sort((a, b) => a.orderTime.seconds - b.orderTime.seconds);
    if (statusFilter === 'all-active') {
      return sorted.filter(o => ['pending', 'preparing'].includes(o.status));
    }
    return sorted.filter(o => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
            <div>
                <CardTitle>Kitchen Orders</CardTitle>
                <CardDescription>
                View and manage all incoming and ongoing orders.
                </CardDescription>
            </div>
            <div className="w-[180px]">
                <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val as any)}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all-active">Active Orders</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="preparing">Preparing</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </CardHeader>
      </Card>
      {isLoading && <div className="text-center text-muted-foreground">Loading orders...</div>}
      {!isLoading && filteredOrders.length === 0 && (
         <div className="flex items-center justify-center h-64 border-2 border-dashed rounded-lg">
            <p className="text-muted-foreground">No active orders right now.</p>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredOrders.map((order) => (
          <Card key={order.id} className="flex flex-col">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Table {order.tableId.replace('table-','')}</CardTitle>
                  <CardDescription>Order #{order.orderNumber}</CardDescription>
                </div>
                <Badge className={getStatusColor(order.status) + ' text-white'}>{order.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex-grow">
              <ul className="space-y-2 text-sm">
                {order.orderItems.map((item, index) => (
                  <li key={index} className="flex justify-between">
                    <span>{item.name}</span>
                    <span className="font-bold">x{item.qty}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="default"
                className="bg-amber-500 hover:bg-amber-600"
                onClick={() => updateOrderStatus(order.id, 'preparing')}
                disabled={order.status !== 'pending'}
              >
                Start Preparing
              </Button>
               <Button
                size="sm"
                variant="default"
                className="bg-green-500 hover:bg-green-600"
                onClick={() => updateOrderStatus(order.id, 'ready')}
                disabled={order.status !== 'preparing'}
              >
                Mark as Ready
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
