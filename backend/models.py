from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Date,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    Boolean
)
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    hospital_type = Column(String(50), nullable=False)
    district = Column(String(100), nullable=False)
    address = Column(String(250))

    inventories = relationship("Inventory", back_populates="hospital")


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(100))
    unit = Column(String(50), default="strips")

    inventories = relationship("Inventory", back_populates="medicine")


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    contact = Column(String(30))
    lead_time_days = Column(Integer, default=3)

    inventories = relationship("Inventory", back_populates="supplier")


class Inventory(Base):
    __tablename__ = "inventory"

    __table_args__ = (
        UniqueConstraint(
            "hospital_id",
            "medicine_id",
            name="unique_hospital_medicine"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"))
    medicine_id = Column(Integer, ForeignKey("medicines.id"))
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)

    quantity = Column(Integer, default=0)
    daily_consumption = Column(Float, default=0)
    minimum_stock = Column(Integer, default=10)
    expiry_date = Column(Date, nullable=True)

    updated_at = Column(DateTime, default=datetime.utcnow)

    hospital = relationship("Hospital", back_populates="inventories")
    medicine = relationship("Medicine", back_populates="inventories")
    supplier = relationship("Supplier", back_populates="inventories")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)