'use client';

import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      richColors
      closeButton
      toastOptions={{
        style: {
          background: '#0A0A0A',
          color: '#EDEDED',
          border: '1px solid rgba(255,255,255,0.12)'
        }
      }}
      {...props}
    />
  );
};

export { Toaster };
