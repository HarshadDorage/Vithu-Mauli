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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { useToast } from "@/hooks/use-toast";
import { StaffDialog } from "@/components/staff-dialog";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'chef' | 'waiter' | 'billing';
  createdAt: { seconds: number };
};

export default function StaffPage() {
    const { firestore, user, isUserLoading } = useFirebase();
    const router = useRouter();
    const { toast } = useToast();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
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
          router.push('/login'); // Or a generic unauthorized page
        }
      };
      
      checkAdmin();
    }, [isUserLoading, user, firestore, router]);

    const usersCollection = useMemoFirebase(() => {
        // Only create the collection reference if the user is an authorized admin
        if (!firestore || !isAuthorized) return null;
        return collection(firestore, 'users');
    }, [firestore, isAuthorized]);

    const { data: users, isLoading } = useCollection<User>(usersCollection);

    const handleAddNew = () => {
      setSelectedUser(null);
      setDialogOpen(true);
    };

    const handleEdit = (user: User) => {
      setSelectedUser(user);
      setDialogOpen(true);
    };

    const handleDelete = (userId: string) => {
      if (!firestore) return;
      if (!confirm('Are you sure you want to deactivate this staff member? This will delete their user record.')) return;

      const docRef = doc(firestore, 'users', userId);
      deleteDoc(docRef)
        .then(() => {
            toast({
              title: "Staff Deactivated",
              description: "The user record has been successfully deleted.",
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
    
  if (!isAuthorized) {
    return <div>Loading...</div>; // Show a loading state while checking authorization
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Staff Management">
        <Button onClick={handleAddNew}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Staff Member
        </Button>
      </PageHeader>
      
      <StaffDialog
        isOpen={dialogOpen}
        setIsOpen={setDialogOpen}
        staffMember={selectedUser}
      />

      <Card>
        <CardHeader>
            <CardTitle>Team Members</CardTitle>
            <CardDescription>Manage your restaurant's staff and their roles.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Join Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={5} className="text-center">Loading staff...</TableCell></TableRow>}
               {!isLoading && (!users || users.length === 0) && <TableRow><TableCell colSpan={5} className="text-center">No staff members found.</TableCell></TableRow>}
              {users?.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{(member.name || member.email).charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      {member.name || member.email.split('@')[0]}
                    </div>
                  </TableCell>
                  <TableCell>{member.role}</TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell>{member.createdAt ? new Date(member.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(member)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(member.id)} className="text-destructive">
                          Deactivate
                        </DropdownMenuItem>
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

    