'use client';
import { useFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';

export default function Home() {
  const { user, isUserLoading, firestore } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (isUserLoading) {
      // Still loading, do nothing yet.
      return;
    }

    if (user && firestore) {
      // User is logged in, check role and redirect.
      const userDocRef = doc(firestore, 'users', user.uid);
      getDoc(userDocRef).then(userDoc => {
        if (userDoc.exists()) {
          const role = userDoc.data().role;
          switch (role) {
            case 'admin':
              router.push('/dashboard');
              break;
            case 'chef':
              router.push('/chef/orders');
              break;
            case 'waiter':
              router.push('/waiter/dashboard');
              break;
            case 'billing':
              router.push('/billing');
              break;
            default:
              router.push('/login'); // Fallback to login
              break;
          }
        } else {
          // User doc might not be created yet, or they are not a valid user.
          // This can happen on first sign-up. The login page logic will handle creating the doc.
          console.log('User document does not exist. Redirecting to login.');
          router.push('/login');
        }
      }).catch(error => {
        console.error("Error fetching user document:", error);
        router.push('/login');
      });
    } else {
      // No user, go to login
      router.push('/login');
    }
  }, [user, isUserLoading, firestore, router]);

  return <div>Loading...</div>;
}
