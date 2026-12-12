import { redirect } from 'next/navigation';

/** My applications now live as a tab of Events. */
export default function MyApplicationsPage() {
  redirect('/artist/events?tab=applications');
}
