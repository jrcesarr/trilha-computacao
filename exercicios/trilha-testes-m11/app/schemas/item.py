from pydantic import BaseModel, Field


class ItemCriar(BaseModel):
    nome: str = Field(min_length=1, max_length=80)
    preco: float = Field(gt=0)


class ItemPublico(BaseModel):
    id: int
    nome: str
    preco: float
    dono_id: str
