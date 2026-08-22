from pydantic import BaseModel, Field
from typing import Optional, List

class PlaceResultSchema(BaseModel):
    id: str
    name: str
    address: str
    latitude: float
    longitude: float
    type: str

class SearchResponseSchema(BaseModel):
    results: List[PlaceResultSchema]
