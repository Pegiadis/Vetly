'use client';

import { useRef, useState } from 'react';
import { api } from '@/lib/api';
import { ClinicButton } from './ClinicUI';

type Preview = {
  rows: { row: number; name: string; email: string | null; phone: string | null; address: string | null; issue: string | null }[];
  ready: number;
  imported: number;
  fingerprint: string;
};

const template = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFFΟνοματεπώνυμο;Email;Τηλέφωνο;Διεύθυνση\r\n');

export default function ClientImport({ onImported }: { onImported: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [issuesOnly, setIssuesOnly] = useState(false);

  const run = async (confirm: boolean) => {
    if (!file || busy || (confirm && !preview?.ready)) return;
    if (file.size > 2 * 1024 * 1024) { setError('Επιλέξτε αρχείο έως 2 MB.'); return; }
    setBusy(true);
    setError('');
    try {
      const result = await api.upload<Preview>('/vet/clients/import' + (confirm ? `?confirm=${preview?.fingerprint}` : ''), file);
      setPreview(result);
      if (result.imported) onImported();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Η εισαγωγή απέτυχε.');
      setPreview(undefined);
    } finally { setBusy(false); }
  };

  return <>
    <ClinicButton onClick={() => dialog.current?.showModal()}>Εισαγωγή από Excel / CSV</ClinicButton>
    <dialog ref={dialog} aria-labelledby="import-title" className="m-auto max-h-[90dvh] w-[95vw] max-w-3xl rounded-2xl p-5 text-ink-900 backdrop:bg-black/40 sm:p-7"
      onCancel={e => { if (busy) e.preventDefault(); }}
      onClose={() => {
        setFile(undefined); setPreview(undefined); setError(''); setIssuesOnly(false);
        dialog.current?.querySelector('form')?.reset();
      }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="import-title" className="text-xl font-semibold">Εισαγωγή κηδεμόνων</h2>
        <ClinicButton disabled={busy} onClick={() => dialog.current?.close()}>Κλείσιμο</ClinicButton>
      </div>
      {preview?.imported ? <p role="status" className="rounded-xl bg-clinic-50 p-4">
        Νέες καρτέλες · {preview.imported}. Παραλείφθηκαν · {preview.rows.length - preview.imported}. Δεν στάλθηκαν προσκλήσεις.
      </p> : <form onSubmit={e => { e.preventDefault(); void run(false); }}>
        <p className="text-sm leading-6">Ένα φύλλο Excel (.xlsx) ή CSV σε UTF-8. Έως 500 γραμμές και 2 MB. Χρησιμοποιήστε τις στήλες του προτύπου, με όνομα και τουλάχιστον ένα από email ή τηλέφωνο. Αφαιρέστε τυχόν τύπους και στοιχεία ασθενών.</p>
        <a download="vetly-contacts.csv" href={template} className="mt-2 inline-block text-sm font-medium text-clinic-700 underline">Λήψη προτύπου CSV</a>
        <label className="my-4 block text-sm font-medium">Αρχείο κηδεμόνων
          <input type="file" accept=".xlsx,.csv" required disabled={busy} className="mt-2 block w-full min-w-0 text-sm file:mr-3 file:rounded-lg file:bg-ink-100 file:p-2"
            onChange={e => { setFile(e.target.files?.[0]); setPreview(undefined); setError(''); setIssuesOnly(false); }} />
        </label>
        <p className="mb-3 text-xs leading-5 text-ink-600">Το αρχείο αποστέλλεται για έλεγχο. Οι καρτέλες προστίθενται μόνο μετά την επιβεβαίωση. Δεν αλλάζουν υπάρχουσες εγγραφές και δεν στέλνονται προσκλήσεις.</p>
        {!preview && <ClinicButton variant="primary" disabled={!file || busy} type="submit">{busy ? 'Έλεγχος…' : 'Προεπισκόπηση'}</ClinicButton>}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        {preview && <>
          <p role="status" className="font-medium">Νέες καρτέλες · {preview.ready} / {preview.rows.length}</p>
          <label className="my-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={issuesOnly} onChange={e => setIssuesOnly(e.target.checked)} />Μόνο γραμμές που θα παραλειφθούν ({preview.rows.length - preview.ready})</label>
          <div className="max-h-60 overflow-auto rounded-xl border border-ink-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-ink-100"><tr>{['Γραμμή','Όνομα','Επικοινωνία','Διεύθυνση','Έλεγχος'].map(h => <th className="p-2" key={h}>{h}</th>)}</tr></thead>
              <tbody>{preview.rows.filter(r => !issuesOnly || r.issue).map(r =>
                <tr className="border-t border-ink-100" key={r.row}><td className="p-2">{r.row}</td><td className="p-2">{r.name}</td>
                  <td className="p-2">{r.email}<br />{r.phone}</td><td className="p-2">{r.address}</td>
                  <td className={r.issue ? 'p-2 text-amber-900' : 'p-2 text-clinic-700'}>{r.issue || 'Έτοιμη'}</td>
                </tr>)}</tbody>
            </table>
          </div>
          <ClinicButton className="mt-4" type="button" disabled={busy || !preview.ready} variant="primary" onClick={() => void run(true)}>
            {busy ? 'Εισαγωγή…' : `Επιβεβαίωση εισαγωγής (${preview.ready})`}
          </ClinicButton>
        </>}
      </form>}
    </dialog>
  </>;
}
