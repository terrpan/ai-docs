---
title: Node.js Development Guidelines
description: Enterprise standards for Node.js 18 LTS development with Express and NestJS
sidebar_position: 2
category: Languages & Frameworks
tags:
  - nodejs
  - express
  - nestjs
  - javascript
  - typescript
  - best-practices
---

# Node.js Development Guidelines

Enterprise standards for Node.js application development using Node.js 18 LTS, Express, and NestJS frameworks.

## Node.js Version Standard

**Current Version**: Node.js 18 LTS (Active)
**Recommended Version**: Node.js 18.x (LTS until April 2025)
**Future**: Node.js 20 LTS (under evaluation for 2024-Q4)

### Why Node.js 18 LTS?

- Native support for ES2022 features
- Improved startup performance
- Built-in fetch API
- Test runner included
- Enhanced security features
- Long-term support until April 2025

## When to Use Node.js

### Good Fit For:

✅ **API Gateways**: Lightweight routing and request orchestration
✅ **Real-time Services**: WebSocket servers, chat applications
✅ **BFF (Backend for Frontend)**: Aggregating backend services for frontend
✅ **Streaming Services**: Data transformation pipelines
✅ **Microservices**: I/O-heavy, event-driven workloads
✅ **Serverless Functions**: AWS Lambda, quick cold starts

### Not Ideal For:

❌ **CPU-Intensive Workloads**: Heavy computation, data processing
❌ **Long-Running Calculations**: Blocking operations
❌ **Memory-Heavy Operations**: Large in-memory datasets

## Framework Selection

### Express - Minimalist Framework

**Use When**: Simple APIs, microservices, need maximum flexibility

**Advantages**:

- Lightweight and fast
- Large ecosystem of middleware
- Minimal abstraction
- Easy to learn

**Example**: API Gateway, simple REST services

### NestJS - Enterprise Framework

**Use When**: Complex applications, need structure, TypeScript-first

**Advantages**:

- Built-in TypeScript support
- Dependency injection
- Modular architecture
- Built-in testing support
- Familiar to Spring/Angular developers

**Example**: Complex business logic services, team collaboration

## Project Structure

### Express Project Layout

```
my-service/
├── package.json
├── tsconfig.json
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── Dockerfile
├── .dockerignore
├── README.md
├── src/
│   ├── index.ts
│   ├── app.ts
│   ├── config/
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   └── env.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── errorHandler.ts
│   │   ├── logger.ts
│   │   └── validation.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── users.ts
│   │   └── health.ts
│   ├── controllers/
│   │   └── userController.ts
│   ├── services/
│   │   └── userService.ts
│   ├── models/
│   │   └── user.ts
│   ├── repositories/
│   │   └── userRepository.ts
│   ├── types/
│   │   └── express.d.ts
│   └── utils/
│       ├── logger.ts
│       └── validation.ts
├── tests/
│   ├── unit/
│   │   └── services/
│   │       └── userService.test.ts
│   ├── integration/
│   │   └── routes/
│   │       └── users.test.ts
│   └── setup.ts
└── dist/
```

### NestJS Project Layout

```
my-service/
├── package.json
├── tsconfig.json
├── nest-cli.json
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── Dockerfile
├── README.md
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── app.controller.ts
│   ├── app.service.ts
│   ├── config/
│   │   ├── configuration.ts
│   │   └── validation.ts
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── entities/
│   │   │   └── user.entity.ts
│   │   ├── dto/
│   │   │   ├── create-user.dto.ts
│   │   │   └── update-user.dto.ts
│   │   └── users.repository.ts
│   ├── common/
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── guards/
│   │   │   └── auth.guard.ts
│   │   ├── interceptors/
│   │   │   └── logging.interceptor.ts
│   │   ├── pipes/
│   │   │   └── validation.pipe.ts
│   │   └── decorators/
│   │       └── user.decorator.ts
│   └── database/
│       ├── database.module.ts
│       └── migrations/
├── test/
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
└── dist/
```

## Express Best Practices

### Application Setup

```typescript
// src/app.ts
import express, { Application } from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/logger";
import routes from "./routes";
import { config } from "./config/env";

export function createApp(): Application {
  const app = express();

  // Security middleware
  app.use(helmet());
  app.use(
    cors({
      origin: config.CORS_ORIGIN,
      credentials: true,
    })
  );

  // Parsing middleware
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  // Compression
  app.use(compression());

  // Logging
  app.use(requestLogger);

  // Routes
  app.use("/api/v1", routes);

  // Health check
  app.get("/health", (req, res) => {
    res
      .status(200)
      .json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Error handling
  app.use(errorHandler);

  return app;
}
```

```typescript
// src/index.ts
import { createApp } from "./app";
import { config } from "./config/env";
import { logger } from "./utils/logger";

async function bootstrap() {
  try {
    const app = createApp();

    const server = app.listen(config.PORT, () => {
      logger.info(`Server running on port ${config.PORT}`);
      logger.info(`Environment: ${config.NODE_ENV}`);
    });

    // Graceful shutdown
    const shutdown = (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);
      server.close(() => {
        logger.info("Server closed");
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error("Forced shutdown");
        process.exit(1);
      }, 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

bootstrap();
```

### Configuration Management

```typescript
// src/config/env.ts
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  PORT: z.string().transform(Number).default("3000"),
  LOG_LEVEL: z.enum(["error", "warn", "info", "debug"]).default("info"),

  // Database
  DATABASE_URL: z.string(),
  DATABASE_POOL_MIN: z.string().transform(Number).default("2"),
  DATABASE_POOL_MAX: z.string().transform(Number).default("10"),

  // Redis
  REDIS_URL: z.string(),
  REDIS_TTL: z.string().transform(Number).default("3600"),

  // Authentication
  JWT_SECRET: z.string(),
  JWT_EXPIRATION: z.string().default("1h"),

  // CORS
  CORS_ORIGIN: z.string().default("*"),
});

export const config = envSchema.parse(process.env);

export type Config = z.infer<typeof envSchema>;
```

### Controller Pattern

```typescript
// src/controllers/userController.ts
import { Request, Response, NextFunction } from "express";
import { UserService } from "../services/userService";
import { CreateUserDto, UpdateUserDto } from "../models/user";
import { logger } from "../utils/logger";

export class UserController {
  constructor(private readonly userService: UserService) {}

  async getAllUsers(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const users = await this.userService.getAllUsers(page, limit);
      res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  }

  async getUserById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const user = await this.userService.getUserById(id);

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }

  async createUser(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const dto: CreateUserDto = req.body;
      const user = await this.userService.createUser(dto);

      logger.info("User created", { userId: user.id });
      res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  }

  async updateUser(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const dto: UpdateUserDto = req.body;
      const user = await this.userService.updateUser(id, dto);

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  }

  async deleteUser(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      await this.userService.deleteUser(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}
```

### Service Layer

```typescript
// src/services/userService.ts
import { UserRepository } from "../repositories/userRepository";
import { CreateUserDto, UpdateUserDto, User } from "../models/user";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";
import { cacheService } from "./cacheService";

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getAllUsers(
    page: number,
    limit: number
  ): Promise<{ data: User[]; total: number; page: number }> {
    const offset = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.userRepository.findAll(limit, offset),
      this.userRepository.count(),
    ]);

    return { data: users, total, page };
  }

  async getUserById(id: string): Promise<User | null> {
    // Try cache first
    const cached = await cacheService.get<User>(`user:${id}`);
    if (cached) {
      logger.debug("Cache hit for user", { id });
      return cached;
    }

    const user = await this.userRepository.findById(id);

    if (user) {
      await cacheService.set(`user:${id}`, user, 3600);
    }

    return user;
  }

  async createUser(dto: CreateUserDto): Promise<User> {
    // Check if email already exists
    const existing = await this.userRepository.findByEmail(dto.email);
    if (existing) {
      throw new AppError("User with email already exists", 409);
    }

    const user = await this.userRepository.create(dto);
    logger.info("User created", { userId: user.id, email: user.email });

    return user;
  }

  async updateUser(id: string, dto: UpdateUserDto): Promise<User | null> {
    const user = await this.userRepository.update(id, dto);

    if (user) {
      // Invalidate cache
      await cacheService.delete(`user:${id}`);
      logger.info("User updated", { userId: id });
    }

    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await this.userRepository.delete(id);
    await cacheService.delete(`user:${id}`);
    logger.info("User deleted", { userId: id });
  }
}
```

### Error Handling

```typescript
// src/utils/errors.ts
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public isOperational: boolean = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (err instanceof AppError) {
    logger.warn("Application error", {
      message: err.message,
      statusCode: err.statusCode,
      path: req.path,
    });

    res.status(err.statusCode).json({
      error: {
        message: err.message,
        statusCode: err.statusCode,
      },
    });
    return;
  }

  // Unexpected errors
  logger.error("Unexpected error", {
    error: err,
    stack: err.stack,
    path: req.path,
  });

  res.status(500).json({
    error: {
      message: "Internal server error",
      statusCode: 500,
    },
  });
}
```

## NestJS Best Practices

### Main Application

```typescript
// src/main.ts
import { NestFactory } from "@nestjs/core";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log", "debug"],
  });

  // Security
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  });

  // Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: "1",
  });

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    })
  );

  // Global filters
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global interceptors
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle("My Service API")
    .setDescription("API documentation for My Service")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`Application running on: ${await app.getUrl()}`);
}

bootstrap();
```

### Module Structure

```typescript
// src/users/users.module.ts
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";
import { User } from "./entities/user.entity";
import { UsersRepository } from "./users.repository";

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService, UsersRepository],
  exports: [UsersService],
})
export class UsersModule {}
```

### Controller

```typescript
// src/users/users.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { User } from "./entities/user.entity";
import { JwtAuthGuard } from "../common/guards/auth.guard";
import { PaginationDto } from "../common/dto/pagination.dto";

@ApiTags("users")
@Controller({ path: "users", version: "1" })
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: "Get all users" })
  @ApiResponse({ status: 200, description: "Users retrieved successfully" })
  async findAll(@Query() paginationDto: PaginationDto) {
    return this.usersService.findAll(paginationDto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get user by ID" })
  @ApiResponse({ status: 200, description: "User found" })
  @ApiResponse({ status: 404, description: "User not found" })
  async findOne(@Param("id", ParseUUIDPipe) id: string): Promise<User> {
    return this.usersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: "Create new user" })
  @ApiResponse({ status: 201, description: "User created successfully" })
  @ApiResponse({ status: 400, description: "Invalid input" })
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update user" })
  @ApiResponse({ status: 200, description: "User updated successfully" })
  @ApiResponse({ status: 404, description: "User not found" })
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto
  ): Promise<User> {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete user" })
  @ApiResponse({ status: 204, description: "User deleted successfully" })
  @ApiResponse({ status: 404, description: "User not found" })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    return this.usersService.remove(id);
  }
}
```

### Service with Dependency Injection

```typescript
// src/users/users.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { UsersRepository } from "./users.repository";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { User } from "./entities/user.entity";
import { PaginationDto } from "../common/dto/pagination.dto";

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly usersRepository: UsersRepository) {}

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.usersRepository.findAndCount({
      skip,
      take: limit,
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new ConflictException("User with this email already exists");
    }

    const user = this.usersRepository.create(createUserDto);
    const saved = await this.usersRepository.save(user);

    this.logger.log(`User created: ${saved.id}`);
    return saved;
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    Object.assign(user, updateUserDto);
    const updated = await this.usersRepository.save(user);

    this.logger.log(`User updated: ${id}`);
    return updated;
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.usersRepository.remove(user);
    this.logger.log(`User deleted: ${id}`);
  }
}
```

### DTOs with Validation

```typescript
// src/users/dto/create-user.dto.ts
import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
} from "class-validator";

export class CreateUserDto {
  @ApiProperty({ example: "user@enterprise.com" })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: "John" })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: "Doe" })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;
}
```

## Performance Best Practices

### 1. Use Clustering for Multi-Core Utilization

```typescript
// src/cluster.ts
import cluster from "cluster";
import os from "os";
import { logger } from "./utils/logger";

if (cluster.isPrimary) {
  const cpuCount = os.cpus().length;
  logger.info(`Master process starting with ${cpuCount} workers`);

  for (let i = 0; i < cpuCount; i++) {
    cluster.fork();
  }

  cluster.on("exit", (worker, code, signal) => {
    logger.warn(`Worker ${worker.process.pid} died. Starting new worker...`);
    cluster.fork();
  });
} else {
  require("./index");
}
```

### 2. Implement Caching

```typescript
// src/services/cacheService.ts
import Redis from "ioredis";
import { config } from "../config/env";
import { logger } from "../utils/logger";

class CacheService {
  private client: Redis;

  constructor() {
    this.client = new Redis(config.REDIS_URL);

    this.client.on("error", (err) => {
      logger.error("Redis error:", err);
    });
  }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.client.get(key);
    return value ? JSON.parse(value) : null;
  }

  async set(
    key: string,
    value: any,
    ttl: number = config.REDIS_TTL
  ): Promise<void> {
    await this.client.setex(key, ttl, JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
  }
}

export const cacheService = new CacheService();
```

### 3. Use Streams for Large Data

```typescript
import { pipeline } from "stream/promises";
import { createReadStream, createWriteStream } from "fs";
import { createGzip } from "zlib";

async function compressFile(input: string, output: string): Promise<void> {
  await pipeline(
    createReadStream(input),
    createGzip(),
    createWriteStream(output)
  );
}
```

### 4. Connection Pooling

```typescript
// src/config/database.ts
import { Pool } from "pg";
import { config } from "./env";

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  min: config.DATABASE_POOL_MIN,
  max: config.DATABASE_POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
  process.exit(-1);
});
```

## Testing

### Unit Tests (Jest)

```typescript
// tests/unit/services/userService.test.ts
import { UserService } from "../../../src/services/userService";
import { UserRepository } from "../../../src/repositories/userRepository";
import { AppError } from "../../../src/utils/errors";

jest.mock("../../../src/repositories/userRepository");

describe("UserService", () => {
  let userService: UserService;
  let userRepository: jest.Mocked<UserRepository>;

  beforeEach(() => {
    userRepository = new UserRepository() as jest.Mocked<UserRepository>;
    userService = new UserService(userRepository);
  });

  describe("createUser", () => {
    it("should create a user successfully", async () => {
      const dto = {
        email: "test@enterprise.com",
        firstName: "John",
        lastName: "Doe",
      };

      const mockUser = { id: "123", ...dto, createdAt: new Date() };

      userRepository.findByEmail.mockResolvedValue(null);
      userRepository.create.mockResolvedValue(mockUser);

      const result = await userService.createUser(dto);

      expect(result).toEqual(mockUser);
      expect(userRepository.findByEmail).toHaveBeenCalledWith(dto.email);
      expect(userRepository.create).toHaveBeenCalledWith(dto);
    });

    it("should throw error if email already exists", async () => {
      const dto = {
        email: "existing@enterprise.com",
        firstName: "Jane",
        lastName: "Smith",
      };

      userRepository.findByEmail.mockResolvedValue({ id: "456" } as any);

      await expect(userService.createUser(dto)).rejects.toThrow(AppError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });
  });
});
```

### Integration Tests

```typescript
// tests/integration/routes/users.test.ts
import request from "supertest";
import { createApp } from "../../../src/app";
import { pool } from "../../../src/config/database";

describe("Users API", () => {
  let app: Express.Application;

  beforeAll(async () => {
    app = createApp();
  });

  afterAll(async () => {
    await pool.end();
  });

  describe("POST /api/v1/users", () => {
    it("should create a new user", async () => {
      const response = await request(app)
        .post("/api/v1/users")
        .send({
          email: "newuser@enterprise.com",
          firstName: "New",
          lastName: "User",
        })
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body.email).toBe("newuser@enterprise.com");
    });

    it("should return 400 for invalid email", async () => {
      await request(app)
        .post("/api/v1/users")
        .send({
          email: "invalid-email",
          firstName: "Test",
          lastName: "User",
        })
        .expect(400);
    });
  });
});
```

## Monitoring and Observability

### Logging

```typescript
// src/utils/logger.ts
import winston from "winston";
import { config } from "../config/env";

export const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});
```

### Metrics

```typescript
// src/middleware/metrics.ts
import promClient from "prom-client";

const register = new promClient.Registry();

promClient.collectDefaultMetrics({ register });

export const httpRequestDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});

export const httpRequestTotal = new promClient.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});

export { register };
```

## Security Best Practices

### 1. Use Helmet for Security Headers

```typescript
import helmet from "helmet";
app.use(helmet());
```

### 2. Rate Limiting

```typescript
import rateLimit from "express-rate-limit";

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP",
});

app.use("/api/", limiter);
```

### 3. Input Validation

```typescript
import { z } from "zod";

const userSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
});

// Validation middleware
function validate(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      res.status(400).json({ error: "Validation failed", details: error });
    }
  };
}
```

## Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY . .
RUN npm run build

FROM node:18-alpine

WORKDIR /app

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/package*.json ./

USER nodejs

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

### Docker Compose

```yaml
version: "3.8"

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://user:pass@db:5432/mydb
      REDIS_URL: redis://redis:6379
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
      POSTGRES_DB: mydb
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

## Best Practices Checklist

- [ ] Use TypeScript for type safety
- [ ] Implement proper error handling
- [ ] Use environment variables for configuration
- [ ] Add comprehensive logging
- [ ] Implement health checks
- [ ] Use connection pooling
- [ ] Add request validation
- [ ] Implement rate limiting
- [ ] Use security headers (Helmet)
- [ ] Add monitoring and metrics
- [ ] Write unit and integration tests
- [ ] Use async/await instead of callbacks
- [ ] Implement graceful shutdown
- [ ] Use streams for large data
- [ ] Add API documentation (Swagger)
- [ ] Follow RESTful conventions

## Related Documentation

- [TypeScript Guidelines](./typescript-guidelines)
- [API Design Standards](../reference/api-design)
- [Docker Best Practices](../docker/image-guidelines)
- [Testing Guidelines](../testing/overview)
- [PostgreSQL Guide](../databases/postgresql-guide)
- [Redis Guide](../databases/redis-guide)
