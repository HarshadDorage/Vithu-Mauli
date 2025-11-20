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
  DialogDescription,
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
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';

const FormSchema = z.object({
  name: z.string().min(1, 'Display name is required.'),
  email: z.string().email('Invalid email address.'),
  password: z.string().optional(),
  role: z.enum(['admin', 'chef', 'waiter', 'billing']),
}).refine(data => {
    // Password is required only when creating a new user (staffMember is null)
    if (!data.password && !data.email.startsWith('temp_')) {
        return !!data.password;
    }
    return true;
}, {
    message: "Password is required.",
    path: ["password"],
});


type User = {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'chef' | 'waiter' | 'billing';
};

interface StaffDialogProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  staffMember: User | null;
}

export function StaffDialog({ isOpen, setIsOpen, staffMember }: StaffDialogProps) {
  const { toast } = useToast();
  const { firestore, auth, user } = useFirebase();
  const [isPasswordResetting, setIsPasswordResetting] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'waiter',
    },
  });

  useEffect(() => {
    if (isOpen) {
        if (staffMember) {
            form.reset({
                name: staffMember.name || '',
                email: staffMember.email,
                role: staffMember.role,
                password: '',
            });
        } else {
            form.reset({
                name: '',
                email: '',
                password: '',
                role: 'waiter',
            });
        }
    }
  }, [staffMember, form, isOpen]);

  const handlePasswordReset = async () => {
    if (!auth || !staffMember) return;
    setIsPasswordResetting(true);
    const passwordResetEmail = "hdpatil1000@gmail.com";
    try {
      await sendPasswordResetEmail(auth, staffMember.email);
      toast({
        title: 'Password Reset Email Sent',
        description: `An email has been sent to ${passwordResetEmail} with instructions to reset the password for ${staffMember.email}.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Failed to Send Email',
        description: error.message || 'There was a problem sending the password reset email.',
      });
    } finally {
      setIsPasswordResetting(false);
    }
  };


  const onSubmit = async (data: z.infer<typeof FormSchema>) => {
    if (!firestore || !user) return;
    
    const isEditing = !!staffMember;
    
    try {
      if (isEditing) {
        // Editing existing user
        const userRef = doc(firestore, 'users', staffMember.id);
        await setDoc(userRef, {
          name: data.name,
          role: data.role,
          updatedAt: serverTimestamp(),
        }, { merge: true });

        toast({
          title: 'Staff Updated',
          description: `${data.name} has been saved successfully.`,
        });

      } else {
        // Creating new user
        if (!auth) throw new Error("Auth service is not available.");
        if (!data.password) throw new Error("Password is required for new users.");

        // Step 1: Create user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const newUser = userCredential.user;

        // Step 2: Create user document in Firestore
        const userRef = doc(firestore, 'users', newUser.uid);
        await setDoc(userRef, {
          uid: newUser.uid,
          name: data.name,
          email: data.email,
          role: data.role,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        
        toast({
          title: 'Staff Added',
          description: `${data.name} has been created and saved successfully.`,
        });
      }
      setIsOpen(false);
    } catch (error: any) {
        let description = 'There was a problem saving the staff member.';
        if (error.code === 'auth/email-already-in-use') {
            description = 'This email address is already in use by another account.';
        } else if (error.code === 'auth/weak-password') {
            description = 'The password is too weak. It must be at least 6 characters long.';
        } else {
            description = error.message;
        }
        toast({
            variant: 'destructive',
            title: 'Save Failed',
            description: description,
        });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{staffMember ? 'Edit Staff Member' : 'Add New Staff Member'}</DialogTitle>
          {!staffMember && <DialogDescription>Create a new user account with an initial password.</DialogDescription>}
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="new.waiter@example.com" {...field} disabled={!!staffMember} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!staffMember && (
               <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Set Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
             <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                         <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="waiter">Waiter</SelectItem>
                            <SelectItem value="chef">Chef</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="billing">Billing</SelectItem>
                        </SelectContent>
                    </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
        {staffMember && (
          <>
            <Separator className="my-4" />
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium">Manage Password</h3>
                <p className="text-sm text-muted-foreground">
                  Send the user an email to reset their password.
                </p>
              </div>
               <Button
                variant="outline"
                className="w-full"
                onClick={handlePasswordReset}
                disabled={isPasswordResetting}
                >
                {isPasswordResetting ? 'Sending Email...' : 'Send Password Reset Email'}
                </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
