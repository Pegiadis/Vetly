import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import ClinicTour from './ClinicTour';

export const metadata: Metadata = {
  title: 'Διαδραστική παρουσίαση για κτηνιατρεία',
  description: 'Δοκιμάστε μια επίσκεψη από την κράτηση έως τον επανέλεγχο με δοκιμαστικά δεδομένα, χωρίς εγγραφή.',
  alternates: { canonical: '/demo' },
};

export default function DemoPage() {
  return <>
    <Navbar clinic />
    <main className="min-h-dvh bg-ink-50 pt-16 text-ink-900">
      <ClinicTour />
    </main>
  </>;
}
