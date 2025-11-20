'use client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "./ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";

type OrderItem = {
  name: string;
  price: number;
  qty: number;
};

interface OrderSummaryDialogProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    orderItems: OrderItem[];
    totalAmount: number;
    onConfirm: () => void;
    isSubmitting: boolean;
}

export function OrderSummaryDialog({ isOpen, setIsOpen, orderItems, totalAmount, onConfirm, isSubmitting }: OrderSummaryDialogProps) {

    if (!isOpen) return null;

    return (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Confirm Order</AlertDialogTitle>
                <AlertDialogDescription>
                    Please review the order items below before sending to the kitchen.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <ScrollArea className="max-h-60 pr-4">
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Item</TableHead>
                                <TableHead className="text-center">Qty</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orderItems.map(item => (
                                <TableRow key={item.name}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-center">{item.qty}</TableCell>
                                    <TableCell className="text-right font-mono">₹{(item.price * item.qty).toFixed(2)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </ScrollArea>
                 <div className="w-full flex justify-between font-bold text-lg pt-4 border-t">
                    <span>Total</span>
                    <span>₹{totalAmount.toFixed(2)}</span>
                </div>
                <AlertDialogFooter>
                <AlertDialogCancel disabled={isSubmitting}>Go Back</AlertDialogCancel>
                <AlertDialogAction onClick={onConfirm} disabled={isSubmitting}>
                    {isSubmitting ? 'Confirming...' : 'Confirm & Place Order'}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
