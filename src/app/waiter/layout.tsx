'use client';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ThemeToggle } from '@/components/theme-toggle';

export default function WaiterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, auth, firestore, isUserLoading } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (isUserLoading) {
      return; // Wait for auth check
    }
    if (!user) {
      router.push('/login'); // Redirect if not logged in
      return;
    }
    // Verify the user's role
    if (firestore && user) {
        const userDocRef = doc(firestore, 'users', user.uid);
        getDoc(userDocRef).then(userDoc => {
            if (!userDoc.exists() || userDoc.data().role !== 'waiter') {
                // If not a waiter, boot them out
                router.push('/login');
            }
        });
    }

  }, [isUserLoading, user, firestore, router]);


  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      router.push('/login');
    }
  };

  // Show loading until the auth and role check is complete.
  if (isUserLoading || !user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
        <PageHeader title="Waiter's Dashboard" />
         <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
         </div>
      </header>
      <main className="flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}
