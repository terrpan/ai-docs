---
title: Python Development Guidelines
description: Enterprise standards for Python 3.11+ development
sidebar_position: 4
category: Languages & Frameworks
tags:
  - python
  - best-practices
  - data-science
  - automation
---

# Python Development Guidelines

Enterprise standards for Python 3.11+ application development for data pipelines, ML services, and automation scripts.

## Python Version Standard

**Current Version**: Python 3.11+
**Minimum Version**: Python 3.11
**Recommended**: Python 3.12 (latest stable)

### Why Python 3.11+?

- Significant performance improvements (10-60% faster)
- Better error messages
- Exception groups and except\*
- Type system improvements
- tomllib in standard library
- Fine-grained error locations

## When to Use Python

### Good Fit For:

✅ **Data Pipelines**: ETL, data transformation
✅ **ML Services**: Model training, inference APIs
✅ **Automation Scripts**: DevOps, maintenance tasks
✅ **Data Analysis**: Pandas, NumPy workflows
✅ **APIs**: FastAPI for data services

### Not Ideal For:

❌ **Real-time Systems**: Microsecond latency requirements
❌ **Mobile Applications**: Use native or cross-platform tools
❌ **Frontend Web Apps**: Use JavaScript frameworks

## Project Structure

### Standard Project Layout

```
my-service/
├── pyproject.toml
├── README.md
├── .gitignore
├── Dockerfile
├── .env.example
├── src/
│   └── my_service/
│       ├── __init__.py
│       ├── main.py
│       ├── config.py
│       ├── api/
│       │   ├── __init__.py
│       │   ├── routes.py
│       │   └── dependencies.py
│       ├── models/
│       │   ├── __init__.py
│       │   └── user.py
│       ├── services/
│       │   ├── __init__.py
│       │   └── user_service.py
│       ├── repositories/
│       │   ├── __init__.py
│       │   └── user_repository.py
│       └── utils/
│           ├── __init__.py
│           └── logging.py
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   ├── unit/
│   │   └── test_user_service.py
│   └── integration/
│       └── test_api.py
└── scripts/
    └── seed_data.py
```

## Dependency Management

### pyproject.toml (Modern Standard)

```toml
[build-system]
requires = ["setuptools>=68.0", "wheel"]
build-backend = "setuptools.build_meta"

[project]
name = "my-service"
version = "1.0.0"
description = "Enterprise service"
requires-python = ">=3.11"
dependencies = [
    "fastapi>=0.104.0",
    "uvicorn[standard]>=0.24.0",
    "pydantic>=2.5.0",
    "pydantic-settings>=2.1.0",
    "sqlalchemy>=2.0.0",
    "alembic>=1.12.0",
    "asyncpg>=0.29.0",
    "redis>=5.0.0",
    "httpx>=0.25.0",
    "python-jose[cryptography]>=3.3.0",
    "passlib[bcrypt]>=1.7.4",
    "python-multipart>=0.0.6",
]

[project.optional-dependencies]
dev = [
    "pytest>=7.4.0",
    "pytest-asyncio>=0.21.0",
    "pytest-cov>=4.1.0",
    "black>=23.11.0",
    "ruff>=0.1.0",
    "mypy>=1.7.0",
    "pre-commit>=3.5.0",
]

[tool.black]
line-length = 100
target-version = ['py311']
include = '\.pyi?$'

[tool.ruff]
line-length = 100
target-version = "py311"
select = ["E", "F", "I", "N", "W", "B", "C4", "UP"]

[tool.mypy]
python_version = "3.11"
strict = true
warn_return_any = true
warn_unused_configs = true

[tool.pytest.ini_options]
testpaths = ["tests"]
python_files = ["test_*.py"]
python_classes = ["Test*"]
python_functions = ["test_*"]
addopts = "-v --cov=src --cov-report=term-missing"
```

## FastAPI Best Practices

### Application Structure

```python
# src/my_service/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .api import routes
from .config import settings
from .utils.logging import setup_logging

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    # Startup
    setup_logging()
    logger.info("Application starting up")
    yield
    # Shutdown
    logger.info("Application shutting down")

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(routes.router, prefix="/api/v1")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
```

### Configuration with Pydantic Settings

```python
# src/my_service/config.py
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Application
    APP_NAME: str = "My Service"
    VERSION: str = "1.0.0"
    DEBUG: bool = False

    # API
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    # Database
    DATABASE_URL: str
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20

    # Redis
    REDIS_URL: str
    REDIS_TTL: int = 3600

    # JWT
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 60

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
```

### Models with Pydantic V2

```python
# src/my_service/models/user.py
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime
from uuid import UUID

class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)

class UserCreate(UserBase):
    password: str = Field(..., min_length=8)

class UserUpdate(BaseModel):
    email: EmailStr | None = None
    first_name: str | None = Field(None, min_length=1, max_length=100)
    last_name: str | None = Field(None, min_length=1, max_length=100)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime
    is_active: bool

class UserInDB(UserResponse):
    hashed_password: str
```

### API Routes

```python
# src/my_service/api/routes.py
from fastapi import APIRouter, Depends, HTTPException, status
from uuid import UUID

from ..models.user import UserCreate, UserUpdate, UserResponse
from ..services.user_service import UserService
from ..api.dependencies import get_user_service, get_current_user

router = APIRouter(prefix="/users", tags=["users"])

@router.get("", response_model=list[UserResponse])
async def get_users(
    skip: int = 0,
    limit: int = 100,
    service: UserService = Depends(get_user_service),
) -> list[UserResponse]:
    """Get all users with pagination"""
    return await service.get_all(skip=skip, limit=limit)

@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: UUID,
    service: UserService = Depends(get_user_service),
) -> UserResponse:
    """Get user by ID"""
    user = await service.get_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    return user

@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user: UserCreate,
    service: UserService = Depends(get_user_service),
) -> UserResponse:
    """Create new user"""
    return await service.create(user)

@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: UUID,
    user: UserUpdate,
    service: UserService = Depends(get_user_service),
    current_user: UserResponse = Depends(get_current_user),
) -> UserResponse:
    """Update user"""
    updated = await service.update(user_id, user)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    return updated

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: UUID,
    service: UserService = Depends(get_user_service),
    current_user: UserResponse = Depends(get_current_user),
) -> None:
    """Delete user"""
    await service.delete(user_id)
```

### Service Layer

```python
# src/my_service/services/user_service.py
from uuid import UUID
from typing import Optional

from ..models.user import UserCreate, UserUpdate, UserResponse
from ..repositories.user_repository import UserRepository
from ..utils.security import hash_password

class UserService:
    def __init__(self, repository: UserRepository):
        self.repository = repository

    async def get_all(self, skip: int = 0, limit: int = 100) -> list[UserResponse]:
        users = await self.repository.find_all(skip=skip, limit=limit)
        return [UserResponse.model_validate(user) for user in users]

    async def get_by_id(self, user_id: UUID) -> Optional[UserResponse]:
        user = await self.repository.find_by_id(user_id)
        return UserResponse.model_validate(user) if user else None

    async def create(self, data: UserCreate) -> UserResponse:
        # Check if email exists
        existing = await self.repository.find_by_email(data.email)
        if existing:
            raise ValueError("Email already registered")

        # Hash password
        hashed_password = hash_password(data.password)

        # Create user
        user = await self.repository.create({
            **data.model_dump(exclude={"password"}),
            "hashed_password": hashed_password,
        })

        return UserResponse.model_validate(user)

    async def update(self, user_id: UUID, data: UserUpdate) -> Optional[UserResponse]:
        user = await self.repository.update(user_id, data.model_dump(exclude_unset=True))
        return UserResponse.model_validate(user) if user else None

    async def delete(self, user_id: UUID) -> None:
        await self.repository.delete(user_id)
```

## Database with SQLAlchemy 2.0

### Models

```python
# src/my_service/db/models.py
from sqlalchemy import String, Boolean, DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from uuid import UUID, uuid4
from datetime import datetime

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    hashed_password: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
```

### Repository Pattern

```python
# src/my_service/repositories/user_repository.py
from typing import Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db.models import User

class UserRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def find_all(self, skip: int = 0, limit: int = 100) -> list[User]:
        result = await self.session.execute(
            select(User).offset(skip).limit(limit)
        )
        return list(result.scalars().all())

    async def find_by_id(self, user_id: UUID) -> Optional[User]:
        return await self.session.get(User, user_id)

    async def find_by_email(self, email: str) -> Optional[User]:
        result = await self.session.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()

    async def create(self, data: dict) -> User:
        user = User(**data)
        self.session.add(user)
        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def update(self, user_id: UUID, data: dict) -> Optional[User]:
        user = await self.find_by_id(user_id)
        if not user:
            return None

        for key, value in data.items():
            setattr(user, key, value)

        await self.session.commit()
        await self.session.refresh(user)
        return user

    async def delete(self, user_id: UUID) -> None:
        user = await self.find_by_id(user_id)
        if user:
            await self.session.delete(user)
            await self.session.commit()
```

## Testing

### Pytest Configuration

```python
# tests/conftest.py
import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from httpx import AsyncClient

from src.my_service.main import app
from src.my_service.db.models import Base

@pytest.fixture(scope="session")
def anyio_backend():
    return "asyncio"

@pytest_asyncio.fixture
async def db_engine():
    engine = create_async_engine(
        "postgresql+asyncpg://test:test@localhost/test_db",
        echo=True,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()

@pytest_asyncio.fixture
async def db_session(db_engine):
    async_session = async_sessionmaker(
        db_engine, class_=AsyncSession, expire_on_commit=False
    )

    async with async_session() as session:
        yield session

@pytest_asyncio.fixture
async def client():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac
```

### Unit Tests

```python
# tests/unit/test_user_service.py
import pytest
from uuid import uuid4

from src.my_service.services.user_service import UserService
from src.my_service.models.user import UserCreate

@pytest.mark.asyncio
async def test_create_user(db_session):
    repository = UserRepository(db_session)
    service = UserService(repository)

    user_data = UserCreate(
        email="test@example.com",
        first_name="John",
        last_name="Doe",
        password="password123",
    )

    user = await service.create(user_data)

    assert user.email == "test@example.com"
    assert user.first_name == "John"
    assert user.id is not None

@pytest.mark.asyncio
async def test_get_user_by_id(db_session):
    repository = UserRepository(db_session)
    service = UserService(repository)

    # Create user
    user_data = UserCreate(
        email="test@example.com",
        first_name="John",
        last_name="Doe",
        password="password123",
    )
    created_user = await service.create(user_data)

    # Get user
    user = await service.get_by_id(created_user.id)

    assert user is not None
    assert user.id == created_user.id
```

### Integration Tests

```python
# tests/integration/test_api.py
import pytest

@pytest.mark.asyncio
async def test_create_user_endpoint(client):
    response = await client.post(
        "/api/v1/users",
        json={
            "email": "newuser@example.com",
            "first_name": "Jane",
            "last_name": "Smith",
            "password": "password123",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert "id" in data

@pytest.mark.asyncio
async def test_get_users_endpoint(client):
    response = await client.get("/api/v1/users")

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
```

## Best Practices Checklist

- [ ] Use Python 3.11+ features
- [ ] Use type hints everywhere
- [ ] Follow PEP 8 style guide (enforced by Black/Ruff)
- [ ] Use Pydantic for data validation
- [ ] Implement async/await for I/O operations
- [ ] Use dependency injection
- [ ] Write comprehensive tests
- [ ] Use logging instead of print()
- [ ] Handle errors gracefully
- [ ] Document with docstrings
- [ ] Use virtual environments
- [ ] Pin dependencies with exact versions
- [ ] Use environment variables for config
- [ ] Implement health checks
- [ ] Add metrics and monitoring

## Related Documentation

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [PostgreSQL Guide](../databases/postgresql-guide)
- [Docker Best Practices](../docker/image-guidelines)
- [Testing Guidelines](../testing/overview)
