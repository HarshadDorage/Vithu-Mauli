

'use client';

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFirebase } from "@/firebase";
import { writeBatch, collection, doc, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { menuItems as mockMenuItems } from "@/app/lib/data";


export default function SettingsPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSeedingMenu, setIsSeedingMenu] = useState(false);

  const seedDatabase = async () => {
    if (!firestore) return;
    setIsSeeding(true);
    try {
      const batch = writeBatch(firestore);
      const tablesCollectionRef = collection(firestore, "tables");

      // Create 10 tables
      for (let i = 1; i <= 10; i++) {
        const tableRef = doc(tablesCollectionRef, `table-${i}`);
        batch.set(tableRef, {
          tableNumber: i.toString(),
          capacity: 4, 
          status: "Available",
        });
      }
      
      await batch.commit();

      toast({
        title: "Database Seeded!",
        description: "10 tables have been created successfully.",
      });
    } catch (error: any) {
      console.error("Error seeding database: ", error);
      toast({
        variant: "destructive",
        title: "Seeding Failed",
        description: error.message || "There was a problem seeding the database.",
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const seedMenu = async () => {
    if (!firestore) return;
    setIsSeedingMenu(true);
    try {
      const batch = writeBatch(firestore);
      const menuItemsCollectionRef = collection(firestore, 'menuItems');

      mockMenuItems.forEach(item => {
        const itemRef = doc(menuItemsCollectionRef, item.id);
        batch.set(itemRef, {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      toast({
        title: "Menu Seeded!",
        description: `${mockMenuItems.length} menu items have been added to Firestore.`,
      });

    } catch (error: any) {
      console.error("Error seeding menu: ", error);
      toast({
        variant: "destructive",
        title: "Menu Seeding Failed",
        description: error.message || "There was a problem seeding the menu.",
      });
    } finally {
      setIsSeedingMenu(false);
    }
  };


  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader title="Settings" />
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Database Seeding</CardTitle>
            <CardDescription>
              Use these actions to populate your Firestore database with initial data.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Button onClick={seedDatabase} disabled={isSeeding}>
              {isSeeding ? 'Seeding Tables...' : 'Seed 10 Tables'}
            </Button>
            <Button onClick={seedMenu} disabled={isSeedingMenu} variant="secondary">
              {isSeedingMenu ? 'Seeding Menu...' : 'Seed Menu Items'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Coming Soon</CardTitle>
            <CardDescription>
              More settings will be available here soon.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>
              You will be able to manage your account, restaurant details, and other application settings from this page.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
