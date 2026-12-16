"""Only explicit confirmation writes managed, clinic-scoped records."""
from io import BytesIO

from openpyxl import Workbook
import pytest
from sqlalchemy import select

from app.db.base import PetOwner, VetClient

URL = "/api/v1/vet/clients/import"


def upload(client, headers, content, token=None, name="clients.csv"):
    params = {"confirm": token} if token else {}
    return client.post(URL, files={"file": (name, content)}, params=params, headers=headers)


def test_preview_then_import_and_retry(client, db, vet_auth_header, registered_vet):
    data = (
        "\ufeffΟνοματεπώνυμο;Email;Τηλέφωνο;Διεύθυνση\r\n"
        "Μαρία;Maria@example.com;6912345678;Δοκιμή 1\r\n"
        "Διπλή;maria@example.com;;\r\n"
        "Άννα;;+30 6912345678;\r\n"
        "Σφάλμα;abc;;\r\n"
        "Κενό;;;\r\n"
        "Ελένη;;2310123456;\r\n"
    ).encode()
    response = upload(client, vet_auth_header, data)
    assert response.status_code == 200, response.text
    preview = response.json()
    assert preview["ready"] == 2 and preview["imported"] == 0
    assert [r["row"] for r in preview["rows"] if r["issue"]] == [3, 4, 5, 6]
    assert not db.scalar(select(VetClient.id).where(VetClient.vet_id == registered_vet.id))
    key = preview["fingerprint"]
    assert upload(client, vet_auth_header, data + b"\n", key).status_code == 409
    assert upload(client, vet_auth_header, data, key).json()["imported"] == 2
    assert upload(client, vet_auth_header, data, key).status_code == 409
    assert upload(client, vet_auth_header, data).json()["ready"] == 0
    saved = db.scalars(select(VetClient).where(VetClient.vet_id == registered_vet.id)).all()
    assert len(saved) == 2
    for contact in saved:
        assert contact.status == "managed" and not contact.invite_token
        owner = db.get(PetOwner, contact.pet_owner_id)
        assert not owner.email and not owner.password_hash


def test_excel_and_formula_rejection(client, vet_auth_header):
    book = Workbook()
    sheet = book.active
    sheet.append(["Name", "Email", "Phone"])
    sheet.append(["Δείγμα", "demo@example.com", 2310123456])
    raw = BytesIO()
    book.save(raw)
    result = upload(client, vet_auth_header, raw.getvalue(), name="a.xlsx").json()
    assert result["ready"] == 1 and result["rows"][0]["phone"] == "2310123456"
    assert upload(client, vet_auth_header, raw.getvalue(), result["fingerprint"], "a.xlsx").json()["imported"] == 1
    sheet.append(["=1+1", None, None])
    raw = BytesIO()
    book.save(raw)
    assert upload(client, vet_auth_header, raw.getvalue(), name="a.xlsx").status_code == 422


@pytest.mark.parametrize("filename,raw", [
    ("a.csv", b"name,phone\n" + b"Test,1234567\n" * 501),
    ("a.csv", b"name,unknown\nTest,123"),
    ("a.xlsx", b"invalid"),
    ("a.xls", b"legacy"),
])
def test_bad_files(client, vet_auth_header, filename, raw):
    assert upload(client, vet_auth_header, raw, name=filename).status_code == 422


def test_only_vets(client, owner_auth_header):
    assert upload(client, owner_auth_header, b"name,email").status_code in (401, 403)
