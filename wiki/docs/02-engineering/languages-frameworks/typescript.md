---
title: TypeScript Development Guidelines
description: Enterprise standards for TypeScript 5.x development
sidebar_position: 3
category: Languages & Frameworks
tags:
  - typescript
  - javascript
  - type-safety
  - best-practices
---

# TypeScript Development Guidelines

Enterprise standards for TypeScript 5.x development across all Node.js and frontend projects.

## TypeScript Version Standard

**Current Version**: TypeScript 5.x
**Minimum Version**: TypeScript 5.0
**Recommended**: Latest stable 5.x release

### Why TypeScript 5.x?

- Decorators (Stage 3)
- Const type parameters
- Multiple config file extends
- `satisfies` operator
- Improved type inference
- Better performance
- Enhanced IDE support

## When TypeScript is Required

### Mandatory For:

✅ **All New Node.js Projects**: Backend services, APIs, microservices
✅ **All Frontend Applications**: React, Vue, Angular projects
✅ **Shared Libraries**: NPM packages used across projects
✅ **Infrastructure Code**: CDK, Pulumi, build scripts

### Optional But Recommended:

⚡ **Build Scripts**: Webpack, Rollup configuration
⚡ **Test Files**: Jest, Vitest, Playwright tests
⚡ **Configuration Files**: Complex config generation

## TypeScript Configuration

### Strict Configuration (tsconfig.json)

```json
{
  "compilerOptions": {
    // Type Checking
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,

    // Additional Checks
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,

    // Module Resolution
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "forceConsistentCasingInFileNames": true,

    // Emit
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "removeComments": true,
    "importHelpers": true,

    // Interop Constraints
    "isolatedModules": true,
    "verbatimModuleSyntax": true,

    // Skip Checking
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.spec.ts", "**/*.test.ts"]
}
```

### Backend Node.js Configuration

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "types": ["node"],
    "outDir": "./dist",
    "rootDir": "./src"
  }
}
```

### Frontend React Configuration

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "types": ["vite/client"],
    "noEmit": true
  }
}
```

## Type System Best Practices

### 1. Use Type Inference When Possible

```typescript
// ❌ Avoid: Redundant type annotations
const name: string = "John";
const age: number = 30;
const isActive: boolean = true;

// ✅ Prefer: Let TypeScript infer
const name = "John";
const age = 30;
const isActive = true;
```

### 2. Define Explicit Return Types for Functions

```typescript
// ❌ Avoid: Implicit return types
function getUser(id: string) {
  return db.users.findById(id);
}

// ✅ Prefer: Explicit return types
function getUser(id: string): Promise<User | null> {
  return db.users.findById(id);
}
```

### 3. Use Union Types Over Enums

```typescript
// ❌ Avoid: Enums (add runtime cost)
enum Status {
  Active = "ACTIVE",
  Inactive = "INACTIVE",
  Pending = "PENDING",
}

// ✅ Prefer: Union types (zero runtime cost)
type Status = "ACTIVE" | "INACTIVE" | "PENDING";

// Or with const assertion for objects
const Status = {
  Active: "ACTIVE",
  Inactive: "INACTIVE",
  Pending: "PENDING",
} as const;

type Status = (typeof Status)[keyof typeof Status];
```

### 4. Use `unknown` Instead of `any`

```typescript
// ❌ Avoid: any (disables type checking)
function processData(data: any) {
  return data.value.toString();
}

// ✅ Prefer: unknown (requires type narrowing)
function processData(data: unknown): string {
  if (typeof data === "object" && data !== null && "value" in data) {
    const value = (data as { value: unknown }).value;
    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }
  }
  throw new Error("Invalid data format");
}
```

### 5. Leverage Type Guards

```typescript
// Type guard functions
function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "email" in value
  );
}

// Usage
function processValue(value: unknown) {
  if (isString(value)) {
    console.log(value.toUpperCase()); // TypeScript knows it's a string
  } else if (isUser(value)) {
    console.log(value.email); // TypeScript knows it's a User
  }
}
```

### 6. Use Discriminated Unions

```typescript
// Define discriminated union
type ApiResponse<T> =
  | { status: "success"; data: T }
  | { status: "error"; error: string }
  | { status: "loading" };

// Type-safe handling
function handleResponse<T>(response: ApiResponse<T>) {
  switch (response.status) {
    case "success":
      console.log(response.data); // TypeScript knows data exists
      break;
    case "error":
      console.error(response.error); // TypeScript knows error exists
      break;
    case "loading":
      console.log("Loading..."); // No data or error
      break;
  }
}
```

### 7. Use `satisfies` for Type Validation

```typescript
// TypeScript 5.x feature
type Config = {
  host: string;
  port: number;
  features: {
    auth: boolean;
    logging: boolean;
  };
};

// Ensures object satisfies Config while maintaining specific types
const config = {
  host: "localhost",
  port: 3000,
  features: {
    auth: true,
    logging: false,
  },
} satisfies Config;

// TypeScript knows port is number (not just Config['port'])
const portPlusOne = config.port + 1;
```

## Advanced Type Patterns

### Utility Types

```typescript
// Pick specific properties
type UserPreview = Pick<User, "id" | "name" | "email">;

// Omit specific properties
type UserWithoutPassword = Omit<User, "password" | "salt">;

// Make all properties optional
type PartialUser = Partial<User>;

// Make all properties required
type RequiredUser = Required<User>;

// Make all properties readonly
type ReadonlyUser = Readonly<User>;

// Extract from union
type SuccessStatus = Extract<Status, "success" | "complete">;

// Exclude from union
type ErrorStatus = Exclude<Status, "success">;

// Non-nullable
type NonNullableString = NonNullable<string | null | undefined>;

// Return type of function
type UserServiceReturnType = ReturnType<typeof getUserService>;

// Parameters of function
type CreateUserParams = Parameters<typeof createUser>;
```

### Custom Utility Types

```typescript
// Deep Partial
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Deep Readonly
type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

// Required Properties
type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Pick<
  T,
  Exclude<keyof T, Keys>
> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & Partial<Pick<T, Exclude<Keys, K>>>;
  }[Keys];

// Mutable (opposite of Readonly)
type Mutable<T> = {
  -readonly [P in keyof T]: T[P];
};
```

### Generic Constraints

```typescript
// Basic constraint
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

// Multiple constraints
interface HasId {
  id: string;
}

interface HasTimestamp {
  createdAt: Date;
  updatedAt: Date;
}

function updateEntity<T extends HasId & HasTimestamp>(
  entity: T,
  updates: Partial<Omit<T, "id" | "createdAt" | "updatedAt">>
): T {
  return {
    ...entity,
    ...updates,
    updatedAt: new Date(),
  };
}
```

### Template Literal Types

```typescript
// HTTP methods
type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
type Endpoint = `/api/${string}`;
type ApiRoute = `${HttpMethod} ${Endpoint}`;

// Valid: "GET /api/users", "POST /api/auth"
const route: ApiRoute = "GET /api/users";

// Event handlers
type EventName = "click" | "focus" | "blur";
type EventHandler = `on${Capitalize<EventName>}`;

// Valid: "onClick", "onFocus", "onBlur"
const handler: EventHandler = "onClick";
```

## Domain Modeling

### Entity Pattern

```typescript
// Base entity
interface Entity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

// Domain entity
interface User extends Entity {
  email: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  roles: Role[];
}

type UserStatus = "active" | "inactive" | "suspended";
type Role = "admin" | "user" | "guest";

// Value object
interface Email {
  readonly value: string;
  readonly domain: string;
}

function createEmail(email: string): Email {
  const [, domain] = email.split("@");
  return { value: email, domain };
}
```

### Repository Pattern

```typescript
interface Repository<T extends Entity> {
  findById(id: string): Promise<T | null>;
  findAll(options?: QueryOptions): Promise<T[]>;
  create(data: Omit<T, keyof Entity>): Promise<T>;
  update(id: string, data: Partial<Omit<T, keyof Entity>>): Promise<T>;
  delete(id: string): Promise<void>;
}

interface QueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

class UserRepository implements Repository<User> {
  async findById(id: string): Promise<User | null> {
    // Implementation
  }

  // ... other methods
}
```

### Service Pattern

```typescript
interface Service<T extends Entity> {
  get(id: string): Promise<T>;
  list(options?: QueryOptions): Promise<T[]>;
  create(data: CreateDto<T>): Promise<T>;
  update(id: string, data: UpdateDto<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

type CreateDto<T extends Entity> = Omit<T, keyof Entity>;
type UpdateDto<T extends Entity> = Partial<Omit<T, keyof Entity>>;

class UserService implements Service<User> {
  constructor(private readonly repository: UserRepository) {}

  async get(id: string): Promise<User> {
    const user = await this.repository.findById(id);
    if (!user) {
      throw new Error("User not found");
    }
    return user;
  }

  // ... other methods
}
```

## Error Handling

### Type-Safe Error Handling

```typescript
// Define error types
class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500
  ) {
    super(message);
    this.name = "AppError";
  }
}

class ValidationError extends AppError {
  constructor(message: string, public readonly fields: Record<string, string>) {
    super(message, "VALIDATION_ERROR", 400);
    this.name = "ValidationError";
  }
}

class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} with id ${id} not found`, "NOT_FOUND", 404);
    this.name = "NotFoundError";
  }
}

// Result pattern
type Result<T, E = Error> =
  | { success: true; value: T }
  | { success: false; error: E };

function divide(a: number, b: number): Result<number> {
  if (b === 0) {
    return { success: false, error: new Error("Division by zero") };
  }
  return { success: true, value: a / b };
}

// Usage
const result = divide(10, 2);
if (result.success) {
  console.log(result.value);
} else {
  console.error(result.error);
}
```

## Async Patterns

### Async Utility Types

```typescript
// Unwrap Promise type
type Awaited<T> = T extends Promise<infer U> ? U : T;

// Example
type UserPromise = Promise<User>;
type UnwrappedUser = Awaited<UserPromise>; // User

// Async function type
type AsyncFunction<T = void> = () => Promise<T>;

// Type-safe async retry
async function retry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}
```

## Decorator Support (TypeScript 5.x)

### Class Decorators

```typescript
function sealed(constructor: Function) {
  Object.seal(constructor);
  Object.seal(constructor.prototype);
}

@sealed
class BugReport {
  type = "report";
  title: string;

  constructor(title: string) {
    this.title = title;
  }
}
```

### Method Decorators

```typescript
function log(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;

  descriptor.value = async function (...args: any[]) {
    console.log(`Calling ${propertyKey} with:`, args);
    const result = await originalMethod.apply(this, args);
    console.log(`${propertyKey} returned:`, result);
    return result;
  };

  return descriptor;
}

class UserService {
  @log
  async getUser(id: string): Promise<User> {
    // Implementation
  }
}
```

## Testing with TypeScript

### Type-Safe Mocks

```typescript
// Mock type helper
type MockedFunction<T extends (...args: any[]) => any> = jest.MockedFunction<T>;

type MockedObject<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? MockedFunction<T[K]>
    : T[K];
};

// Usage
const mockUserRepository: MockedObject<UserRepository> = {
  findById: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

// Type-safe mock setup
mockUserRepository.findById.mockResolvedValue({
  id: "123",
  email: "test@example.com",
  // ... other required User properties
});
```

### Test Builders

```typescript
// Builder pattern for test data
class UserBuilder {
  private user: Partial<User> = {
    id: "123",
    email: "test@example.com",
    firstName: "John",
    lastName: "Doe",
    status: "active",
    roles: ["user"],
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 1,
  };

  withEmail(email: string): this {
    this.user.email = email;
    return this;
  }

  withStatus(status: UserStatus): this {
    this.user.status = status;
    return this;
  }

  withRoles(roles: Role[]): this {
    this.user.roles = roles;
    return this;
  }

  build(): User {
    return this.user as User;
  }
}

// Usage in tests
const testUser = new UserBuilder()
  .withEmail("admin@example.com")
  .withRoles(["admin"])
  .build();
```

## Performance Considerations

### 1. Avoid Excessive Type Computations

```typescript
// ❌ Avoid: Complex recursive types
type DeepFlatten<T> = T extends Array<infer U>
  ? DeepFlatten<U>
  : T extends object
  ? { [K in keyof T]: DeepFlatten<T[K]> }
  : T;

// ✅ Prefer: Simpler alternatives or limit recursion depth
type Flatten<T> = T extends Array<infer U> ? U : T;
```

### 2. Use Type Aliases for Complex Types

```typescript
// ❌ Avoid: Inline complex types
function processUsers(
  users: Array<{
    id: string;
    email: string;
    profile: { name: string; age: number };
  }>
) {
  // ...
}

// ✅ Prefer: Named type aliases
type UserProfile = {
  name: string;
  age: number;
};

type UserWithProfile = {
  id: string;
  email: string;
  profile: UserProfile;
};

function processUsers(users: UserWithProfile[]) {
  // ...
}
```

### 3. Enable `skipLibCheck`

```json
{
  "compilerOptions": {
    "skipLibCheck": true // Skip type checking of declaration files
  }
}
```

## Migration Strategy

### Incremental Adoption

```typescript
// 1. Start with .ts files for new code
// 2. Add @ts-check to existing .js files
// @ts-check

/** @type {string} */
const name = "John";

// 3. Convert .js to .ts file by file
// 4. Enable strict mode incrementally
```

### JSDoc Types (Transition Phase)

```typescript
/**
 * @param {string} id - User ID
 * @param {Object} options - Query options
 * @param {number} options.timeout - Timeout in ms
 * @returns {Promise<User | null>}
 */
async function getUser(id, options) {
  // Implementation
}
```

## Code Quality Tools

### ESLint Configuration

```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking"
  ],
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "project": "./tsconfig.json"
  },
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "@typescript-eslint/no-unused-vars": [
      "error",
      { "argsIgnorePattern": "^_" }
    ],
    "@typescript-eslint/consistent-type-imports": "error"
  }
}
```

### Prettier Configuration

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "arrowParens": "always"
}
```

## Best Practices Checklist

- [ ] Use TypeScript 5.x latest stable
- [ ] Enable strict mode in tsconfig
- [ ] Use explicit return types for functions
- [ ] Prefer union types over enums
- [ ] Use `unknown` instead of `any`
- [ ] Implement type guards for runtime checks
- [ ] Leverage discriminated unions
- [ ] Use utility types (Pick, Omit, Partial, etc.)
- [ ] Define interfaces for data structures
- [ ] Use `satisfies` for type validation
- [ ] Avoid excessive type computations
- [ ] Enable `skipLibCheck` for performance
- [ ] Write type-safe tests
- [ ] Use ESLint with TypeScript rules
- [ ] Document complex types with comments

## Related Documentation

- [Node.js Guidelines](./nodejs-guidelines)
- [React Guidelines](../frontend/react-guidelines)
- [Testing Guidelines](../testing/overview)
- [API Design Standards](../reference/api-design)
