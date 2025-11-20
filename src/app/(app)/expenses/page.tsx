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
import { collection, deleteDoc, doc, getDoc } from "firebase/firestore";
import { useState, useEffect } from "react";
import { ExpenseDialog } from "@/components/expense-dialog";
import { useToast } from "@/hooks/use-toast";
import { format } from 'date-fns';
import { useRouter } from "next/navigation";

type Expense = {
  id: string;
  description: string;
  category: string;
  amount: number;
  date: { seconds: number; nanoseconds: number; };
};

export default function ExpensesPage() {
  const { firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);

    useEffect(() => {
        if (isUserLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }
        const checkAdmin = async () => {
            if(!firestore) return;
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists() && userDoc.data().role === 'admin') {
                setIsAuthorized(true);
            } else {
                router.push('/login'); // Redirect non-admins
            }
        };
        checkAdmin();
    }, [isUserLoading, user, firestore, router]);

  const expensesCollection = useMemoFirebase(() => {
    if (!firestore || !isAuthorized) return null;
    return collection(firestore, 'expenses');
  }, [firestore, isAuthorized]);

  const { data: expenses, isLoading } = useCollection<Expense>(expensesCollection);

  const handleAddNew = () => {
    setSelectedExpense(null);
    setDialogOpen(true);
  };

  const handleEdit = (expense: Expense) => {
    setSelectedExpense(expense);
    setDialogOpen(true);
  };

  const handleDelete = (expenseId: string) => {
    if (!firestore) return;
    if (!confirm('Are you sure you want to delete this expense?')) return;

    const docRef = doc(firestore, 'expenses', expenseId);
    
    deleteDoc(docRef)
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };
  
  if (!isAuthorized || isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Expense Tracking">
        <Button onClick={handleAddNew}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Expense
        </Button>
      </PageHeader>
      
      <ExpenseDialog 
        isOpen={dialogOpen}
        setIsOpen={setDialogOpen}
        expense={selectedExpense}
      />

      <Card>
        <CardHeader>
          <CardTitle>Expenses</CardTitle>
          <CardDescription>Track and manage your business expenses.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={5} className="text-center">Loading expenses...</TableCell></TableRow>}
              {!isLoading && (!expenses || expenses.length === 0) && <TableRow><TableCell colSpan={5} className="text-center">No expenses found.</TableCell></TableRow>}
              {expenses?.sort((a, b) => b.date.seconds - a.date.seconds).map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    {format(new Date(expense.date.seconds * 1000), 'PPP')}
                  </TableCell>
                  <TableCell className="font-medium">{expense.description}</TableCell>
                  <TableCell>{expense.category}</TableCell>
                  <TableCell>₹{expense.amount.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(expense)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(expense.id)} className="text-destructive">Delete</DropdownMenuItem>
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
