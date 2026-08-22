from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class SearchPlaceResponse(BaseModel):
    name: str
    latitude: float
    longitude: float
    address: Optional[str] = None
    type: Optional[str] = None

    class Config:
        from_attributes = True

class SavedLocationBase(BaseModel):
    name: str
    address: str
    latitude: float
    longitude: float

class SavedLocationCreate(SavedLocationBase):
    pass

class SavedLocationResponse(SavedLocationBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class RecentSearchBase(BaseModel):
    query: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    place_name: Optional[str] = None

class RecentSearchCreate(RecentSearchBase):
    pass

class RecentSearchResponse(RecentSearchBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True
