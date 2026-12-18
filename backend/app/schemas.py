from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class VehicleCreate(BaseModel):
    registration_number: str = Field(min_length=4, max_length=32)
    manufacturer: str
    model: str
    variant: Optional[str] = None
    year: int = Field(ge=1980, le=2035)
    fuel_type: str
    transmission: str
    odometer_km: int = Field(ge=0, le=2_000_000)
    asking_price: float = Field(gt=0)
    previous_owners: int = Field(ge=0, le=20)
    city: str
    state: str

class VehicleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    registration_number: str
    manufacturer: str
    model: str
    year: int
    odometer_km: int
    asking_price: float
    city: str
    state: str
