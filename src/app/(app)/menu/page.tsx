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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter } from "@/firebase";
import { collection, deleteDoc, doc } from "firebase/firestore";
import { useState } from "react";
import { MenuItemDialog } from "@/components/menu-item-dialog";

type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
};

export default function MenuPage() {
    const { firestore } = useFirebase();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

    const menuItemsCollection = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'menuItems');
    }, [firestore]);

    const { data: menuItems, isLoading } = useCollection<MenuItem>(menuItemsCollection);

    const handleEdit = (item: MenuItem) => {
        setSelectedItem(item);
        setDialogOpen(true);
    };

    const handleAddNew = () => {
        setSelectedItem(null);
        setDialogOpen(true);
    };

    const handleDelete = (itemId: string) => {
        if (!firestore) return;
        if (!confirm('Are you sure you want to delete this item?')) return;

        const docRef = doc(firestore, 'menuItems', itemId);
        deleteDoc(docRef)
            .catch((serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'delete',
                });
                errorEmitter.emit('permission-error', permissionError);
            });
    };
    

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Menu Management">
        <Button onClick={handleAddNew}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Item
        </Button>
      </PageHeader>

      <MenuItemDialog 
        isOpen={dialogOpen} 
        setIsOpen={setDialogOpen} 
        menuItem={selectedItem}
      />

      <Card>
        <CardHeader>
            <CardTitle>Menu Items</CardTitle>
            <CardDescription>A list of all items on your menu.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={4} className="text-center">Loading menu...</TableCell></TableRow>}
              {menuItems?.sort((a, b) => a.name.localeCompare(b.name)).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.category}</TableCell>
                  <TableCell>₹{item.price.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(item)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(item.id)} className="text-destructive">Delete</DropdownMenuItem>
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
