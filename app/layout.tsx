import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';

import { AppFrame } from '@/components/app-frame';

import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body'
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display'
});

export const metadata: Metadata = {
  title: 'Avian Internal Proposal Generator',
  description: 'Internal frontend for generating, versioning, and viewing proposals via n8n + Notion.'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>): JSX.Element {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${spaceGrotesk.variable}`}>
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
