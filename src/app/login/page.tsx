'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { UtensilsCrossed } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useFirebase } from '@/firebase';
import {
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';

const FormSchema = z.object({
  email: z.string().email({
    message: 'Please enter a valid email address.',
  }),
  password: z.string().min(6, {
    message: 'Password must be at least 6 characters.',
  }),
});


export default function LoginPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (!isUserLoading && user) {
        router.push('/'); 
    }
  }, [isUserLoading, user, router]);

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    if (!auth || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'Firebase is not configured correctly.',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );
      
      toast({
        title: 'Logged in successfully!',
        description: `Redirecting...`,
      });
      router.push('/');

    } catch (error: any) {
        let description = 'Invalid email or password.';
        if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
            description = 'Invalid credentials. Please check your email and password.';
        } else {
            description = error.message;
        }
        toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: description,
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  if (isUserLoading) {
    return <div>Loading...</div>;
  }
  
  if (user) {
    return <div>Loading...</div>;
  }


  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4 relative">
       <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="absolute top-8 flex items-center gap-3 text-foreground">
        <div className="p-2 bg-primary rounded-lg">
          <UtensilsCrossed className="w-6 h-6 text-primary-foreground" />
        </div>
        <h1 className="text-xl font-headline font-bold">Vithu Mauli Veg</h1>
      </div>
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Welcome</CardTitle>
          <CardDescription>Sign in to access your dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="admin@vithumauli.com"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full !mt-6" disabled={isSubmitting}>
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
