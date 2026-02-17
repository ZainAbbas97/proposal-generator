import { FILE_LIMITS } from '@/lib/constants';

export function validateFiles(files: File[]): string[] {
  const errors: string[] = [];

  if (files.length > FILE_LIMITS.maxFiles) {
    errors.push(`Maximum ${FILE_LIMITS.maxFiles} files allowed.`);
  }

  let totalBytes = 0;
  for (const file of files) {
    totalBytes += file.size;

    if (!FILE_LIMITS.allowedMimeTypes.includes(file.type)) {
      errors.push(`Unsupported file type: ${file.name}`);
    }

    if (file.size > FILE_LIMITS.maxEachBytes) {
      errors.push(`${file.name} exceeds 10 MB limit.`);
    }
  }

  if (totalBytes > FILE_LIMITS.maxTotalBytes) {
    errors.push('Total file upload exceeds 30 MB limit.');
  }

  return errors;
}

export function validateFilesFromFormData(formData: FormData): string[] {
  const files = formData
    .getAll('files')
    .filter((entry): entry is File => typeof entry !== 'string');

  const errors: string[] = [];

  if (files.length > FILE_LIMITS.maxFiles) {
    errors.push(`Maximum ${FILE_LIMITS.maxFiles} files allowed.`);
  }

  let total = 0;
  for (const file of files) {
    total += file.size;

    if (!FILE_LIMITS.allowedMimeTypes.includes(file.type)) {
      errors.push(`Unsupported file type: ${file.name}`);
    }

    if (file.size > FILE_LIMITS.maxEachBytes) {
      errors.push(`${file.name} exceeds 10 MB limit.`);
    }
  }

  if (total > FILE_LIMITS.maxTotalBytes) {
    errors.push('Total file upload exceeds 30 MB limit.');
  }

  return errors;
}
