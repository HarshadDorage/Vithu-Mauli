'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "./ui/scroll-area";
import { Button } from "./ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { format } from "date-fns";
import { Separator } from "./ui/separator";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useState } from "react";

type OrderItem = {
  name: string;
  price: number;
  qty: number;
};

type Order = {
  id: string;
  orderNumber: string;
  tableId: string;
  orderItems: OrderItem[];
  totalAmount: number;
  orderTime: { seconds: number };
}

interface BillDialogProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    order: Order | null;
}

export function BillDialog({ isOpen, setIsOpen, order }: BillDialogProps) {
    const [isGenerating, setIsGenerating] = useState(false);

    if (!isOpen || !order) return null;

    const generatePdf = () => {
        const billContent = document.getElementById('bill-content');
        if (!billContent) return;

        setIsGenerating(true);

        html2canvas(billContent, {
            scale: 2, // Increase scale for better quality
            useCORS: true,
            backgroundColor: '#ffffff'
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            // A4 size in points (width, height)
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'pt',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const ratio = canvasWidth / pdfWidth;
            const scaledHeight = canvasHeight / ratio;
            
            // If the content is larger than one page, it will be clipped.
            // For multi-page, more complex logic is needed. This is a single-page implementation.
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, Math.min(scaledHeight, pdfHeight));
            pdf.save(`Bill-${order.orderNumber}.pdf`);
            setIsGenerating(false);
        }).catch(err => {
            console.error("Could not generate PDF", err);
            setIsGenerating(false);
        });
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md p-0">
                <div id="bill-content" className="p-6 bg-white text-black">
                    <DialogHeader className="text-center space-y-2 mb-4">
                        <DialogTitle className="font-headline text-3xl font-bold">Vithu Mauli Veg</DialogTitle>
                        <DialogDescription className="text-gray-600">
                            Bill for Order #{order.orderNumber}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="my-4 text-sm grid grid-cols-2 gap-x-4">
                        <div>
                            <p><strong>Order No:</strong> {order.orderNumber}</p>
                            <p><strong>Table No:</strong> {order.tableId.replace('table-','')}</p>
                        </div>
                        <div className="text-right">
                           <p><strong>Date:</strong> {format(new Date(order.orderTime.seconds * 1000), 'dd/MM/yyyy')}</p>
                           <p><strong>Time:</strong> {format(new Date(order.orderTime.seconds * 1000), 'p')}</p>
                        </div>
                    </div>
                    <Separator className="my-2 bg-gray-300"/>
                    <div className="min-h-[200px]">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="text-black">Item</TableHead>
                                    <TableHead className="text-center text-black">Qty</TableHead>
                                    <TableHead className="text-right text-black">Price</TableHead>
                                    <TableHead className="text-right text-black">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {order.orderItems.map(item => (
                                    <TableRow key={item.name}>
                                        <TableCell className="font-medium">{item.name}</TableCell>
                                        <TableCell className="text-center">{item.qty}</TableCell>
                                        <TableCell className="text-right font-mono">₹{item.price.toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-mono">₹{(item.price * item.qty).toFixed(2)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <Separator className="my-2 bg-gray-300"/>
                    <div className="space-y-2 mt-4 text-sm">
                        <div className="flex justify-between font-medium">
                            <p>Subtotal</p>
                            <p className="font-mono">₹{order.totalAmount.toFixed(2)}</p>
                        </div>
                        <div className="flex justify-between text-gray-500">
                            <p>Taxes (incl.)</p>
                            <p className="font-mono">₹0.00</p>
                        </div>
                         <div className="flex justify-between font-bold text-lg pt-2 border-t mt-2 border-gray-300">
                            <p>Total</p>
                            <p className="font-mono">₹{order.totalAmount.toFixed(2)}</p>
                        </div>
                    </div>
                     <p className="text-center text-xs text-gray-500 mt-8">
                        Thank you for dining with us!
                    </p>
                </div>
                <DialogFooter className="p-6 bg-secondary/30 border-t">
                    <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isGenerating}>Close</Button>
                    <Button type="button" onClick={generatePdf} disabled={isGenerating}>
                        {isGenerating ? 'Generating...' : 'Download PDF'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
