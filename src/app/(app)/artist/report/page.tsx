import { redirect } from 'next/navigation';

/** Old link: this page is now part of the artist dashboard. */
export default function Page() {
  redirect('/artist');
}
