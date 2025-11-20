'use client';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, PlusCircle, FileText } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

type Table = {
  id: string;
  tableNumber: string;
  capacity: number;
  status: 'Available' | 'Occupied' | 'Reserved';
  orderId?: string;
};

type Order = {
  id: string;
  orderNumber: string;
  tableId: string;
  status: 'draft' | 'pending' | 'preparing' | 'ready' | 'served' | 'billed';
};

export default function WaiterDashboardPage() {
  const { firestore, user } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();

  const tablesCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'tables');
  }, [firestore]);

  const { data: tables, isLoading } = useCollection<Table>(tablesCollection);

  // Listen for orders created by this waiter that are ready
  const readyOrdersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'orders'),
      where('createdBy', '==', user.uid),
      where('status', '==', 'ready')
    );
  }, [firestore, user]);

  const { data: readyOrders } = useCollection<Order>(readyOrdersQuery);
  const previousReadyOrders = useRef<Order[]>([]);

  useEffect(() => {
    if (readyOrders && readyOrders.length > (previousReadyOrders.current?.length ?? 0)) {
       const newReadyOrders = readyOrders.filter(order => 
         !previousReadyOrders.current.some(prev => prev.id === order.id)
       );

       newReadyOrders.forEach(order => {
           toast({
                title: 'Order Ready for Pickup!',
                description: `Order #${order.orderNumber} for Table ${order.tableId.replace('table-','')} is ready.`,
            });
       });
    }
    previousReadyOrders.current = readyOrders || [];
  }, [readyOrders, toast]);


  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Available':
        return 'secondary';
      case 'Occupied':
        return 'default';
      case 'Reserved':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getStatusClass = (status: string) => {
    if (status === 'Occupied') return 'bg-primary text-primary-foreground';
    if (status === 'Reserved')
      return 'bg-accent text-accent-foreground border-accent';
    return '';
  };

  const handleTableClick = (table: Table) => {
    if (table.status === 'Available') {
      router.push(`/waiter/order/new?tableId=${table.id}&tableNumber=${table.tableNumber}`);
    } else if (table.status === 'Occupied' && table.orderId) {
      router.push(`/waiter/order/${table.orderId}`);
    } else {
        // Maybe show a toast or alert for reserved/unhandled occupied tables
      console.log(`Table ${table.tableNumber} is ${table.status}.`);
    }
  };

  return (
    <div className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <Card>
        <CardHeader className="px-7">
          <CardTitle>Tables</CardTitle>
          <CardDescription>Select a table to create or view an order.</CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading && <div className="text-center p-8">Loading tables...</div>}
            {!isLoading && (!tables || tables.length === 0) && (
                 <div className="text-center p-8 text-muted-foreground">No tables found. An admin can add tables from the settings page.</div>
            )}
            {tables && tables.length > 0 && (
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                    {tables?.sort((a, b) => parseInt(a.tableNumber) - parseInt(b.tableNumber)).map((table) => (
                    <Card
                        key={table.id}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow"
                        onClick={() => handleTableClick(table)}
                    >
                        <CardHeader className="flex-row items-center justify-between pb-2">
                        <CardTitle className="text-lg font-headline">
                            Table {table.tableNumber}
                        </CardTitle>
                        <Badge
                            variant={getStatusVariant(table.status)}
                            className={getStatusClass(table.status)}
                        >
                            {table.status}
                        </Badge>
                        </CardHeader>
                        <CardContent className="flex-grow flex items-center justify-center">
                        <div className="flex items-center text-muted-foreground">
                            <Users className="w-5 h-5 mr-2" />
                            <span className="text-lg font-medium">
                            {table.capacity} Seats
                            </span>
                        </div>
                        </CardContent>
                        <CardFooter>
                        <Button
                            className="w-full"
                            disabled={table.status === 'Reserved'}
                        >
                            {table.status === 'Available' ? (
                                <>
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Create Order
                                </>
                            ) : (
                                 <>
                                    <FileText className="mr-2 h-4 w-4" />
                                    View Order
                                </>
                            )}
                        </Button>
                        </CardFooter>
                    </Card>
                    ))}
                </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
