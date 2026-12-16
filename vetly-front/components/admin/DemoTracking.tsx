import { useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import type { DemoRequest } from '@/types/admin';
import { ClinicButton, ClinicInput, ClinicTextarea } from '@/components/vet/ClinicUI';

const fields = [
  ['next_contact', 'Επόμενη επικοινωνία', 'date'],
  ['meeting_at', 'Συνάντηση (ώρα Ελλάδας)', 'datetime-local'],
  ['pilot_start', 'Έναρξη πιλοτικής χρήσης', 'date'],
  ['current_software', 'Τρέχον λογισμικό', 'text'],
  ['internal_notes', 'Εσωτερικές σημειώσεις', 'textarea'],
  ['decline_reason', 'Λόγος μη συμμετοχής', 'textarea'],
  ['pilot_feedback', 'Σχόλια από την πιλοτική χρήση', 'textarea'],
] as const;

function feedbackDates(start: string) {
  const ms = Date.parse(start + 'T00:00:00Z');
  return [14, 28, 42, 56].map(days => new Date(ms + days * 86_400_000).toISOString().slice(0, 10));
}

const formatDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export default function DemoTracking({ request, saved }: { request: DemoRequest; saved: (item: DemoRequest) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const changes: Record<string, string | null> = {};
    for (const [key] of fields) {
      const current = form.get(key)?.toString().trim() || null;
      if (current !== request[key]) changes[key] = current;
    }
    if (!Object.keys(changes).length) { setEditing(false); return; }
    setBusy(true);
    setError('');
    try {
      const updated = await adminApi.patch<DemoRequest>(`/demo-requests/${request.id}`, changes);
      saved(updated);
      setEditing(false);
      setMessage('Αποθηκεύτηκε.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Η αποθήκευση απέτυχε.');
    } finally { setBusy(false); }
  };

  return <div className="mt-3 text-sm">
    <div className="flex flex-wrap gap-2 text-xs font-medium text-clinic-800">
      {request.next_contact && <span className="rounded-lg bg-clinic-50 p-2">Επικοινωνία · {formatDate(request.next_contact)}</span>}
      {request.meeting_at && <span className="rounded-lg bg-ink-100 p-2">Συνάντηση · {formatDate(request.meeting_at)} στις {request.meeting_at.slice(11,16)} (Ελλάδα)</span>}
      {request.pilot_start && <span className="rounded-lg bg-clinic-50 p-2">Πιλοτικά από {formatDate(request.pilot_start)}</span>}
    </div>
    {!editing ? <div className="mt-1 flex items-center gap-2">
      <button className="py-2 font-semibold text-clinic-700 hover:underline" onClick={() => { setEditing(true); setMessage(''); setError(''); }}>Σημειώσεις και υπενθυμίσεις</button>
      <span role="status">{message}</span>
    </div> : <form onSubmit={submit} className="mt-2 rounded-xl border border-ink-200 p-4">
      <p className="mb-3 text-xs leading-5 text-ink-600">Μόνο για διαχειριστές. Η επισκόπηση δείχνει τις σημερινές συναντήσεις και τις επικοινωνίες που εκκρεμούν. Αλλάξτε ή καθαρίστε την ημερομηνία όταν επικοινωνήσετε. Δεν αποστέλλεται μήνυμα.</p>
      {request.pilot_start && <div className="mb-3 text-xs">
        <p>Προτεινόμενες ημερομηνίες για σχόλια ανά δύο εβδομάδες. Επιλέξτε μία και αποθηκεύστε.</p>
        <div className="mt-1 flex flex-wrap gap-2">{feedbackDates(request.pilot_start).map(date =>
          <ClinicButton key={date} type="button" disabled={busy} onClick={e => {
            const field = e.currentTarget.form?.elements.namedItem('next_contact');
            if (field instanceof HTMLInputElement) { field.value = date; field.focus(); }
          }}>{formatDate(date)}</ClinicButton>)}</div>
      </div>}
      <fieldset disabled={busy} className="grid min-w-0 gap-3 lg:grid-cols-2">
        {fields.map(([key, title, type]) =>
          <label key={key} className={`min-w-0 text-xs font-medium ${key === 'internal_notes' ? 'lg:col-span-2' : ''}`}>{title}
            {type === 'textarea'
              ? <ClinicTextarea className="mt-1 w-full" name={key} defaultValue={request[key] ?? ''} maxLength={key === 'decline_reason' ? 1000 : 2000} rows={3} />
              : <ClinicInput className="mt-1 min-w-0 w-full" type={type} name={key} defaultValue={request[key] ?? ''} maxLength={200} />}
          </label>)}
      </fieldset>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <ClinicButton type="submit" disabled={busy} variant="primary">{busy ? 'Αποθήκευση…' : 'Αποθήκευση'}</ClinicButton>
        <ClinicButton type="button" disabled={busy} onClick={() => setEditing(false)}>Ακύρωση</ClinicButton>
      </div>
    </form>}
  </div>;
}
