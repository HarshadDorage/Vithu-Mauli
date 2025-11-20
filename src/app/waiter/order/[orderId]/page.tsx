'use client';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { collection, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { useState, useMemo, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { Input } from '@/components/ui/input';
import { MinusCircle, PlusCircle, ShoppingCart, CheckCircle, Hourglass, Utensils, Receipt, ArrowLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { OrderSummaryDialog } from '@/components/order-summary-dialog';

type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
};

type OrderItem = {
  itemId: string;
  name: string;
  price: number;
  qty: number;
};

type Order = {
    id: string;
    orderNumber: string;
    tableId: string;
    orderItems: OrderItem[];
    status: 'draft' | 'pending' | 'preparing' | 'ready' | 'served' | 'billed' | 'confirming';
    totalAmount: number;
}

export default function EditOrderPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { firestore, user } = useFirebase();
  
  const orderId = params.orderId as string;

  const [localOrderItems, setLocalOrderItems] = useState<Map<string, OrderItem>>(new Map());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const orderRef = useMemoFirebase(() => {
    if (!firestore || !orderId) return null;
    return doc(firestore, 'orders', orderId);
  }, [firestore, orderId]);

  const { data: order, isLoading: isLoadingOrder, error: orderError } = useDoc<Order>(orderRef);
  
  const menuItemsCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'menuItems');
  }, [firestore]);

  const { data: menuItems, isLoading: isLoadingMenu } = useCollection<MenuItem>(menuItemsCollection);

  useEffect(() => {
    if (order?.orderItems) {
      const itemsMap = new Map<string, OrderItem>();
      order.orderItems.forEach(item => {
        itemsMap.set(item.itemId, item);
      });
      setLocalOrderItems(itemsMap);
    }
  }, [order]);

  const handleUpdateQuantity = (itemId: string, newQty: number) => {
    setLocalOrderItems((prev) => {
      const newItems = new Map(prev);
      const existingItem = newItems.get(itemId);
      if (existingItem) {
        if (newQty <= 0) {
          newItems.delete(itemId);
        } else {
          newItems.set(itemId, { ...existingItem, qty: newQty });
        }
      }
      return newItems;
    });
  };

  const handleAddItem = (item: MenuItem) => {
    setLocalOrderItems((prev) => {
      const newItems = new Map(prev);
      const existingItem = newItems.get(item.id);
      if (existingItem) {
        newItems.set(item.id, { ...existingItem, qty: existingItem.qty + 1 });
      } else {
        newItems.set(item.id, {
          itemId: item.id,
          name: item.name,
          price: item.price,
          qty: 1,
        });
      }
      return newItems;
    });
  };


  const totalAmount = useMemo(() => {
    return Array.from(localOrderItems.values()).reduce((total, item) => total + item.price * item.qty, 0);
  }, [localOrderItems]);
  
  const totalItems = useMemo(() => {
     return Array.from(localOrderItems.values()).reduce((total, item) => total + item.qty, 0);
  }, [localOrderItems]);

  const handleUpdateOrder = async () => {
    if (!firestore || !orderRef || localOrderItems.size === 0) return;

    setIsSubmitting(true);
    const orderData = {
        orderItems: Array.from(localOrderItems.values()),
        totalAmount: totalAmount,
    };
    updateDoc(orderRef, orderData)
    .then(() => {
        toast({ title: 'Order Updated', description: 'The draft order has been saved.' });
    })
    .catch((serverError) => {
         const permissionError = new FirestorePermissionError({
            path: orderRef.path,
            operation: 'update',
            requestResourceData: orderData,
        });
        errorEmitter.emit('permission-error', permissionError);
    }).finally(() => {
        setIsSubmitting(false);
    });
  };

  const handleConfirmOrder = async () => {
    if (!firestore || !orderRef || localOrderItems.size === 0) return;
    setIsSubmitting(true);
    const finalOrderData = {
        orderItems: Array.from(localOrderItems.values()),
        totalAmount: totalAmount,
        status: 'pending',
    };
     updateDoc(orderRef, finalOrderData)
    .then(() => {
        toast({
            title: 'Order Placed!',
            description: `Order #${order?.orderNumber} has been sent to the kitchen.`,
        });
        router.push('/waiter/dashboard');
    })
    .catch((serverError) => {
         const permissionError = new FirestorePermissionError({
            path: orderRef.path,
            operation: 'update',
            requestResourceData: finalOrderData,
        });
        errorEmitter.emit('permission-error', permissionError);
    }).finally(() => {
        setIsSubmitting(false);
    });
  }

  const handleBillAndClose = async () => {
    if (!firestore || !order) return;
    setIsSubmitting(true);
    try {
        const batch = writeBatch(firestore);
        
        const currentOrderRef = doc(firestore, 'orders', order.id);
        batch.update(currentOrderRef, { status: 'billed' });
        
        const tableRef = doc(firestore, 'tables', order.tableId);
        batch.update(tableRef, { status: 'Available', orderId: null });

        await batch.commit();
        toast({ title: 'Table Closed', description: `Table ${order.tableId.replace('table-', '')} is now available.` });
        router.push('/waiter/dashboard');

    } catch(error: any) {
        toast({ variant: 'destructive', title: 'Failed to close table', description: error.message });
    } finally {
        setIsSubmitting(false);
    }
  }
  
  const menuCategories = useMemo(() => {
    if (!menuItems) return {};
    return menuItems.reduce((acc, item) => {
        const category = item.category || 'Uncategorized';
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(item);
        return acc;
    }, {} as Record<string, MenuItem[]>);
  }, [menuItems]);

  const getStatusBadge = (status: Order['status']) => {
    const variants = {
        draft: <Badge variant="outline" className="gap-1">Draft</Badge>,
        pending: <Badge variant="destructive" className="gap-1"><Hourglass className="h-3 w-3"/>Pending</Badge>,
        preparing: <Badge className="bg-amber-500 text-white gap-1"><Utensils className="h-3 w-3"/>Preparing</Badge>,
        ready: <Badge className="bg-green-500 text-white gap-1"><CheckCircle className="h-3 w-3"/>Ready for Pickup</Badge>,
        served: <Badge variant="secondary" className="gap-1"><CheckCircle className="h-3 w-3"/>Served</Badge>,
        billed: <Badge variant="outline" className="gap-1"><Receipt className="h-3 w-3"/>Billed</Badge>,
        confirming: <Badge variant="default" className="gap-1">Confirming</Badge>,
    };
    return variants[status] || null;
  }

  if (isLoadingOrder) {
    return <div className="p-8 text-center">Loading order details...</div>;
  }
  if (orderError) {
      return <div className="p-8 text-center text-red-500">Error loading order: {orderError.message}</div>
  }
  if (!order) {
    return <div className="p-8 text-center">Order not found.</div>;
  }

  const isOrderEditable = order.status === 'draft';

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
       <div className="p-4 sm:px-6">
            <PageHeader title={`Order #${order.orderNumber} - Table ${order.tableId.replace('table-','')}`}>
                <div className='flex items-center gap-4'>
                    {getStatusBadge(order.status)}
                    <Button variant="outline" onClick={() => router.push('/waiter/dashboard')}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Tables
                    </Button>
                </div>
            </PageHeader>
       </div>
       <OrderSummaryDialog
            isOpen={confirmDialogOpen}
            setIsOpen={setConfirmDialogOpen}
            orderItems={Array.from(localOrderItems.values())}
            totalAmount={totalAmount}
            onConfirm={handleConfirmOrder}
            isSubmitting={isSubmitting}
        />
       <div className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-6 px-4 sm:px-6 pb-4 overflow-hidden">
            <Card className="lg:col-span-2 flex flex-col overflow-hidden">
                 <CardContent className="p-4 flex-grow overflow-hidden">
                    <ScrollArea className="h-full">
                        <div className="pr-4">
                         {isLoadingMenu && <p>Loading menu...</p>}
                         {Object.entries(menuCategories).sort(([a], [b]) => a.localeCompare(b)).map(([category, items]) => (
                            <div key={category} className="mb-8">
                                <h2 className="text-2xl font-headline font-bold mb-4 border-b pb-2">{category}</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {items.map((item) => (
                                        <Card key={item.id} className="flex flex-col">
                                            <CardContent className="p-3 flex-grow flex flex-col">
                                                <h3 className="font-semibold text-base flex-grow">{item.name}</h3>
                                                <p className="text-muted-foreground text-sm mb-2">₹{item.price.toFixed(2)}</p>
                                                {localOrderItems.has(item.id) ? (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateQuantity(item.id, (localOrderItems.get(item.id)?.qty || 0) - 1)} disabled={!isOrderEditable}><MinusCircle /></Button>
                                                        <Input type="number" value={localOrderItems.get(item.id)?.qty} readOnly className="h-8 w-12 text-center p-0" />
                                                         <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateQuantity(item.id, (localOrderItems.get(item.id)?.qty || 0) + 1)} disabled={!isOrderEditable}><PlusCircle /></Button>
                                                    </div>
                                                ) : (
                                                    <Button variant="outline" size="sm" className="w-full" onClick={() => handleAddItem(item)} disabled={!isOrderEditable}>Add to Order</Button>
                                                )}
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                         ))}
                        </div>
                    </ScrollArea>
                 </CardContent>
            </Card>
            <Card className="flex flex-col overflow-hidden">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ShoppingCart />
                        Current Order
                    </CardTitle>
                </CardHeader>
                 <CardContent className="flex-grow flex flex-col p-0 overflow-hidden">
                    <ScrollArea className="flex-grow">
                        <div className="px-6">
                            {localOrderItems.size === 0 ? (
                                <p className="text-muted-foreground text-center py-10">No items in this order.</p>
                            ) : (
                                <ul className="divide-y">
                                    {Array.from(localOrderItems.values()).map(item => (
                                        <li key={item.itemId} className="py-3">
                                            <div className="flex justify-between items-start">
                                                <p className="font-medium pr-2">{item.name}</p>
                                                <p className="font-mono whitespace-nowrap">₹{(item.price * item.qty).toFixed(2)}</p>
                                            </div>
                                            <div className="flex items-center justify-between text-sm text-muted-foreground mt-1">
                                                <span>@ ₹{item.price.toFixed(2)}</span>
                                                <div className="flex items-center gap-2">
                                                     <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleUpdateQuantity(item.itemId, item.qty - 1)} disabled={!isOrderEditable}><MinusCircle className="h-4 w-4" /></Button>
                                                    <span>{item.qty}</span>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleUpdateQuantity(item.itemId, item.qty + 1)} disabled={!isOrderEditable}><PlusCircle className="h-4 w-4" /></Button>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </ScrollArea>
                    <CardFooter className="flex flex-col gap-4 border-t pt-6 mt-auto">
                        <div className="w-full flex justify-between font-bold text-lg">
                            <span>Total ({totalItems} items)</span>
                            <span>₹{totalAmount.toFixed(2)}</span>
                        </div>
                        <div className="w-full grid grid-cols-1 gap-2">
                            {order.status === 'draft' ? (
                                <>
                                    <Button
                                        className="w-full"
                                        size="lg"
                                        variant="outline"
                                        onClick={handleUpdateOrder}
                                        disabled={isSubmitting || localOrderItems.size === 0}
                                    >
                                        {isSubmitting ? 'Saving...' : 'Save Draft'}
                                    </Button>
                                    <Button
                                        className="w-full"
                                        size="lg"
                                        variant="default"
                                        onClick={() => setConfirmDialogOpen(true)}
                                        disabled={isSubmitting || localOrderItems.size === 0}
                                    >
                                        Review & Place Order
                                    </Button>
                                </>
                            ) : (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button
                                        className="w-full"
                                        size="lg"
                                        variant="destructive"
                                        disabled={isSubmitting || order.status === 'billed'}
                                        >
                                            Generate Bill & Close Table
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will mark the order as billed and make the table available. This action cannot be undone.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleBillAndClose}>
                                            Yes, Generate Bill
                                        </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            )}
                        </div>
                    </CardFooter>
                 </CardContent>
            </Card>
       </div>
    </div>
  );
}

    