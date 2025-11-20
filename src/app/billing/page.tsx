'use client';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from "lucide-react";
import { useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter } from "@/firebase";
import { collection, doc, getDoc, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

type OrderItem = {
    itemId: string;
    name: string;
    qty: number;
    price: number;
}

type Order = {
  id: string;
  orderNumber: string;
  tableId: string;
  totalAmount: number;
  status: string;
  orderTime: { seconds: number };
  orderItems: OrderItem[];
};

export default function BillingPage() {
  const { firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    const checkRole = async () => {
      if (!firestore) return;
      const userDocRef = doc(firestore, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const userRole = userDoc.data().role;
        // Admins and Billing users can access this page
        if (userRole === 'admin' || userRole === 'billing') {
          setIsAuthorized(true);
        } else {
          router.push('/login');
        }
      } else {
        router.push('/login');
      }
    };
    checkRole();
  }, [isUserLoading, user, firestore, router]);

  const ordersCollection = useMemoFirebase(() => {
    if (!firestore || !isAuthorized) return null;
    return collection(firestore, 'orders');
  }, [firestore, isAuthorized]);

  const { data: orders, isLoading } = useCollection<Order>(ordersCollection);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (!firestore) return;
    const orderRef = doc(firestore, 'orders', orderId);
    
    const updateData = { status: newStatus };

    updateDoc(orderRef, updateData)
      .then(() => {
        toast({
          title: 'Status Updated',
          description: `Order status has been changed to "${newStatus}".`,
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: orderRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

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
  
  if (!isAuthorized || isLoading) {
    return <div>Loading...</div>;
  }


  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>All Orders</CardTitle>
          <CardDescription>View and manage all orders.</CardDescription>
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
                  <TableCell>{order.tableId.replace('table-','')}</TableCell>
                  <TableCell>₹{order.totalAmount?.toFixed(2) ?? '0.00'}</TableCell>
                  <TableCell>{new Date(order.orderTime.seconds * 1000).toLocaleString()}</TableCell>
                  <TableCell>
                    <Select value={order.status} onValueChange={(newStatus) => handleStatusChange(order.id, newStatus)}>
                        <SelectTrigger className="w-32">
                           <SelectValue placeholder="Change status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="preparing">Preparing</SelectItem>
                            <SelectItem value="ready">Ready</SelectItem>
                            <SelectItem value="served">Served</SelectItem>
                            <SelectItem value="billed">Billed</SelectItem>
                        </SelectContent>
                    </Select>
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
                        <DropdownMenuItem onClick={() => router.push(`/billing/order/${order.id}`)}>
                          View Details
                        </DropdownMenuItem>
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
