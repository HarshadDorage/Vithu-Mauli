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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Order = {
  id: string;
  orderNumber: string;
  tableId: string;
  totalAmount: number;
  status: string;
  orderTime: { seconds: number };
};

export default function AdminOrdersPage() {
  const { firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (isUserLoading || !user || !firestore) return;
    const checkAdmin = async () => {
      const userDocRef = doc(firestore, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists() && userDoc.data().role === 'admin') {
        setIsAuthorized(true);
      } else {
        router.push('/login'); 
      }
    };
    checkAdmin();
  }, [isUserLoading, user, firestore, router]);


  const ordersCollection = useMemoFirebase(() => {
    if (!firestore || !isAuthorized) return null; // Don't query if not authorized
    return collection(firestore, 'orders');
  }, [firestore, isAuthorized]);

  const { data: orders, isLoading } = useCollection<Order>(ordersCollection);

  const getStatusVariant = (status: string) => {
    switch (status) {
        case 'pending': return 'destructive';
        case 'preparing': return 'default';
        case 'ready': return 'default';
        case 'served': return 'secondary';
        case 'billed': return 'secondary';
        default: return 'outline';
    }
  };

  const getStatusClass = (status: string) => {
      if (status === 'preparing' || status === 'ready') return 'bg-accent text-accent-foreground';
      return '';
  }

  if (!isAuthorized) {
    return <div>Loading...</div>; // Or an unauthorized message
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Orders">
        {/* Functionality to be implemented */}
        <Button disabled>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create New Order
        </Button>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle>Current Orders</CardTitle>
          <CardDescription>Manage and track all ongoing orders.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Table No.</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={6} className="text-center">Loading orders...</TableCell></TableRow>}
              {!isLoading && (!orders || orders.length === 0) && <TableRow><TableCell colSpan={6} className="text-center">No orders found.</TableCell></TableRow>}
              {orders?.sort((a,b) => b.orderTime.seconds - a.orderTime.seconds).map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.orderNumber}</TableCell>
                  <TableCell>{order.tableId}</TableCell>
                  <TableCell>₹{order.totalAmount.toFixed(2)}</TableCell>
                  <TableCell>{new Date(order.orderTime.seconds * 1000).toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge
                      variant={getStatusVariant(order.status)}
                      className={getStatusClass(order.status)}
                    >
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Generate Bill</DropdownMenuItem>
                        <DropdownMenuItem>Cancel Order</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
