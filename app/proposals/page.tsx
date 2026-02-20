import { redirect } from 'next/navigation';

export default function ProposalsIndexPage(): never {
  redirect('/proposals/recent');
}
