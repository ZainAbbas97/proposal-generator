'use client';

import { FileText, UploadCloud, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

export type AttachmentStatus = 'queued' | 'uploading' | 'uploaded' | 'error';

export type AttachmentItem = {
  id: string;
  file: File;
  progress: number;
  status: AttachmentStatus;
  error?: string;
};

type FileDropzoneProps = {
  items: AttachmentItem[];
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  disabled?: boolean;
};

const ALLOWED_TYPES = [
  'image/png',
  'text/plain',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDropzone({ items, onAddFiles, onRemoveFile, disabled = false }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hint = useMemo(
    () => 'Accepted: PNG, TXT, DOCX, XLSX, PDF • Max 5 files • 10MB each • 30MB total',
    []
  );

  const handlePick = (list: FileList | null): void => {
    if (!list) return;
    const files = Array.from(list).filter((file) => ALLOWED_TYPES.includes(file.type));
    if (files.length > 0) {
      onAddFiles(files);
    }
  };

  const onDrop = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    handlePick(event.dataTransfer.files);
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          'group flex min-h-36 cursor-pointer items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0A0A0A] px-4 text-center transition-colors',
          isDragging && 'border-violet-400/60 bg-violet-500/5',
          disabled && 'cursor-not-allowed opacity-60'
        )}
      >
        <div className="space-y-2">
          <UploadCloud className="mx-auto h-6 w-6 text-zinc-500 group-hover:text-violet-300" />
          <p className="text-sm text-zinc-200">Drop files here or <span className="text-violet-300">Browse</span></p>
          <p className="text-xs text-zinc-500">{hint}</p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        disabled={disabled}
        multiple
        accept=".png,.txt,.pdf,.docx,.xlsx,image/png,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(event) => handlePick(event.target.files)}
      />

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="rounded-md border border-white/10 bg-zinc-950/70 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-zinc-500" />
                    <p className="truncate text-sm text-zinc-200">{item.file.name}</p>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {formatSize(item.file.size)} • {item.status}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-zinc-500 hover:text-zinc-100"
                  onClick={() => onRemoveFile(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {(item.status === 'uploading' || item.status === 'uploaded') && (
                <Progress value={item.progress} className="mt-2" />
              )}

              {item.status === 'error' && item.error && (
                <p className="mt-2 text-xs text-red-300">{item.error}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
