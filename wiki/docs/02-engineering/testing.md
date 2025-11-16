---
title: Testing Guidelines
description: Enterprise standards for Test-Driven Development and testing practices
sidebar_position: 1
category: Testing
tags:
  - testing
  - tdd
  - unit-tests
  - integration-tests
  - e2e
  - best-practices
---

# Testing Guidelines

Enterprise standards for Test-Driven Development (TDD), unit testing, integration testing, and end-to-end testing across all technology stacks.

## Testing Philosophy

**Test Coverage Minimum**: 80% for critical paths
**Test-Driven Development**: Required for all new features
**Continuous Testing**: All tests run on every PR

### Testing Pyramid

```
           /\
          /  \         E2E Tests (Few)
         /    \        - Slow, expensive
        /------\       - Full system tests
       /        \
      /          \     Integration Tests (Some)
     /            \    - Medium speed
    /--------------\   - API/DB tests
   /                \
  /                  \ Unit Tests (Many)
 /____________________\ - Fast, cheap
                        - Pure logic tests
```

## Test Types

### 1. Unit Tests

**Purpose**: Test individual functions/methods in isolation
**Speed**: Very fast (< 1ms each)
**Coverage Goal**: 80%+ for business logic

#### JavaScript/TypeScript (Jest/Vitest)

```typescript
// src/services/userService.test.ts
import { describe, it, expect, beforeEach, vi } from "vitest";
import { UserService } from "./userService";
import { UserRepository } from "../repositories/userRepository";

describe("UserService", () => {
  let userService: UserService;
  let mockRepository: jest.Mocked<UserRepository>;

  beforeEach(() => {
    mockRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    } as any;

    userService = new UserService(mockRepository);
  });

  describe("createUser", () => {
    it("should create a user successfully", async () => {
      const userData = {
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
      };

      const expectedUser = {
        id: "123",
        ...userData,
        createdAt: new Date(),
      };

      mockRepository.findByEmail.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue(expectedUser);

      const result = await userService.createUser(userData);

      expect(mockRepository.findByEmail).toHaveBeenCalledWith(userData.email);
      expect(mockRepository.create).toHaveBeenCalledWith(userData);
      expect(result).toEqual(expectedUser);
    });

    it("should throw error if email already exists", async () => {
      const userData = {
        email: "existing@example.com",
        firstName: "Jane",
        lastName: "Smith",
      };

      mockRepository.findByEmail.mockResolvedValue({
        id: "456",
        email: userData.email,
      } as any);

      await expect(userService.createUser(userData)).rejects.toThrow(
        "Email already exists"
      );

      expect(mockRepository.create).not.toHaveBeenCalled();
    });
  });

  describe("getUserById", () => {
    it("should return user when found", async () => {
      const userId = "123";
      const expectedUser = {
        id: userId,
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
      };

      mockRepository.findById.mockResolvedValue(expectedUser);

      const result = await userService.getUserById(userId);

      expect(mockRepository.findById).toHaveBeenCalledWith(userId);
      expect(result).toEqual(expectedUser);
    });

    it("should return null when user not found", async () => {
      mockRepository.findById.mockResolvedValue(null);

      const result = await userService.getUserById("999");

      expect(result).toBeNull();
    });
  });
});
```

#### Python (Pytest)

```python
# tests/unit/test_user_service.py
import pytest
from unittest.mock import Mock, AsyncMock
from src.services.user_service import UserService
from src.models.user import UserCreate, User

@pytest.fixture
def mock_repository():
    repo = Mock()
    repo.find_by_id = AsyncMock()
    repo.find_by_email = AsyncMock()
    repo.create = AsyncMock()
    repo.update = AsyncMock()
    repo.delete = AsyncMock()
    return repo

@pytest.fixture
def user_service(mock_repository):
    return UserService(mock_repository)

class TestUserService:
    @pytest.mark.asyncio
    async def test_create_user_success(self, user_service, mock_repository):
        # Arrange
        user_data = UserCreate(
            email="test@example.com",
            first_name="John",
            last_name="Doe",
            password="password123"
        )

        expected_user = User(
            id="123",
            email=user_data.email,
            first_name=user_data.first_name,
            last_name=user_data.last_name,
        )

        mock_repository.find_by_email.return_value = None
        mock_repository.create.return_value = expected_user

        # Act
        result = await user_service.create(user_data)

        # Assert
        mock_repository.find_by_email.assert_called_once_with(user_data.email)
        mock_repository.create.assert_called_once()
        assert result.email == user_data.email

    @pytest.mark.asyncio
    async def test_create_user_email_exists(self, user_service, mock_repository):
        # Arrange
        user_data = UserCreate(
            email="existing@example.com",
            first_name="Jane",
            last_name="Smith",
            password="password123"
        )

        mock_repository.find_by_email.return_value = User(
            id="456",
            email=user_data.email,
        )

        # Act & Assert
        with pytest.raises(ValueError, match="Email already exists"):
            await user_service.create(user_data)

        mock_repository.create.assert_not_called()
```

#### Java (JUnit 5)

```java
// src/test/java/com/enterprise/myservice/service/UserServiceTest.java
package com.enterprise.myservice.service;

import com.enterprise.myservice.model.dto.UserRequest;
import com.enterprise.myservice.model.dto.UserResponse;
import com.enterprise.myservice.model.entity.User;
import com.enterprise.myservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository);
    }

    @Test
    void createUser_Success() {
        // Arrange
        UserRequest request = new UserRequest(
            "test@example.com",
            "John",
            "Doe"
        );

        User user = User.builder()
            .id(UUID.randomUUID())
            .email(request.email())
            .firstName(request.firstName())
            .lastName(request.lastName())
            .build();

        when(userRepository.existsByEmail(request.email())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenReturn(user);

        // Act
        UserResponse result = userService.createUser(request);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.email()).isEqualTo(request.email());
        verify(userRepository).existsByEmail(request.email());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void createUser_EmailExists_ThrowsException() {
        // Arrange
        UserRequest request = new UserRequest(
            "existing@example.com",
            "Jane",
            "Smith"
        );

        when(userRepository.existsByEmail(request.email())).thenReturn(true);

        // Act & Assert
        assertThatThrownBy(() -> userService.createUser(request))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessage("User with email already exists");

        verify(userRepository, never()).save(any(User.class));
    }
}
```

### 2. Integration Tests

**Purpose**: Test interactions between components
**Speed**: Medium (100ms - 5s each)
**Scope**: API endpoints, database operations, external services

#### API Integration Tests (Node.js)

```typescript
// tests/integration/users.test.ts
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { app } from "../../src/app";
import { db } from "../../src/db";

describe("User API Integration Tests", () => {
  beforeAll(async () => {
    await db.connect();
  });

  afterAll(async () => {
    await db.disconnect();
  });

  beforeEach(async () => {
    await db.clear(); // Clean database before each test
  });

  describe("POST /api/v1/users", () => {
    it("should create a new user", async () => {
      const userData = {
        email: "newuser@example.com",
        firstName: "John",
        lastName: "Doe",
      };

      const response = await request(app)
        .post("/api/v1/users")
        .send(userData)
        .expect(201);

      expect(response.body).toMatchObject({
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
      });
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
    });

    it("should return 400 for invalid email", async () => {
      const userData = {
        email: "invalid-email",
        firstName: "John",
        lastName: "Doe",
      };

      const response = await request(app)
        .post("/api/v1/users")
        .send(userData)
        .expect(400);

      expect(response.body.error).toBeDefined();
    });

    it("should return 409 for duplicate email", async () => {
      const userData = {
        email: "duplicate@example.com",
        firstName: "John",
        lastName: "Doe",
      };

      // Create first user
      await request(app).post("/api/v1/users").send(userData);

      // Try to create duplicate
      const response = await request(app)
        .post("/api/v1/users")
        .send(userData)
        .expect(409);

      expect(response.body.error).toContain("already exists");
    });
  });

  describe("GET /api/v1/users/:id", () => {
    it("should return user by id", async () => {
      // Create user first
      const createResponse = await request(app).post("/api/v1/users").send({
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
      });

      const userId = createResponse.body.id;

      // Get user
      const response = await request(app)
        .get(`/api/v1/users/${userId}`)
        .expect(200);

      expect(response.body.id).toBe(userId);
      expect(response.body.email).toBe("test@example.com");
    });

    it("should return 404 for non-existent user", async () => {
      const fakeId = "123e4567-e89b-12d3-a456-426614174000";

      await request(app).get(`/api/v1/users/${fakeId}`).expect(404);
    });
  });
});
```

#### Database Integration Tests (Python)

```python
# tests/integration/test_user_repository.py
import pytest
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from src.db.models import Base, User
from src.repositories.user_repository import UserRepository

@pytest.fixture(scope="function")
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

@pytest.fixture
async def db_session(db_engine):
    async_session = sessionmaker(
        db_engine, class_=AsyncSession, expire_on_commit=False
    )

    async with async_session() as session:
        yield session

@pytest.fixture
def user_repository(db_session):
    return UserRepository(db_session)

@pytest.mark.asyncio
async def test_create_and_find_user(user_repository):
    # Create user
    user_data = {
        "email": "test@example.com",
        "first_name": "John",
        "last_name": "Doe",
        "hashed_password": "hashed_password",
    }

    created_user = await user_repository.create(user_data)

    assert created_user.id is not None
    assert created_user.email == user_data["email"]

    # Find user
    found_user = await user_repository.find_by_id(created_user.id)

    assert found_user is not None
    assert found_user.id == created_user.id
    assert found_user.email == created_user.email

@pytest.mark.asyncio
async def test_find_by_email(user_repository):
    user_data = {
        "email": "findme@example.com",
        "first_name": "Jane",
        "last_name": "Smith",
        "hashed_password": "hashed_password",
    }

    await user_repository.create(user_data)

    found_user = await user_repository.find_by_email("findme@example.com")

    assert found_user is not None
    assert found_user.email == "findme@example.com"
```

### 3. End-to-End (E2E) Tests

**Purpose**: Test complete user flows
**Speed**: Slow (5s - 30s each)
**Scope**: Full application with browser automation

#### Playwright (TypeScript)

```typescript
// tests/e2e/user-registration.spec.ts
import { test, expect } from "@playwright/test";

test.describe("User Registration Flow", () => {
  test("should register new user successfully", async ({ page }) => {
    // Navigate to registration page
    await page.goto("http://localhost:3000/register");

    // Fill form
    await page.fill('input[name="email"]', "newuser@example.com");
    await page.fill('input[name="firstName"]', "John");
    await page.fill('input[name="lastName"]', "Doe");
    await page.fill('input[name="password"]', "SecurePass123!");
    await page.fill('input[name="confirmPassword"]', "SecurePass123!");

    // Submit form
    await page.click('button[type="submit"]');

    // Wait for success message
    await expect(page.locator(".success-message")).toBeVisible();
    await expect(page.locator(".success-message")).toContainText(
      "Registration successful"
    );

    // Should redirect to dashboard
    await page.waitForURL("http://localhost:3000/dashboard");
    await expect(page.locator("h1")).toContainText("Dashboard");
  });

  test("should show validation errors for invalid data", async ({ page }) => {
    await page.goto("http://localhost:3000/register");

    // Submit empty form
    await page.click('button[type="submit"]');

    // Check for validation errors
    await expect(page.locator(".error-email")).toBeVisible();
    await expect(page.locator(".error-email")).toContainText(
      "Email is required"
    );

    await expect(page.locator(".error-password")).toBeVisible();
    await expect(page.locator(".error-password")).toContainText(
      "Password is required"
    );
  });

  test("should show error for existing email", async ({ page }) => {
    await page.goto("http://localhost:3000/register");

    // Fill with existing email
    await page.fill('input[name="email"]', "existing@example.com");
    await page.fill('input[name="firstName"]', "Jane");
    await page.fill('input[name="lastName"]', "Smith");
    await page.fill('input[name="password"]', "SecurePass123!");
    await page.fill('input[name="confirmPassword"]', "SecurePass123!");

    await page.click('button[type="submit"]');

    // Check for error message
    await expect(page.locator(".error-message")).toBeVisible();
    await expect(page.locator(".error-message")).toContainText(
      "Email already registered"
    );
  });
});
```

## Test-Driven Development (TDD)

### Red-Green-Refactor Cycle

```
1. RED: Write failing test
2. GREEN: Write minimal code to pass
3. REFACTOR: Improve code quality
```

#### Example TDD Flow

```typescript
// Step 1: RED - Write failing test
describe("calculateDiscount", () => {
  it("should apply 10% discount for orders over $100", () => {
    const result = calculateDiscount(150, "STANDARD");
    expect(result).toBe(135); // 150 - 15
  });
});

// Step 2: GREEN - Minimal implementation
function calculateDiscount(amount: number, tier: string): number {
  if (amount > 100 && tier === "STANDARD") {
    return amount * 0.9;
  }
  return amount;
}

// Step 3: REFACTOR - Improve implementation
const DISCOUNT_RATES = {
  STANDARD: { threshold: 100, rate: 0.1 },
  PREMIUM: { threshold: 50, rate: 0.15 },
  VIP: { threshold: 0, rate: 0.2 },
};

function calculateDiscount(amount: number, tier: string): number {
  const discount = DISCOUNT_RATES[tier];
  if (!discount) return amount;

  if (amount > discount.threshold) {
    return amount * (1 - discount.rate);
  }
  return amount;
}

// Add more tests
it("should apply 15% discount for premium users", () => {
  expect(calculateDiscount(100, "PREMIUM")).toBe(85);
});

it("should apply 20% discount for VIP users", () => {
  expect(calculateDiscount(50, "VIP")).toBe(40);
});
```

## Testing Best Practices

### 1. Test Naming

```typescript
// ❌ Bad: Vague test names
it("works", () => {
  /* ... */
});
it("test user", () => {
  /* ... */
});

// ✅ Good: Descriptive test names
it("should create user with valid email", () => {
  /* ... */
});
it("should return 404 when user not found", () => {
  /* ... */
});
it("should throw ValidationError for invalid input", () => {
  /* ... */
});
```

### 2. Arrange-Act-Assert (AAA) Pattern

```typescript
it("should update user successfully", async () => {
  // Arrange
  const userId = "123";
  const updateData = { firstName: "Updated" };
  mockRepository.findById.mockResolvedValue(existingUser);
  mockRepository.update.mockResolvedValue(updatedUser);

  // Act
  const result = await userService.updateUser(userId, updateData);

  // Assert
  expect(mockRepository.findById).toHaveBeenCalledWith(userId);
  expect(mockRepository.update).toHaveBeenCalledWith(userId, updateData);
  expect(result.firstName).toBe("Updated");
});
```

### 3. Test Independence

```typescript
// ❌ Bad: Tests depend on each other
let userId;

it("should create user", async () => {
  const user = await createUser(data);
  userId = user.id; // Storing state
});

it("should get user", async () => {
  const user = await getUser(userId); // Depends on previous test
  expect(user).toBeDefined();
});

// ✅ Good: Independent tests
it("should create user", async () => {
  const user = await createUser(data);
  expect(user.id).toBeDefined();
});

it("should get user", async () => {
  const createdUser = await createUser(data); // Create own data
  const user = await getUser(createdUser.id);
  expect(user).toBeDefined();
});
```

### 4. Mock External Dependencies

```typescript
// ❌ Bad: Testing real external services
it("should send email", async () => {
  await emailService.send("user@example.com", "Subject", "Body");
  // Depends on real email service
});

// ✅ Good: Mock external services
it("should send email", async () => {
  const mockEmailService = {
    send: vi.fn().mockResolvedValue({ success: true }),
  };

  await emailService.send("user@example.com", "Subject", "Body");

  expect(mockEmailService.send).toHaveBeenCalledWith(
    "user@example.com",
    "Subject",
    "Body"
  );
});
```

## Code Coverage

### Configuration

```json
// package.json
{
  "scripts": {
    "test": "vitest",
    "test:coverage": "vitest run --coverage"
  },
  "vitest": {
    "coverage": {
      "provider": "v8",
      "reporter": ["text", "json", "html"],
      "exclude": ["**/*.test.ts", "**/*.spec.ts", "**/node_modules/**"],
      "thresholds": {
        "lines": 80,
        "functions": 80,
        "branches": 80,
        "statements": 80
      }
    }
  }
}
```

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: test
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm run test:unit

      - name: Run integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/test_db
          REDIS_URL: redis://localhost:6379

      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          file: ./coverage/coverage-final.json
```

## Best Practices Checklist

- [ ] Write tests before code (TDD)
- [ ] Aim for 80%+ code coverage
- [ ] Use descriptive test names
- [ ] Follow AAA pattern (Arrange-Act-Assert)
- [ ] Keep tests independent
- [ ] Mock external dependencies
- [ ] Test edge cases and error conditions
- [ ] Run tests in CI/CD pipeline
- [ ] Use test fixtures for common setup
- [ ] Avoid testing implementation details
- [ ] Test behavior, not methods
- [ ] Keep tests fast (< 5s for unit tests)
- [ ] Use integration tests for DB/API
- [ ] Use E2E tests sparingly
- [ ] Review test code in PRs

## Related Documentation

- [Node.js Guidelines](../languages-frameworks/nodejs-guidelines)
- [Python Guidelines](../languages-frameworks/python-guidelines)
- [React Guidelines](../frontend/react-guidelines)
- [Java Guidelines](../engineering/java-guidelines)
- [CI/CD Best Practices](../cicd/pipeline-best-practices)
