'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import { useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { collection, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { Input } from '@/components/ui/input';
import { MinusCircle, PlusCircle, ShoppingCart, ArrowLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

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

export default function NewOrderPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const { firestore, user } = useFirebase();

  const tableId = searchParams.get('tableId');
  const tableNumber = searchParams.get('tableNumber');

  const [orderItems, setOrderItems] = useState<Map<string, OrderItem>>(new Map());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const menuItemsCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'menuItems');
  }, [firestore]);

  const { data: menuItems, isLoading: isLoadingMenu } = useCollection<MenuItem>(menuItemsCollection);

  const handleAddItem = (item: MenuItem) => {
    setOrderItems((prev) => {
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

  const handleUpdateQuantity = (itemId: string, newQty: number) => {
    setOrderItems((prev) => {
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

  const totalAmount = useMemo(() => {
    return Array.from(orderItems.values()).reduce((total, item) => total + item.price * item.qty, 0);
  }, [orderItems]);
  
  const totalItems = useMemo(() => {
     return Array.from(orderItems.values()).reduce((total, item) => total + item.qty, 0);
  }, [orderItems]);

  const handleOrderAction = async (status: 'draft' | 'pending') => {
    if (!firestore || !user || !tableId) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not place order. Missing required information.' });
      return;
    }
    if (orderItems.size === 0) {
      toast({ variant: 'destructive', title: 'Empty Order', description: 'Please add items to the order before submitting.' });
      return;
    }
    
    setIsSubmitting(true);
    
    const batch = writeBatch(firestore);
    
    const newOrderRef = doc(collection(firestore, 'orders'));
    const orderNumber = newOrderRef.id.slice(-6).toUpperCase();
    
    const orderData = {
        orderNumber,
        tableId,
        orderItems: Array.from(orderItems.values()),
        orderTime: serverTimestamp(),
        status,
        createdBy: user.uid,
        totalAmount: totalAmount,
    };
    batch.set(newOrderRef, orderData);

    const tableRef = doc(firestore, 'tables', tableId);
    batch.update(tableRef, { status: 'Occupied', orderId: newOrderRef.id });
    
    batch.commit().then(() => {
      toast({
          title: status === 'draft' ? 'Order Held!' : 'Order Placed!',
          description: status === 'draft' 
            ? `Draft order for Table ${tableNumber} has been saved.`
            : `Order #${orderNumber} for Table ${tableNumber} has been sent to the kitchen.`,
      });
      router.push('/waiter/dashboard');
    }).catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: newOrderRef.path,
            operation: 'create',
            requestResourceData: orderData,
        });
        errorEmitter.emit('permission-error', permissionError);
        toast({
          variant: 'destructive',
          title: 'Order Failed',
          description: 'Could not place the order due to a permissions issue.',
        })
    }).finally(() => {
        setIsSubmitting(false);
    });
  };


  if (!tableId || !tableNumber) {
    return <div className="text-center p-8">Invalid table information. Please go back and select a table.</div>;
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


  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
       <div className="p-4 sm:px-6">
            <PageHeader title={`New Order for Table ${tableNumber}`}>
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Tables
                </Button>
            </PageHeader>
       </div>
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
                                                {orderItems.has(item.id) ? (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateQuantity(item.id, (orderItems.get(item.id)?.qty || 0) - 1)}><MinusCircle /></Button>
                                                        <Input type="number" value={orderItems.get(item.id)?.qty} readOnly className="h-8 w-12 text-center p-0" />
                                                         <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateQuantity(item.id, (orderItems.get(item.id)?.qty || 0) + 1)}><PlusCircle /></Button>
                                                    </div>
                                                ) : (
                                                    <Button variant="outline" size="sm" className="w-full" onClick={() => handleAddItem(item)}>Add to Order</Button>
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
                            {orderItems.size === 0 ? (
                                <p className="text-muted-foreground text-center py-10">No items added yet.</p>
                            ) : (
                                <ul className="divide-y">
                                    {Array.from(orderItems.values()).map(item => (
                                        <li key={item.itemId} className="py-3">
                                            <div className="flex justify-between items-start">
                                                <p className="font-medium pr-2">{item.name}</p>
                                                <p className="font-mono whitespace-nowrap">₹{(item.price * item.qty).toFixed(2)}</p>
                                            </div>
                                            <div className="flex items-center justify-between text-sm text-muted-foreground mt-1">
                                                <span>@ ₹{item.price.toFixed(2)}</span>
                                                <div className="flex items-center gap-2">
                                                     <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleUpdateQuantity(item.itemId, item.qty - 1)}><MinusCircle className="h-4 w-4" /></Button>
                                                    <span>{item.qty}</span>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleUpdateQuantity(item.itemId, item.qty + 1)}><PlusCircle className="h-4 w-4" /></Button>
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
                         <div className="w-full grid grid-cols-2 gap-2">
                            <Button 
                                className="w-full"
                                size="lg"
                                variant="outline"
                                onClick={() => handleOrderAction('draft')}
                                disabled={isSubmitting || orderItems.size === 0}
                            >
                                {isSubmitting ? 'Holding...' : 'Hold Order'}
                            </Button>
                             <Button 
                                className="w-full"
                                size="lg"
                                onClick={() => handleOrderAction('pending')}
                                disabled={isSubmitting || orderItems.size === 0}
                            >
                                {isSubmitting ? 'Sending...' : 'Send to Chef'}
                            </Button>
                        </div>
                    </CardFooter>
                 </CardContent>
            </Card>
       </div>
    </div>
  );
}
