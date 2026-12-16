"""Schemas for demo requests."""
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, NaiveDatetime, model_validator

DemoStatus = Literal["new", "contacted", "converted", "closed"]


class DemoRequestCreate(BaseModel):
    """The public form. `website` is a hidden field people never fill in."""
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=2, max_length=255)
    clinic_name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    contact_method: Literal["email", "phone"] = "email"
    phone: str | None = Field(None, max_length=50)
    city: str | None = Field(None, max_length=100)
    message: str | None = Field(None, max_length=2000)
    website: str | None = Field(None, max_length=500)

    @model_validator(mode="after")
    def check_contact(self):
        if self.contact_method == "phone" and not self.phone:
            raise ValueError("Συμπληρώστε τηλέφωνο για τηλεφωνική επικοινωνία.")
        if self.phone and sum(c.isdigit() for c in self.phone) < 5:
            raise ValueError("Ελέγξτε τον αριθμό τηλεφώνου.")
        if self.city and len(self.city) < 2:
            raise ValueError("Ελέγξτε την πόλη.")
        return self


class DemoTracking(BaseModel):
    internal_notes: str | None = Field(None, max_length=2000)
    current_software: str | None = Field(None, max_length=200)
    decline_reason: str | None = Field(None, max_length=1000)
    pilot_feedback: str | None = Field(None, max_length=2000)
    next_contact: date | None = None
    meeting_at: NaiveDatetime | None = None
    pilot_start: date | None = None


class DemoRequestItem(DemoTracking):
    contact_method: Literal["email", "phone"] | None = None
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    clinic_name: str
    email: str
    phone: str
    city: str
    message: str | None = None
    status: DemoStatus
    vet_id: UUID | None = None
    created_at: datetime


class DemoRequestList(BaseModel):
    items: list[DemoRequestItem]
    total: int
    page: int
    page_size: int


class DemoRequestUpdate(DemoTracking):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    status: DemoStatus | None = None

    @model_validator(mode="after")
    def check_update(self):
        if not self.model_fields_set or ("status" in self.model_fields_set and self.status is None):
            raise ValueError("Μη έγκυρη αλλαγή.")
        return self
