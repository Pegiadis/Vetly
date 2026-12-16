"""Two-step clinic contact import. No file persistence, logins or invitations."""
import csv
from hashlib import sha256
from io import BytesIO, StringIO
import re
from uuid import UUID
from zipfile import ZipFile

from fastapi import HTTPException
from openpyxl import load_workbook
from pydantic import BaseModel, ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.base import Vet, VetClient
from app.repositories.vet_client import VetClientRepository
from app.schemas.vet_client import VetClientCreateRequest

MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 500
HEADERS = {
    "name": "name", "όνομα": "name", "ονοματεπώνυμο": "name",
    "email": "email", "e-mail": "email",
    "phone": "phone", "τηλέφωνο": "phone",
    "address": "address", "διεύθυνση": "address",
}


class ImportRow(BaseModel):
    row: int
    name: str
    email: str | None = None
    phone: str | None = None
    address: str | None = None
    issue: str | None = None


class ImportPreview(BaseModel):
    rows: list[ImportRow]
    ready: int
    imported: int
    fingerprint: str


def _excel(content: bytes):
    with ZipFile(BytesIO(content)) as archive:
        if len(archive.filelist) > 200 or sum(i.file_size for i in archive.filelist) > 8 * MAX_BYTES:
            raise HTTPException(422, "Το βιβλίο είναι πολύ μεγάλο. Εξαγάγετε το φύλλο ως CSV.")
    book = load_workbook(BytesIO(content), read_only=True, keep_links=False, data_only=False)
    try:
        if len(book.worksheets) != 1:
            raise HTTPException(422, "Χρησιμοποιήστε ένα μόνο φύλλο εργασίας.")
        sheet = book.worksheets[0]
        sheet.reset_dimensions()
        for row in sheet.iter_rows(max_col=9):
            if any(cell.data_type == "f" for cell in row):
                raise HTTPException(422, "Αντικαταστήστε τους τύπους του Excel με απλές τιμές.")
            yield [cell.value for cell in row]
    finally:
        book.close()


def _rows(filename: str, raw: bytes):
    if not raw or len(raw) > MAX_BYTES:
        raise HTTPException(422, "Επιλέξτε μη κενό αρχείο έως 2 MB.")
    if filename.lower().endswith(".xlsx"):
        return _excel(raw)
    if filename.lower().endswith(".csv"):
        text = raw.decode("utf-8-sig")
        first = text.partition("\n")[0]
        delimiter = max([",", ";", "\t"], key=first.count)
        return csv.reader(StringIO(text, newline=""), delimiter=delimiter, strict=True)
    raise HTTPException(422, "Επιλέξτε αρχείο Excel (.xlsx) ή CSV σε UTF-8.")


def _parse(filename: str, raw: bytes):
    source = _rows(filename, raw)
    header = [str(v or "").strip().lower() for v in next(source, [])]
    while header and not header[-1]:
        header.pop()
    keys = [HEADERS.get(key) for key in header]
    if None in keys or len(set(keys)) != len(keys) or "name" not in keys or not {"phone", "email"}.intersection(keys):
        raise HTTPException(422, "Ελέγξτε τις επικεφαλίδες. Χρειάζονται Ονοματεπώνυμο και Email ή Τηλέφωνο. Προαιρετικά Διεύθυνση.")
    for number, row in enumerate(source, start=2):
        if number > MAX_ROWS + 1:
            raise HTTPException(422, "Το αρχείο ξεπερνά τις 500 γραμμές. Χωρίστε το σε μικρότερα αρχεία.")
        values = [str(v).strip() if v is not None else "" for v in row]
        if not any(values):
            continue
        if any(values[len(keys):]) or any("\x00" in v for v in values):
            raise HTTPException(422, f"Ελέγξτε τις στήλες στη γραμμή {number}.")
        fields = {k: v or None for k, v in zip(keys, values)}
        try:
            item = VetClientCreateRequest(**fields)
        except ValidationError as exc:
            field = exc.errors()[0]["loc"][0]
            label = {"name": "όνομα", "email": "email", "phone": "τηλέφωνο", "address": "διεύθυνση"}[field]
            yield ImportRow(row=number, name=(fields.get("name") or "—")[:255], issue=f"Ελέγξτε {label}")
            continue
        result = ImportRow(row=number, name=item.name, email=item.email, phone=item.phone, address=item.address)
        if not item.phone and not item.email:
            result.issue = "Λείπει email ή τηλέφωνο"
        elif item.phone and not re.fullmatch(r"[+]?[0-9 ()-]+", item.phone):
            result.issue = "Ελέγξτε το τηλέφωνο"
        elif item.phone and len(_digits(item.phone)) < 5:
            result.issue = "Ελέγξτε το τηλέφωνο"
        yield result


def _digits(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    return digits[-10:] if len(digits) in (12, 14) and digits[:-10] in ("30", "0030") else digits


class ClientImport:
    def __init__(self, db: Session):
        self.db = db

    def process(self, vet_id: UUID, filename: str, raw: bytes, confirm: str | None) -> ImportPreview:
        try:
            rows = list(_parse(filename, raw))
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(422, "Δεν διαβάζεται το αρχείο. Ελέγξτε τη μορφή και την κωδικοποίηση.") from exc
        if not rows:
            raise HTTPException(422, "Δεν βρέθηκαν εγγραφές στο αρχείο.")

        if confirm:
            self.db.scalar(select(Vet.id).where(Vet.id == vet_id).with_for_update())
        existing = self.db.execute(select(VetClient.email, VetClient.phone).where(VetClient.vet_id == vet_id))
        emails, phones = set(), set()
        for email, phone in existing:
            if email:
                emails.add(email.casefold())
            if phone:
                phones.add(_digits(phone))
        ready = []
        for row in rows:
            if row.issue:
                continue
            email_key = (row.email or "").casefold()
            phone_key = _digits(row.phone or "")
            if (email_key and email_key in emails) or (phone_key and phone_key in phones):
                row.issue = "Ίδιο email ή τηλέφωνο"
                continue
            emails.add(email_key)
            phones.add(phone_key)
            ready.append(row)

        # Require a fresh preview if the file or the set of contacts to create changed.
        fingerprint = sha256(vet_id.bytes + raw + str([r.row for r in ready]).encode()).hexdigest()
        if confirm:
            if fingerprint != confirm or not ready:
                raise HTTPException(409, "Η λίστα άλλαξε. Ελέγξτε ξανά την προεπισκόπηση.")
            repo = VetClientRepository(self.db)
            try:
                for row in ready:
                    repo.create(vet_id, row.name, row.email, row.phone, row.address, commit=False)
                self.db.commit()
            except IntegrityError as exc:
                self.db.rollback()
                raise HTTPException(409, "Η εισαγωγή ακυρώθηκε. Ελέγξτε ξανά για διπλές εγγραφές.") from exc

        return ImportPreview(rows=rows, ready=len(ready), imported=len(ready) if confirm else 0, fingerprint=fingerprint)
