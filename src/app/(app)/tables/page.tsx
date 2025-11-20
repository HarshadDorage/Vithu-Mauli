
'use client';
import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, PlusCircle, MoreHorizontal } from "lucide-react";
import { useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter } from "@/firebase";
import { collection, deleteDoc, doc } from "firebase/firestore";
import { useState } from "react";
import { TableDialog } from "@/components/table-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Table = {
  id: string;
  tableNumber: string;
  capacity: number;
  status: 'Available' | 'Occupied' | 'Reserved';
};

export default function TablesPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);

  const tablesCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'tables');
  }, [firestore]);

  const { data: tables, isLoading } = useCollection<Table>(tablesCollection);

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
    if (status === 'Reserved') return 'bg-accent text-accent-foreground border-accent';
    return '';
  }

  const handleAddNew = () => {
    setSelectedTable(null);
    setDialogOpen(true);
  };
  
  const handleEdit = (table: Table) => {
    setSelectedTable(table);
    setDialogOpen(true);
  };
  
  const handleDelete = (tableId: string) => {
    if (!firestore) return;
    if (!confirm('Are you sure you want to delete this table?')) return;
    
    const docRef = doc(firestore, 'tables', tableId);
    
    deleteDoc(docRef)
      .then(() => {
        toast({
            title: "Table Deleted",
            description: "The table has been successfully deleted.",
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };


  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader title="Table Management" />
        <div className="text-center">Loading tables...</div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Table Management">
        <Button onClick={handleAddNew}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add New Table
        </Button>
      </PageHeader>
      
      <TableDialog 
        isOpen={dialogOpen}
        setIsOpen={setDialogOpen}
        table={selectedTable}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {tables?.sort((a, b) => parseInt(a.tableNumber) - parseInt(b.tableNumber)).map((table) => (
          <Card key={table.id} className="flex flex-col">
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-headline">Table {table.tableNumber}</CardTitle>
              <Badge variant={getStatusVariant(table.status)} className={getStatusClass(table.status)}>
                {table.status}
              </Badge>
            </CardHeader>
            <CardContent className="flex-grow flex items-center justify-center">
              <div className="flex items-center text-muted-foreground">
                <Users className="w-5 h-5 mr-2" />
                <span className="text-lg font-medium">{table.capacity} Seats</span>
              </div>
            </CardContent>
            <CardFooter>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button className="w-full" variant="outline">
                            Manage
                            <MoreHorizontal className="ml-auto h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => handleEdit(table)}>
                            Edit Details
                        </DropdownMenuItem>
                         <DropdownMenuItem disabled>
                            Change Status
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(table.id)} className="text-destructive">
                            Delete Table
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
