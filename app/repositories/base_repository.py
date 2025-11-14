from app.models.base import BaseModel
from app.database import db
from typing import Type, TypeVar, Generic, List, Optional

T = TypeVar("T", bound=BaseModel)


class BaseRepository(Generic[T]):
    def __init__(self, model: Type[T]):
        self.model = model
        self.session = db.session

    def get_by_id(self, id: int) -> Optional[T]:
        return self.session.query(self.model).get(id)

    def get_all(self) -> List[T]:
        return self.session.query(self.model).all()

    def create(self, **kwargs) -> T:
        entity = self.model(**kwargs)
        self.session.add(entity)
        self.session.commit()
        return entity

    def update(self, id: int, **kwargs) -> Optional[T]:
        entity = self.get_by_id(id)
        if entity:
            for key, value in kwargs.items():
                setattr(entity, key, value)
            self.session.commit()
        return entity

    def delete(self, id: int) -> bool:
        entity = self.get_by_id(id)
        if entity:
            self.session.delete(entity)
            self.session.commit()
            return True
        return False
