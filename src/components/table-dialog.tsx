
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useFirebase } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';

const FormSchema = z.object({
  tableNumber: z.string().min(1, 'Table number is required'),
  capacity: z.preprocess(
    (a) => parseInt(z.string().parse(a)),
    z.number().positive('Capacity must be a positive number')
  ),
  status: z.enum(['Available', 'Occupied', 'Reserved']),
});

type Table = {
  id: string;
  tableNumber: string;
  capacity: number;
  status: 'Available' | 'Occupied' | 'Reserved';
};

interface TableDialogProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  table: Table | null;
}

export function TableDialog({ isOpen, setIsOpen, table }: TableDialogProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      tableNumber: '',
      capacity: 2,
      status: 'Available',
    },
  });

  useEffect(() => {
    if (table) {
      form.reset({
        tableNumber: table.tableNumber,
        capacity: table.capacity,
        status: table.status,
      });
    } else {
      form.reset({
        tableNumber: '',
        capacity: 2,
        status: 'Available',
      });
    }
  }, [table, form, isOpen]);

  const onSubmit = async (data: z.infer<typeof FormSchema>) => {
    if (!firestore) return;

    const tablesCollection = collection(firestore, 'tables');
    const tableRef = table
      ? doc(tablesCollection, table.id)
      : doc(tablesCollection);

    const dataToSave = {
      ...data,
      capacity: Number(data.capacity), // Ensure capacity is a number
    };

    try {
      await setDoc(tableRef, dataToSave, { merge: true });
      toast({
        title: table ? 'Table Updated' : 'Table Added',
        description: `Table ${data.tableNumber} has been saved successfully.`,
      });
      setIsOpen(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: error.message || 'There was a problem saving the table.',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{table ? 'Edit Table' : 'Add New Table'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="tableNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Table Number</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., 5" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="capacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Capacity</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 4"
                      {...field}
                      onChange={(e) =>
                        field.onChange(parseInt(e.target.value, 10) || '')
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={!!table}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Available">Available</SelectItem>
                      <SelectItem value="Occupied">Occupied</SelectItem>
                      <SelectItem value="Reserved">Reserved</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Table</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
