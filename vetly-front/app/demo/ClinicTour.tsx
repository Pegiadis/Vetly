'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const labels = ['Κράτηση', 'Έγκριση', 'Ημερολόγιο', 'Εξέταση', 'Υπενθύμιση'];
const times = ['10:00', '11:00', '12:00', '13:00'];
const services = ['Προληπτικός έλεγχος', 'Επανέλεγχος'];
const days = ['Δευτέρα 18', 'Τρίτη 19', 'Τετάρτη 20'];
const durations = [0, 12, 10, 9, 13, 16];
const titles = [
  '', 'Κράτηση ραντεβού', 'Ένα αίτημα προς έγκριση', 'Η ημέρα του ιατρείου',
  'Ο φάκελος της Λούνα', 'Πότε θα ξαναδείτε τη Λούνα;', 'Η επόμενη επίσκεψη',
];
const actions = ['Έναρξη παρουσίασης', 'Αίτημα ραντεβού', 'Έγκριση αιτήματος', 'Καταχώριση εξέτασης', 'Ολοκλήρωση εξέτασης', 'Αποθήκευση υπενθύμισης'];
const primary = 'inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-clinic-600 px-5 py-3 text-center text-sm font-semibold text-white hover:bg-clinic-700';
const secondary = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-clinic-700 hover:bg-clinic-50';
const muted = 'text-sm leading-6 text-ink-600';
const card = 'min-w-0 rounded-3xl border border-ink-200 bg-white p-5 shadow-sm sm:p-7';
const demoNote = 'Καταγράφηκε το βάρος της Λούνα. Συζητήθηκε με την κηδεμόνα η επόμενη επίσκεψη.';

function Choice({ title, options, value, select }: {
  title: string; options: string[]; value: number; select: (v: number) => void;
}) {
  return <fieldset className="mt-5 min-w-0">
    <legend className="mb-2 text-sm font-medium">{title}</legend>
    <div className="flex flex-wrap gap-2">{options.map((option, i) =>
      <button key={option} type="button" aria-pressed={i === value} onClick={() => select(i)}
        className="min-h-11 flex-1 rounded-xl border border-ink-200 px-2 py-2 text-sm hover:border-clinic-500 aria-pressed:border-clinic-500 aria-pressed:bg-clinic-100 aria-pressed:font-semibold aria-pressed:text-clinic-800">{option}</button>)}</div>
  </fieldset>;
}

function Summary({ rows }: { rows: string[][] }) {
  return <dl className="my-4 divide-y divide-ink-200 text-sm">
    {rows.map(([key, value]) => <div key={key} className="flex flex-wrap justify-between gap-2 py-3">
      <dt className="text-ink-600">{key}</dt><dd className="ml-auto text-right font-semibold">{value}</dd>
    </div>)}
  </dl>;
}

export default function ClinicTour() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);
  const [service, setService] = useState(0);
  const [day, setDay] = useState(1);
  const [time, setTime] = useState(1);
  const [due, setDue] = useState(0);
  const [lead, setLead] = useState(1);
  const [note, setNote] = useState(demoNote);
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(0);
  const summary = useRef<HTMLElement>(null);
  const date = days[day] + ' Ιανουαρίου';
  const month = due ? 'Ιουλ' : 'Φεβ';
  const reminder = [['Ειδοποίηση', `${18 - [1, 7, 14][lead]} ${month} 2027`], ['Επανέλεγχος', `18 ${month} 2027`]];
  const visit = [['Υπηρεσία', services[service]], ['Ημέρα', date], ['Ώρα', times[time] + ' · 30 λεπτά']];
  const jump = (n: number) => { setAuto(false); setStep(n); };
  const reset = () => {
    jump(0); setService(0); setDay(1); setTime(1); setDue(0); setLead(1); setNote(demoNote);
  };

  useEffect(() => {
    if (previous.current !== step) {
      previous.current = step;
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (!auto || step < 1 || step > 5) return;
    const timer = window.setTimeout(() => {
      if (step === 5) setAuto(false);
      setStep(step + 1);
    }, durations[step] * 1000);
    const scroll = window.setTimeout(() => {
      const panel = summary.current;
      if (panel && panel.getBoundingClientRect().bottom > window.innerHeight) {
        panel.scrollIntoView({ block: 'end', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }
    }, durations[step] * 550);
    return () => { window.clearTimeout(timer); window.clearTimeout(scroll); };
  }, [auto, step]);

  const contact = <Link href="/for-vets#demo" className={primary}>Ζητήστε παρουσίαση <span aria-hidden>→</span></Link>;
  const forward = <button className={primary} onClick={() => jump(step + 1)}>{actions[step]} <span aria-hidden>→</span></button>;

  return <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-12">
    {step === 0 ? <div className="grid items-center gap-10 py-3 md:grid-cols-2 lg:gap-16 lg:py-10">
      <div>
        <p className="text-sm font-semibold text-clinic-600">Διαδραστική παρουσίαση · Χωρίς εγγραφή</p>
        <h1 ref={heading} tabIndex={-1} className="mt-5 text-4xl font-semibold leading-[1.12] tracking-tight outline-none lg:text-5xl xl:text-[3.55rem]">
          Από το ραντεβού<br /><span className="text-clinic-500">στον επανέλεγχο.</span>
        </h1>
        <p className="mt-5 max-w-md text-lg leading-8 text-ink-600">Η Λούνα έρχεται για εξέταση. Δείτε πώς η κηδεμόνας της ζητά ραντεβού και πώς οργανώνετε την επίσκεψη στο Vetly.</p>
        <div className="mt-7 flex flex-wrap gap-3">{forward}
          <button className={secondary} onClick={() => { setAuto(true); setStep(1); }}>Αυτόματη ροή · 1 λεπτό</button>
        </div>
      </div>
      <div className="relative mx-auto mb-4 w-[94%] md:mb-0">
        <div className="absolute inset-0 translate-x-1 translate-y-2 rotate-3 rounded-t-full rounded-b-3xl bg-clinic-200" />
        <Image src="/images/home/dog.jpg" width={1000} height={667} preload sizes="(max-width: 768px) 90vw, 500px" alt="Η Λούνα στην παραλία" className="relative aspect-[1.25] w-full rounded-t-full rounded-b-3xl object-cover object-[68%_center]" />
        <div className="absolute -left-3 -bottom-5 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-lg md:bottom-3 md:p-4 lg:-left-7">
          <div className="rounded-xl bg-clinic-100 px-3 py-2 text-center text-xs font-medium text-clinic-700">ΙΑΝ<strong className="block text-lg">{18 + day}</strong></div>
          <div><strong>Λούνα · {times[time]}</strong><p className={muted}>{services[service]}</p></div>
        </div>
      </div>
    </div> : <>
      <div className="sticky top-16 z-10 mb-4 flex flex-wrap items-center justify-between gap-2 bg-ink-50 py-1">
        <p className="text-sm font-medium text-clinic-700">{step > 5 ? 'Ολοκλήρωση' : `Βήμα ${step} / 5`} · {step === 1 || step === 6 ? 'Κηδεμόνας' : 'Κτηνιατρείο'}</p>
        {step < 6 && <button className={secondary} onClick={() => setAuto(!auto)}>{auto ? 'Παύση' : 'Αυτόματη ροή'}</button>}
      </div>
      <h1 ref={heading} tabIndex={-1} className="mb-6 text-3xl font-semibold tracking-tight outline-none md:text-4xl">{titles[step]}</h1>
      <div className="grid gap-5 md:grid-cols-[1.55fr_1fr]">
        <section className={card} onClick={() => setAuto(false)}>
          {step === 1 && <>
            <h2 className="text-lg font-semibold">Κτηνιατρείο Ακτή · Καλαμαριά</h2>
            <p className={muted}>Η Μαρία ανοίγει τον σύνδεσμο του ιατρείου. Επιλέξτε υπηρεσία και ώρα.</p>
            <Choice title="Υπηρεσία" options={services} value={service} select={setService} />
            <Choice title="Ιανουάριος 2027" options={days} value={day} select={setDay} />
            <Choice title="Διαθέσιμες ώρες" options={times} value={time} select={setTime} />
          </>}
          {step === 2 && <>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-sm text-amber-900">Σε αναμονή</span>
            <Summary rows={[['Κηδεμόνας', 'Μαρία Π.'], ...visit]} />
            <blockquote className="rounded-xl bg-ink-50 p-4">«Θα φέρω μαζί μου και το βιβλιάριο της Λούνα.»</blockquote>
            <details className="mt-4"><summary className="cursor-pointer font-medium text-clinic-700">Ιστορικό επισκέψεων</summary><p className={muted}>12 Οκτ 2026 · Τακτικός έλεγχος</p></details>
          </>}
          {step === 3 && <>
            <h2 className="mb-3 text-lg font-semibold">{date} · 5 ραντεβού</h2>
            {[['09:00','Όσκαρ','Εμβολιασμός'], ['09:30','Μπέλα','Επανέλεγχος'], [times[time],'Λούνα',services[service]], ['14:00','Άρης','Εξέταση'], ['17:30','Νάλα','Προληπτικός έλεγχος']].map(([hour, name, reason], i) =>
              <div key={name} className={`flex items-center gap-5 rounded-xl px-3 py-2.5 ${i === 2 ? 'bg-clinic-100 text-clinic-800' : ''}`}>
                <span className="tabular-nums">{hour}</span><div><strong>{name}</strong><p className={muted}>{reason} · 30′</p></div>
              </div>)}
          </>}
          {step === 4 && <>
            <h2 className="text-lg font-semibold">{services[service]} · {times[time]}</h2>
            <p className={muted}>Προηγούμενη επίσκεψη · 12 Οκτ 2026 · 16,4 kg</p>
            <label className="mt-5 block text-sm font-semibold" htmlFor="sample-note">Σημειώσεις εξέτασης</label>
            <p className={muted}>Γράψτε μόνο φανταστικά στοιχεία. Οι αλλαγές μένουν σε αυτή τη σελίδα.</p>
            <textarea id="sample-note" className="mt-2 w-full rounded-xl border border-ink-300 p-3" autoComplete="off" maxLength={400} rows={4} value={note} onFocus={() => setAuto(false)} onChange={e => setNote(e.target.value)} />
          </>}
          {step === 5 && <>
            <h2 className="font-semibold">Η εξέταση ολοκληρώθηκε</h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink-600">{note}</p>
            <Choice title="Ημερομηνία επανελέγχου" options={['18 Φεβ 2027', '18 Ιουλ 2027']} value={due} select={setDue} />
            <Choice title="Ειδοποίηση πριν από τον επανέλεγχο" options={['1 ημέρα', '7 ημέρες', '14 ημέρες']} value={lead} select={setLead} />
          </>}
          {step === 6 && <>
            <h2 className="text-xl font-semibold">Πλάνο φροντίδας · Λούνα</h2>
            <Summary rows={reminder} />
            <p className="rounded-xl bg-ink-50 p-4">Η Μαρία βλέπει την υπενθύμιση και μπορεί να ζητήσει νέο ραντεβού από το ιατρείο.</p>
            <p className="mt-4 text-sm text-ink-600">Η προσομοίωση ολοκληρώθηκε. Δεν στάλθηκε μήνυμα και δεν έγινε πραγματική κράτηση.</p>
          </>}
        </section>
        <aside ref={summary} className={`${card} flex flex-col justify-between gap-5 border-clinic-200 bg-clinic-50`}>
          <div className="flex items-center gap-4">
            <Image src="/images/home/dog.jpg" alt="" width={1000} height={667} sizes="64px" className="size-16 rounded-2xl object-cover object-[70%_center]" />
            <div><h2 className="text-xl font-semibold">Λούνα</h2><p className={muted}>Σκύλος · Θηλυκό · 4 ετών</p></div>
          </div>
          {step === 6 ? <>
            <h2 className="text-2xl font-semibold tracking-tight">Πώς θα λειτουργούσε στο δικό σας ιατρείο;</h2>
            <p className={muted}>Σε 15 λεπτά θα δούμε μαζί τις ανάγκες σας σε μια δωρεάν online παρουσίαση, χωρίς δέσμευση.</p>
            {contact}
          </> : <>
            <div>
              {step !== 2 && <Summary rows={step === 5 ? reminder : visit} />}
              <p className={muted}>{['','Το ιατρείο θα ελέγξει το αίτημα πριν επιβεβαιωθεί η κράτηση.', 'Ελέγξτε το ιστορικό και εγκρίνετε το αίτημα για να εμφανιστεί στο ημερολόγιο.', 'Το ραντεβού επιβεβαιώθηκε. Περνάμε στην ημέρα της επίσκεψης.', 'Μετά την ολοκλήρωση θα ορίσουμε μια υπενθύμιση για τη Μαρία.', 'Η υπενθύμιση δεν δεσμεύει ώρα στο ημερολόγιο.'][step]}</p>
            </div>
            {forward}
          </>}
        </aside>
      </div>
    </>}
    <nav aria-label="Βήματα παρουσίασης" className="mt-9 flex flex-wrap justify-between gap-2 border-t border-ink-200 pt-4">
      {labels.map((label, i) => <button key={label} onClick={() => jump(i+1)} aria-current={step === i+1 ? 'step' : undefined}
        className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-ink-600 hover:bg-clinic-100 aria-[current=step]:bg-clinic-100">
        <span className={`grid size-7 place-items-center rounded-full border border-ink-200 text-xs ${step > i ? 'bg-clinic-600 text-white' : 'bg-white'}`}>{i+1}</span>{label}
      </button>)}
    </nav>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm text-ink-600">
      <p>Προσομοίωση με δοκιμαστικά δεδομένα</p>
      {step > 0 && <div className="flex gap-4"><button onClick={() => jump(step-1)}>Πίσω</button><button onClick={reset}>Από την αρχή</button></div>}
    </div>
  </div>;
}
