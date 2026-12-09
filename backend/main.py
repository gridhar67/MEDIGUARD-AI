import os
import math
from pathlib import Path
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional

import jwt

from dotenv import load_dotenv
from groq import Groq
from pwdlib import PasswordHash

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    Header
)
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from pydantic import BaseModel, ConfigDict, Field

from database import engine, Base, get_db
import models


# ==========================================
# ENVIRONMENT CONFIGURATION
# ==========================================

load_dotenv(Path(__file__).resolve().parent / ".env")

SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing in .env file"
    )

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hash = PasswordHash.recommended()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

groq_client = (
    Groq(api_key=GROQ_API_KEY)
    if GROQ_API_KEY
    else None
)


# ==========================================
# DATABASE INITIALIZATION
# ==========================================

Base.metadata.create_all(bind=engine)


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="MEDIGUARD AI",
    description="Intelligent Healthcare Medicine Stockout Prevention System",
    version="1.0.0"
)

# FIXED CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://mediguard-ai-seven.vercel.app",
        "http://localhost:3000",
        "http://localhost:3001"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# PASSWORD AND JWT FUNCTIONS
# ==========================================

def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    return password_hash.verify(
        plain_password,
        hashed_password
    )


def create_access_token(user_id: int) -> str:

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db)
):

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Authentication token is missing"
        )

    token = authorization.split(" ", 1)[1]

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )

    user = db.query(models.User).filter(
        models.User.id == int(user_id)
    ).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User account is unavailable"
        )

    return user


# ==========================================
# REQUEST AND RESPONSE SCHEMAS
# ==========================================

class HospitalCreate(BaseModel):
    name: str
    hospital_type: str
    district: str
    address: str = ""


class HospitalResponse(HospitalCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)


class MedicineCreate(BaseModel):
    name: str
    category: str = "General"
    unit: str = "strips"


class MedicineResponse(MedicineCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)


class InventoryCreate(BaseModel):
    hospital_id: int
    medicine_id: int
    supplier_id: Optional[int] = None
    quantity: int
    daily_consumption: float
    minimum_stock: int = 10
    expiry_date: Optional[date] = None


class UserRegister(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str
    user_id: int
    email: str


class AssistantQuestion(BaseModel):
    question: str


# ==========================================
# AUTHENTICATION APIs
# ==========================================

@app.post("/register")
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):

    email = user_data.email.strip().lower()

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address"
        )

    existing_user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    new_user = models.User(
        email=email,
        hashed_password=hash_password(user_data.password),
        is_active=True
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    return {
        "message": "Registration successful",
        "user_id": new_user.id,
        "email": new_user.email
    }


@app.post("/login", response_model=AuthResponse)
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):

    email = user_data.email.strip().lower()

    user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    if not user or not verify_password(
        user_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive"
        )

    access_token = create_access_token(user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": user.id,
        "email": user.email
    }


@app.get("/auth/me")
def get_my_account(
    current_user=Depends(get_current_user)
):

    return {
        "user_id": current_user.id,
        "email": current_user.email,
        "is_active": current_user.is_active
    }


# ==========================================
# HOME AND HEALTH APIs
# ==========================================

@app.get("/")
def home():

    return {
        "project": "MEDIGUARD AI",
        "status": "Backend is running",
        "database": "Connected"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "system": "MEDIGUARD AI Backend"
    }


# ==========================================
# HOSPITAL APIs
# ==========================================

@app.post("/hospitals", response_model=HospitalResponse)
def create_hospital(
    hospital: HospitalCreate,
    db: Session = Depends(get_db)
):

    new_hospital = models.Hospital(
        **hospital.model_dump()
    )

    db.add(new_hospital)
    db.commit()
    db.refresh(new_hospital)

    return new_hospital


@app.get("/hospitals", response_model=List[HospitalResponse])
def get_hospitals(db: Session = Depends(get_db)):

    return db.query(models.Hospital).all()


# ==========================================
# MEDICINE APIs
# ==========================================

@app.post("/medicines", response_model=MedicineResponse)
def create_medicine(
    medicine: MedicineCreate,
    db: Session = Depends(get_db)
):

    new_medicine = models.Medicine(
        **medicine.model_dump()
    )

    db.add(new_medicine)
    db.commit()
    db.refresh(new_medicine)

    return new_medicine


@app.get("/medicines", response_model=List[MedicineResponse])
def get_medicines(db: Session = Depends(get_db)):

    return db.query(models.Medicine).all()


# ==========================================
# INVENTORY APIs
# ==========================================

@app.post("/inventory")
def add_inventory(
    item: InventoryCreate,
    db: Session = Depends(get_db)
):

    hospital = db.query(models.Hospital).filter(
        models.Hospital.id == item.hospital_id
    ).first()

    medicine = db.query(models.Medicine).filter(
        models.Medicine.id == item.medicine_id
    ).first()

    if not hospital:
        raise HTTPException(
            status_code=404,
            detail="Hospital not found"
        )

    if not medicine:
        raise HTTPException(
            status_code=404,
            detail="Medicine not found"
        )

    if item.supplier_id is not None:

        supplier = db.query(models.Supplier).filter(
            models.Supplier.id == item.supplier_id
        ).first()

        if not supplier:
            raise HTTPException(
                status_code=404,
                detail="Supplier not found"
            )

    if item.quantity < 0 or item.daily_consumption < 0:
        raise HTTPException(
            status_code=400,
            detail="Stock values cannot be negative"
        )

    if item.minimum_stock < 0:
        raise HTTPException(
            status_code=400,
            detail="Minimum stock cannot be negative"
        )

    existing = db.query(models.Inventory).filter(
        models.Inventory.hospital_id == item.hospital_id,
        models.Inventory.medicine_id == item.medicine_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Inventory already exists for this hospital and medicine"
        )

    new_item = models.Inventory(
        **item.model_dump()
    )

    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return {
        "message": "Medicine stock added successfully",
        "inventory_id": new_item.id
    }


@app.get("/inventory")
def get_inventory(db: Session = Depends(get_db)):

    records = db.query(models.Inventory).all()

    return [
        {
            "id": record.id,
            "hospital": record.hospital.name,
            "medicine": record.medicine.name,
            "quantity": record.quantity,
            "daily_consumption": record.daily_consumption,
            "minimum_stock": record.minimum_stock,
            "expiry_date": (
                record.expiry_date.isoformat()
                if record.expiry_date else None
            )
        }
        for record in records
    ]


# ==========================================
# INTELLIGENT STOCKOUT RISK ENGINE
# ==========================================

@app.get("/stockout-analysis")
def stockout_analysis(db: Session = Depends(get_db)):

    records = db.query(models.Inventory).all()
    results = []

    for record in records:

        if record.daily_consumption > 0:

            days_remaining = (
                record.quantity / record.daily_consumption
            )

            expected_stockout = date.today() + timedelta(
                days=math.ceil(days_remaining)
            )

        else:
            days_remaining = None
            expected_stockout = None

        lead_time = 3

        if record.supplier_id is not None:

            supplier = db.query(models.Supplier).filter(
                models.Supplier.id == record.supplier_id
            ).first()

            if supplier:
                lead_time = supplier.lead_time_days

        if days_remaining is None:
            risk = "UNKNOWN"
            recommendation = "Record daily consumption to analyse stock risk"

        elif days_remaining <= lead_time:
            risk = "CRITICAL"
            recommendation = "Reorder immediately"

        elif days_remaining <= lead_time + 3:
            risk = "HIGH"
            recommendation = "Place reorder urgently"

        elif days_remaining <= lead_time + 7:
            risk = "MEDIUM"
            recommendation = "Monitor stock and prepare reorder"

        else:
            risk = "LOW"
            recommendation = "Stock level is currently sufficient"

        if (
            days_remaining is not None
            and record.quantity <= record.minimum_stock
            and risk not in ["CRITICAL", "UNKNOWN"]
        ):
            risk = "HIGH"
            recommendation = "Stock is below minimum level. Reorder soon"

        expiry_warning = "No expiry date recorded"

        if record.expiry_date:

            if record.expiry_date < date.today():
                expiry_warning = "EXPIRED"

            elif (record.expiry_date - date.today()).days <= 30:
                expiry_warning = "EXPIRING SOON"

            else:
                expiry_warning = "VALID"

        results.append({
            "inventory_id": record.id,
            "hospital": record.hospital.name,
            "medicine": record.medicine.name,
            "available_quantity": record.quantity,
            "daily_consumption": record.daily_consumption,
            "days_remaining": (
                round(days_remaining, 2)
                if days_remaining is not None else None
            ),
            "expected_stockout_date": (
                expected_stockout.isoformat()
                if expected_stockout else None
            ),
            "supplier_lead_time_days": lead_time,
            "risk_level": risk,
            "recommendation": recommendation,
            "expiry_status": expiry_warning
        })

    return {
        "total_medicines_analysed": len(results),
        "analysis": results
    }


# ==========================================
# SMART REORDER RECOMMENDATION ENGINE
# ==========================================

@app.get("/reorder-recommendations")
def reorder_recommendations(db: Session = Depends(get_db)):

    records = db.query(models.Inventory).all()
    recommendations = []

    for record in records:

        if record.daily_consumption <= 0:
            continue

        target_stock = math.ceil(
            record.daily_consumption * 30
        )

        reorder_quantity = max(
            0,
            target_stock - record.quantity
        )

        if reorder_quantity == 0:
            continue

        lead_time = 3

        if record.supplier_id is not None:

            supplier = db.query(models.Supplier).filter(
                models.Supplier.id == record.supplier_id
            ).first()

            if supplier:
                lead_time = supplier.lead_time_days

        days_remaining = (
            record.quantity / record.daily_consumption
        )

        if days_remaining <= lead_time:
            urgency = "CRITICAL"

        elif days_remaining <= lead_time + 3:
            urgency = "HIGH"

        elif days_remaining <= lead_time + 7:
            urgency = "MEDIUM"

        else:
            urgency = "LOW"

        recommendations.append({
            "inventory_id": record.id,
            "hospital": record.hospital.name,
            "medicine": record.medicine.name,
            "current_stock": record.quantity,
            "daily_consumption": record.daily_consumption,
            "target_stock_30_days": target_stock,
            "recommended_order_quantity": reorder_quantity,
            "days_remaining": round(days_remaining, 2),
            "urgency": urgency,
            "reason": (
                f"Current stock is insufficient for the "
                f"30-day target. Estimated stock remaining: "
                f"{round(days_remaining, 2)} days."
            ),
            "approval_required": True
        })

    return {
        "total_reorder_recommendations": len(recommendations),
        "recommendations": recommendations,
        "message": "Recommendations generated. Human approval is required before ordering."
    }


# ==========================================
# MULTI-HOSPITAL ANALYTICS ENGINE
# ==========================================

@app.get("/analytics")
def hospital_analytics(db: Session = Depends(get_db)):

    hospitals = db.query(models.Hospital).all()
    medicines = db.query(models.Medicine).all()
    records = db.query(models.Inventory).all()

    total_hospitals = len(hospitals)
    total_medicines = len(medicines)
    total_inventory = len(records)

    critical_count = 0
    high_count = 0
    medium_count = 0
    low_count = 0
    expired_count = 0

    hospital_summary = []

    for record in records:

        if record.daily_consumption > 0:

            days_remaining = (
                record.quantity / record.daily_consumption
            )

            lead_time = 3

            if record.supplier_id is not None:

                supplier = db.query(models.Supplier).filter(
                    models.Supplier.id == record.supplier_id
                ).first()

                if supplier:
                    lead_time = supplier.lead_time_days

            if days_remaining <= lead_time:
                critical_count += 1

            elif days_remaining <= lead_time + 3:
                high_count += 1

            elif days_remaining <= lead_time + 7:
                medium_count += 1

            else:
                low_count += 1

        if (
            record.expiry_date is not None
            and record.expiry_date < date.today()
        ):
            expired_count += 1

    for hospital in hospitals:

        hospital_records = [
            record for record in records
            if record.hospital_id == hospital.id
        ]

        hospital_summary.append({
            "hospital_id": hospital.id,
            "hospital_name": hospital.name,
            "hospital_type": hospital.hospital_type,
            "district": hospital.district,
            "total_inventory_items": len(hospital_records),
            "total_stock_quantity": sum(
                record.quantity for record in hospital_records
            ),
            "low_stock_items": sum(
                1 for record in hospital_records
                if record.quantity <= record.minimum_stock
            )
        })

    return {
        "project": "MEDIGUARD AI",
        "analytics_summary": {
            "total_hospitals": total_hospitals,
            "total_medicines": total_medicines,
            "total_inventory_records": total_inventory,
            "critical_stock_items": critical_count,
            "high_risk_items": high_count,
            "medium_risk_items": medium_count,
            "low_risk_items": low_count,
            "expired_medicines": expired_count
        },
        "hospital_wise_analytics": hospital_summary
    }


# ==========================================
# GROQ AI HEALTHCARE INVENTORY ASSISTANT
# ==========================================

@app.post("/ai-assistant")
def ai_inventory_assistant(
    request: AssistantQuestion,
    db: Session = Depends(get_db)
):

    if not groq_client:
        raise HTTPException(
            status_code=500,
            detail="Groq API key is not configured. Check .env"
        )

    records = db.query(models.Inventory).all()

    inventory_context = []

    for record in records:

        if record.daily_consumption > 0:
            days_remaining = round(
                record.quantity / record.daily_consumption, 2
            )
        else:
            days_remaining = None

        inventory_context.append({
            "hospital": record.hospital.name,
            "medicine": record.medicine.name,
            "available_quantity": record.quantity,
            "daily_consumption": record.daily_consumption,
            "minimum_stock": record.minimum_stock,
            "days_remaining": days_remaining,
            "expiry_date": (
                record.expiry_date.isoformat()
                if record.expiry_date else None
            )
        })

    system_prompt = """
    You are MEDIGUARD AI, a healthcare inventory assistant.

    Your job is to explain medicine inventory, stockout risks,
    expiry information and reorder recommendations.

    IMPORTANT RULES:
    1. Use only the inventory information supplied to you.
    2. Never invent hospital names, medicine quantities or dates.
    3. If information is missing, clearly mention it.
    4. Explain calculations in simple language.
    5. Focus on medicine availability and inventory management.
    6. Do not provide medical diagnosis or treatment advice.
    7. Actual medicine orders require human approval.
    """

    user_prompt = f"""
    CURRENT DATABASE INVENTORY:

    {inventory_context}

    USER QUESTION:
    {request.question}

    Answer based on the supplied database information.
    """

    try:

        completion = groq_client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": user_prompt
                }
            ],
            max_completion_tokens=700
        )

        answer = completion.choices[0].message.content

        return {
            "project": "MEDIGUARD AI",
            "assistant": "Healthcare Inventory Assistant",
            "question": request.question,
            "answer": answer,
            "inventory_records_used": len(inventory_context),
            "powered_by": "Groq LLM"
        }

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="AI service request failed. Check your Groq API key, model availability and account limits."
        )