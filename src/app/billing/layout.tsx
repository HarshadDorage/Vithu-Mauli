'use client';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { LogOut, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';

export default function BillingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, auth, firestore, isUserLoading } = useFirebase();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isUserLoading) {
      return;
    }
    if (!user) {
      router.push('/login');
      return;
    }
    // Verify the user's role
    if (firestore && user) {
        const userDocRef = doc(firestore, 'users', user.uid);
        getDoc(userDocRef).then(userDoc => {
            const role = userDoc.exists() ? userDoc.data().role : null;
            if (role !== 'billing' && role !== 'admin') {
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

  if (isUserLoading || !user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
        <div className="flex items-center gap-6">
            <PageHeader title="Billing Dashboard" className="mb-0" />
            <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
                <Link href="/billing" className={cn("text-muted-foreground transition-colors hover:text-foreground", pathname === '/billing' && 'text-foreground')}>
                    <ShoppingBag className="h-5 w-5 inline-block mr-1" />
                    Orders
                </Link>
            </nav>
        </div>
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
