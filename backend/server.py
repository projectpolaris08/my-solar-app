from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('JWT_SECRET', 'sunterra-solar-secret-key-2024')
ALGORITHM = "HS256"

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str = "admin"  # admin or client
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "admin"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Client(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    location: str
    phone: str
    installation_date: str
    system_capacity: float  # in kW
    panel_count: int
    status: str = "active"  # active, inactive, maintenance
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClientCreate(BaseModel):
    name: str
    email: EmailStr
    location: str
    phone: str
    installation_date: str
    system_capacity: float
    panel_count: int

class SolarMetrics(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    power_output: float  # in kW
    voltage: float  # in V
    current: float  # in A
    temperature: float  # in °C
    efficiency: float  # in %
    battery_level: Optional[float] = None  # in %
    inverter_status: str = "normal"  # normal, warning, error
    energy_generated_today: float = 0.0  # in kWh

class Alert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    alert_type: str  # low_power, high_temperature, system_offline, efficiency_drop, equipment_malfunction
    severity: str  # low, medium, high, critical
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved: bool = False
    resolved_at: Optional[datetime] = None

class DashboardStats(BaseModel):
    total_clients: int
    active_systems: int
    total_power_output: float
    active_alerts: int
    total_energy_today: float
    avg_efficiency: float

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    doc = user.model_dump()
    doc['timestamp'] = doc['created_at'].isoformat()
    doc['password'] = hash_password(user_data.password)
    
    await db.users.insert_one(doc)
    
    token = create_access_token({"user_id": user.id, "email": user.email})
    return {"token": token, "user": user}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user.get('password', '')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"user_id": user['id'], "email": user['email']})
    user_data = User(**{k: v for k, v in user.items() if k != 'password'})
    return {"token": token, "user": user_data}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

# Client Routes
@api_router.post("/clients", response_model=Client)
async def create_client(client_data: ClientCreate, current_user: dict = Depends(get_current_user)):
    client = Client(**client_data.model_dump())
    doc = client.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.clients.insert_one(doc)
    return client

@api_router.get("/clients", response_model=List[Client])
async def get_clients(current_user: dict = Depends(get_current_user)):
    clients = await db.clients.find({}, {"_id": 0}).to_list(1000)
    for client in clients:
        if isinstance(client.get('created_at'), str):
            client['created_at'] = datetime.fromisoformat(client['created_at'])
    return clients

@api_router.get("/clients/{client_id}", response_model=Client)
async def get_client(client_id: str, current_user: dict = Depends(get_current_user)):
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if isinstance(client.get('created_at'), str):
        client['created_at'] = datetime.fromisoformat(client['created_at'])
    return Client(**client)

@api_router.put("/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client_data: ClientCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Client not found")
    
    update_data = client_data.model_dump()
    await db.clients.update_one({"id": client_id}, {"$set": update_data})
    
    updated = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Client(**updated)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.clients.delete_one({"id": client_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    return {"message": "Client deleted successfully"}

# Metrics Routes
@api_router.get("/metrics/{client_id}", response_model=List[SolarMetrics])
async def get_client_metrics(client_id: str, limit: int = 50, current_user: dict = Depends(get_current_user)):
    metrics = await db.metrics.find({"client_id": client_id}, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)
    for metric in metrics:
        if isinstance(metric.get('timestamp'), str):
            metric['timestamp'] = datetime.fromisoformat(metric['timestamp'])
    return metrics

@api_router.get("/metrics/{client_id}/latest", response_model=SolarMetrics)
async def get_latest_metrics(client_id: str, current_user: dict = Depends(get_current_user)):
    metric = await db.metrics.find_one({"client_id": client_id}, {"_id": 0}, sort=[("timestamp", -1)])
    if not metric:
        raise HTTPException(status_code=404, detail="No metrics found")
    if isinstance(metric.get('timestamp'), str):
        metric['timestamp'] = datetime.fromisoformat(metric['timestamp'])
    return SolarMetrics(**metric)

@api_router.post("/metrics/generate/{client_id}")
async def generate_metrics(client_id: str, current_user: dict = Depends(get_current_user)):
    """Generate simulated metrics for a client"""
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Generate realistic solar data
    base_power = client['system_capacity']
    hour = datetime.now().hour
    
    # Solar power varies by time of day
    if 6 <= hour < 8:
        power_factor = random.uniform(0.2, 0.4)
    elif 8 <= hour < 10:
        power_factor = random.uniform(0.5, 0.7)
    elif 10 <= hour < 16:
        power_factor = random.uniform(0.8, 1.0)
    elif 16 <= hour < 18:
        power_factor = random.uniform(0.5, 0.7)
    elif 18 <= hour < 20:
        power_factor = random.uniform(0.2, 0.4)
    else:
        power_factor = random.uniform(0.0, 0.1)
    
    power_output = base_power * power_factor
    voltage = random.uniform(220, 240)
    current = power_output * 1000 / voltage if voltage > 0 else 0
    temperature = random.uniform(20, 45)
    efficiency = random.uniform(85, 98)
    battery_level = random.uniform(60, 100)
    inverter_status = random.choice(["normal", "normal", "normal", "warning"])
    energy_today = random.uniform(10, base_power * 6)
    
    metrics = SolarMetrics(
        client_id=client_id,
        power_output=round(power_output, 2),
        voltage=round(voltage, 2),
        current=round(current, 2),
        temperature=round(temperature, 2),
        efficiency=round(efficiency, 2),
        battery_level=round(battery_level, 2),
        inverter_status=inverter_status,
        energy_generated_today=round(energy_today, 2)
    )
    
    doc = metrics.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.metrics.insert_one(doc)
    
    # Check for anomalies and create alerts
    await check_anomalies(client_id, metrics)
    
    return metrics

async def check_anomalies(client_id: str, metrics: SolarMetrics):
    """Check for anomalies and create alerts"""
    alerts_to_create = []
    
    # Low power output during peak hours
    hour = datetime.now().hour
    if 10 <= hour < 16 and metrics.power_output < 2.0:
        alerts_to_create.append({
            "alert_type": "low_power",
            "severity": "medium",
            "message": f"Low power output detected: {metrics.power_output} kW during peak hours"
        })
    
    # High temperature
    if metrics.temperature > 40:
        alerts_to_create.append({
            "alert_type": "high_temperature",
            "severity": "high" if metrics.temperature > 42 else "medium",
            "message": f"High temperature detected: {metrics.temperature}°C"
        })
    
    # Low efficiency
    if metrics.efficiency < 88:
        alerts_to_create.append({
            "alert_type": "efficiency_drop",
            "severity": "medium",
            "message": f"Efficiency drop detected: {metrics.efficiency}%"
        })
    
    # Inverter warning
    if metrics.inverter_status == "warning":
        alerts_to_create.append({
            "alert_type": "equipment_malfunction",
            "severity": "high",
            "message": "Inverter warning status detected"
        })
    
    # Create alerts
    for alert_data in alerts_to_create:
        alert = Alert(
            client_id=client_id,
            alert_type=alert_data["alert_type"],
            severity=alert_data["severity"],
            message=alert_data["message"]
        )
        doc = alert.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        if doc.get('resolved_at'):
            doc['resolved_at'] = doc['resolved_at'].isoformat()
        await db.alerts.insert_one(doc)

# Alert Routes
@api_router.get("/alerts", response_model=List[Alert])
async def get_alerts(resolved: Optional[bool] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if resolved is not None:
        query["resolved"] = resolved
    
    alerts = await db.alerts.find(query, {"_id": 0}).sort("timestamp", -1).limit(100).to_list(100)
    for alert in alerts:
        if isinstance(alert.get('timestamp'), str):
            alert['timestamp'] = datetime.fromisoformat(alert['timestamp'])
        if alert.get('resolved_at') and isinstance(alert['resolved_at'], str):
            alert['resolved_at'] = datetime.fromisoformat(alert['resolved_at'])
    return alerts

@api_router.get("/alerts/{client_id}", response_model=List[Alert])
async def get_client_alerts(client_id: str, resolved: Optional[bool] = None, current_user: dict = Depends(get_current_user)):
    query = {"client_id": client_id}
    if resolved is not None:
        query["resolved"] = resolved
    
    alerts = await db.alerts.find(query, {"_id": 0}).sort("timestamp", -1).to_list(100)
    for alert in alerts:
        if isinstance(alert.get('timestamp'), str):
            alert['timestamp'] = datetime.fromisoformat(alert['timestamp'])
        if alert.get('resolved_at') and isinstance(alert['resolved_at'], str):
            alert['resolved_at'] = datetime.fromisoformat(alert['resolved_at'])
    return alerts

@api_router.put("/alerts/{alert_id}/resolve")
async def resolve_alert(alert_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.alerts.update_one(
        {"id": alert_id},
        {"$set": {"resolved": True, "resolved_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert resolved"}

# Dashboard Routes
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_clients = await db.clients.count_documents({})
    active_systems = await db.clients.count_documents({"status": "active"})
    active_alerts = await db.alerts.count_documents({"resolved": False})
    
    # Get latest metrics for all clients
    clients = await db.clients.find({"status": "active"}, {"_id": 0}).to_list(1000)
    total_power = 0.0
    total_energy = 0.0
    total_efficiency = 0.0
    count = 0
    
    for client in clients:
        latest_metric = await db.metrics.find_one(
            {"client_id": client['id']},
            {"_id": 0},
            sort=[("timestamp", -1)]
        )
        if latest_metric:
            total_power += latest_metric.get('power_output', 0)
            total_energy += latest_metric.get('energy_generated_today', 0)
            total_efficiency += latest_metric.get('efficiency', 0)
            count += 1
    
    avg_efficiency = total_efficiency / count if count > 0 else 0
    
    return DashboardStats(
        total_clients=total_clients,
        active_systems=active_systems,
        total_power_output=round(total_power, 2),
        active_alerts=active_alerts,
        total_energy_today=round(total_energy, 2),
        avg_efficiency=round(avg_efficiency, 2)
    )

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()