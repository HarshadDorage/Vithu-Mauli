import type {Metadata} from 'next';
import './globals.css';
import { cn } from '@/lib/utils';
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from '@/components/theme-provider';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Anek_Devanagari, Poppins } from 'next/font/google';

export const metadata: Metadata = {
  title: 'Vithu Mauli Veg',
  description: 'Restaurant Billing & Management',
};

const anekDevanagari = Anek_Devanagari({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-anek-devanagari',
  weight: ['400', '700'],
});

const poppins = Poppins({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
  weight: ['400', '700'],
});


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning={true}
        className={cn(
          "font-body antialiased",
          poppins.variable,
          anekDevanagari.variable
      )}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <FirebaseClientProvider>
            {children}
            <Toaster />
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
