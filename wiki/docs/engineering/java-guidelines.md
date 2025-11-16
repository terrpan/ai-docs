---
title: Java Development Guidelines
description: ''
sidebar_position: 1
category: Engineering
tags:
  - java
  - spring-boot
  - best-practices
  - standards
---

# Java Development Guidelines

Enterprise standards for Java application development using Spring Boot and modern Java practices.

## Java Version Standard

**Minimum Version**: Java 17 LTS
**Recommended Version**: Java 21 LTS

### Version Features We Use

**Java 17:**

- Sealed classes
- Pattern matching for switch
- Text blocks
- Records

**Java 21:**

- Virtual threads
- Sequenced collections
- String templates (preview)

## Project Structure

### Maven Project Layout

```
my-service/
├── pom.xml
├── README.md
├── Dockerfile
├── .dockerignore
├── .gitignore
└── src/
    ├── main/
    │   ├── java/
    │   │   └── com/
    │   │       └── enterprise/
    │   │           └── myservice/
    │   │               ├── MyServiceApplication.java
    │   │               ├── config/
    │   │               │   ├── SecurityConfig.java
    │   │               │   ├── DatabaseConfig.java
    │   │               │   └── CacheConfig.java
    │   │               ├── controller/
    │   │               │   ├── UserController.java
    │   │               │   └── HealthController.java
    │   │               ├── service/
    │   │               │   ├── UserService.java
    │   │               │   └── impl/
    │   │               │       └── UserServiceImpl.java
    │   │               ├── repository/
    │   │               │   └── UserRepository.java
    │   │               ├── model/
    │   │               │   ├── entity/
    │   │               │   │   └── User.java
    │   │               │   └── dto/
    │   │               │       ├── UserRequest.java
    │   │               │       └── UserResponse.java
    │   │               ├── exception/
    │   │               │   ├── GlobalExceptionHandler.java
    │   │               │   └── ResourceNotFoundException.java
    │   │               └── util/
    │   │                   └── ValidationUtils.java
    │   └── resources/
    │       ├── application.yml
    │       ├── application-dev.yml
    │       ├── application-prod.yml
    │       ├── db/
    │       │   └── migration/
    │       │       ├── V1__initial_schema.sql
    │       │       └── V2__add_users_table.sql
    │       └── static/
    └── test/
        ├── java/
        │   └── com/
        │       └── enterprise/
        │           └── myservice/
        │               ├── controller/
        │               │   └── UserControllerTest.java
        │               ├── service/
        │               │   └── UserServiceTest.java
        │               └── integration/
        │                   └── UserIntegrationTest.java
        └── resources/
            └── application-test.yml
```

## Spring Boot Best Practices

### Application Configuration

```java
// Main application class
package com.enterprise.myservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableCaching
@EnableAsync
@EnableScheduling
public class MyServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(MyServiceApplication.class, args);
    }
}
```

### Configuration Properties

```java
// Type-safe configuration
package com.enterprise.myservice.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@ConfigurationProperties(prefix = "app")
@Validated
public record AppProperties(
    @NotBlank String name,
    @NotBlank String version,
    SecurityProperties security,
    DatabaseProperties database,
    CacheProperties cache
) {
    public record SecurityProperties(
        @NotNull Boolean enabled,
        @Min(60) @Max(3600) Integer jwtExpirationSeconds
    ) {}

    public record DatabaseProperties(
        @Min(1) @Max(100) Integer maxConnections,
        @Min(1000) @Max(60000) Integer connectionTimeout
    ) {}

    public record CacheProperties(
        @NotNull Boolean enabled,
        @Min(60) @Max(86400) Integer ttlSeconds
    ) {}
}
```

```yaml
# application.yml
app:
  name: ${APPLICATION_NAME:my-service}
  version: ${APPLICATION_VERSION:1.0.0}
  security:
    enabled: true
    jwt-expiration-seconds: 3600
  database:
    max-connections: 20
    connection-timeout: 30000
  cache:
    enabled: true
    ttl-seconds: 3600

spring:
  application:
    name: ${app.name}

  profiles:
    active: ${SPRING_PROFILES_ACTIVE:dev}

  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:${DB_PORT:5432}/${DB_NAME:myservice}
    username: ${DB_USERNAME}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: ${app.database.max-connections}
      connection-timeout: ${app.database.connection-timeout}
      leak-detection-threshold: 60000

  jpa:
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        format_sql: true
        use_sql_comments: true
    open-in-view: false

  cache:
    type: redis
    redis:
      time-to-live: ${app.cache.ttl-seconds}s

  data:
    redis:
      host: ${REDIS_HOST:localhost}
      port: ${REDIS_PORT:6379}
      password: ${REDIS_PASSWORD}
      ssl: true

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  endpoint:
    health:
      show-details: when-authorized
  metrics:
    export:
      prometheus:
        enabled: true
  health:
    livenessstate:
      enabled: true
    readinessstate:
      enabled: true

logging:
  level:
    root: INFO
    com.enterprise.myservice: ${LOG_LEVEL:INFO}
    org.hibernate.SQL: DEBUG
  pattern:
    console: "%d{yyyy-MM-dd HH:mm:ss} - %logger{36} - %msg%n"
```

### REST Controller

```java
package com.enterprise.myservice.controller;

import com.enterprise.myservice.model.dto.UserRequest;
import com.enterprise.myservice.model.dto.UserResponse;
import com.enterprise.myservice.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "User Management", description = "APIs for managing users")
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasAuthority('SCOPE_users:read')")
    @Operation(summary = "Get all users", description = "Retrieve paginated list of users")
    public ResponseEntity<Page<UserResponse>> getAllUsers(Pageable pageable) {
        log.info("Fetching users with pagination: {}", pageable);
        Page<UserResponse> users = userService.getAllUsers(pageable);
        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('SCOPE_users:read')")
    @Operation(summary = "Get user by ID")
    public ResponseEntity<UserResponse> getUserById(@PathVariable UUID id) {
        log.info("Fetching user with id: {}", id);
        return userService.getUserById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SCOPE_users:write')")
    @Operation(summary = "Create new user")
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody UserRequest request) {
        log.info("Creating new user: {}", request.email());
        UserResponse user = userService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(user);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('SCOPE_users:write')")
    @Operation(summary = "Update existing user")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable UUID id,
            @Valid @RequestBody UserRequest request) {
        log.info("Updating user with id: {}", id);
        return userService.updateUser(id, request)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('SCOPE_users:delete')")
    @Operation(summary = "Delete user")
    public ResponseEntity<Void> deleteUser(@PathVariable UUID id) {
        log.info("Deleting user with id: {}", id);
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
```

### Service Layer

```java
package com.enterprise.myservice.service.impl;

import com.enterprise.myservice.exception.ResourceNotFoundException;
import com.enterprise.myservice.model.dto.UserRequest;
import com.enterprise.myservice.model.dto.UserResponse;
import com.enterprise.myservice.model.entity.User;
import com.enterprise.myservice.repository.UserRepository;
import com.enterprise.myservice.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;

    @Override
    public Page<UserResponse> getAllUsers(Pageable pageable) {
        log.debug("Fetching all users with pagination: {}", pageable);
        return userRepository.findAll(pageable)
                .map(this::toResponse);
    }

    @Override
    @Cacheable(value = "users", key = "#id")
    public Optional<UserResponse> getUserById(UUID id) {
        log.debug("Fetching user by id: {}", id);
        return userRepository.findById(id)
                .map(this::toResponse);
    }

    @Override
    @Transactional
    @CacheEvict(value = "users", allEntries = true)
    public UserResponse createUser(UserRequest request) {
        log.info("Creating new user with email: {}", request.email());

        // Check if email already exists
        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException("User with email already exists");
        }

        User user = User.builder()
                .email(request.email())
                .firstName(request.firstName())
                .lastName(request.lastName())
                .build();

        User saved = userRepository.save(user);
        log.info("Created user with id: {}", saved.getId());

        return toResponse(saved);
    }

    @Override
    @Transactional
    @CacheEvict(value = "users", key = "#id")
    public Optional<UserResponse> updateUser(UUID id, UserRequest request) {
        log.info("Updating user with id: {}", id);

        return userRepository.findById(id)
                .map(user -> {
                    user.setEmail(request.email());
                    user.setFirstName(request.firstName());
                    user.setLastName(request.lastName());
                    return userRepository.save(user);
                })
                .map(this::toResponse);
    }

    @Override
    @Transactional
    @CacheEvict(value = "users", key = "#id")
    public void deleteUser(UUID id) {
        log.info("Deleting user with id: {}", id);

        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("User not found with id: " + id);
        }

        userRepository.deleteById(id);
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
```

### Entity and DTOs

```java
package com.enterprise.myservice.model.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_user_email", columnList = "email", unique = true)
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(nullable = false, length = 100)
    private String firstName;

    @Column(nullable = false, length = 100)
    private String lastName;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Version
    private Long version;
}
```

```java
package com.enterprise.myservice.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "User creation/update request")
public record UserRequest(
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 255)
    @Schema(description = "User email address", example = "user@enterprise.com")
    String email,

    @NotBlank(message = "First name is required")
    @Size(min = 1, max = 100)
    @Schema(description = "User first name", example = "John")
    String firstName,

    @NotBlank(message = "Last name is required")
    @Size(min = 1, max = 100)
    @Schema(description = "User last name", example = "Doe")
    String lastName
) {}
```

```java
package com.enterprise.myservice.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.UUID;

@Schema(description = "User response")
public record UserResponse(
    @Schema(description = "User unique identifier")
    UUID id,

    @Schema(description = "User email address")
    String email,

    @Schema(description = "User first name")
    String firstName,

    @Schema(description = "User last name")
    String lastName,

    @Schema(description = "Creation timestamp")
    LocalDateTime createdAt,

    @Schema(description = "Last update timestamp")
    LocalDateTime updatedAt
) {}
```

### Repository

```java
package com.enterprise.myservice.repository;

import com.enterprise.myservice.model.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.email = :email AND u.id != :id")
    Optional<User> findByEmailExcludingId(String email, UUID id);
}
```

### Exception Handling

```java
package com.enterprise.myservice.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.net.URI;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ProblemDetail handleResourceNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.NOT_FOUND,
                ex.getMessage()
        );
        problemDetail.setTitle("Resource Not Found");
        problemDetail.setType(URI.create("https://api.enterprise.com/errors/not-found"));
        problemDetail.setProperty("timestamp", Instant.now());

        return problemDetail;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ProblemDetail handleValidationErrors(MethodArgumentNotValidException ex) {
        log.warn("Validation error: {}", ex.getMessage());

        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "Validation failed"
        );
        problemDetail.setTitle("Validation Error");
        problemDetail.setType(URI.create("https://api.enterprise.com/errors/validation"));
        problemDetail.setProperty("timestamp", Instant.now());
        problemDetail.setProperty("errors", errors);

        return problemDetail;
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ProblemDetail handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Invalid argument: {}", ex.getMessage());

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                ex.getMessage()
        );
        problemDetail.setTitle("Bad Request");
        problemDetail.setType(URI.create("https://api.enterprise.com/errors/bad-request"));
        problemDetail.setProperty("timestamp", Instant.now());

        return problemDetail;
    }

    @ExceptionHandler(AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ProblemDetail handleAccessDenied(AccessDeniedException ex) {
        log.warn("Access denied: {}", ex.getMessage());

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.FORBIDDEN,
                "You don't have permission to access this resource"
        );
        problemDetail.setTitle("Access Denied");
        problemDetail.setType(URI.create("https://api.enterprise.com/errors/forbidden"));
        problemDetail.setProperty("timestamp", Instant.now());

        return problemDetail;
    }

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ProblemDetail handleGenericException(Exception ex) {
        log.error("Unexpected error", ex);

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred"
        );
        problemDetail.setTitle("Internal Server Error");
        problemDetail.setType(URI.create("https://api.enterprise.com/errors/internal"));
        problemDetail.setProperty("timestamp", Instant.now());

        return problemDetail;
    }
}
```

### Testing

```java
package com.enterprise.myservice.controller;

import com.enterprise.myservice.model.dto.UserRequest;
import com.enterprise.myservice.model.dto.UserResponse;
import com.enterprise.myservice.service.UserService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private UserService userService;

    @Test
    @WithMockUser(authorities = "SCOPE_users:read")
    void getUserById_ShouldReturnUser() throws Exception {
        // Given
        UUID userId = UUID.randomUUID();
        UserResponse response = new UserResponse(
                userId,
                "test@enterprise.com",
                "John",
                "Doe",
                LocalDateTime.now(),
                LocalDateTime.now()
        );

        when(userService.getUserById(userId)).thenReturn(Optional.of(response));

        // When & Then
        mockMvc.perform(get("/api/v1/users/{id}", userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(userId.toString()))
                .andExpect(jsonPath("$.email").value("test@enterprise.com"))
                .andExpect(jsonPath("$.firstName").value("John"))
                .andExpect(jsonPath("$.lastName").value("Doe"));
    }

    @Test
    @WithMockUser(authorities = "SCOPE_users:write")
    void createUser_ShouldReturnCreatedUser() throws Exception {
        // Given
        UserRequest request = new UserRequest(
                "new@enterprise.com",
                "Jane",
                "Smith"
        );

        UserResponse response = new UserResponse(
                UUID.randomUUID(),
                "new@enterprise.com",
                "Jane",
                "Smith",
                LocalDateTime.now(),
                LocalDateTime.now()
        );

        when(userService.createUser(any(UserRequest.class))).thenReturn(response);

        // When & Then
        mockMvc.perform(post("/api/v1/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("new@enterprise.com"))
                .andExpect(jsonPath("$.firstName").value("Jane"));
    }

    @Test
    @WithMockUser(authorities = "SCOPE_users:write")
    void createUser_WithInvalidEmail_ShouldReturnBadRequest() throws Exception {
        // Given
        UserRequest request = new UserRequest(
                "invalid-email",
                "Jane",
                "Smith"
        );

        // When & Then
        mockMvc.perform(post("/api/v1/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
```

## Performance Optimization

### Database Query Optimization

```java
// Use @EntityGraph to avoid N+1 queries
@EntityGraph(attributePaths = {"orders", "orders.items"})
List<User> findAllWithOrders();

// Use projections for read-only queries
interface UserSummary {
    UUID getId();
    String getEmail();
    String getFullName();
}

@Query("SELECT u.id as id, u.email as email, CONCAT(u.firstName, ' ', u.lastName) as fullName FROM User u")
List<UserSummary> findAllSummaries();

// Use pagination for large datasets
Page<User> findAll(Pageable pageable);
```

### Caching Strategy

```java
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public RedisCacheConfiguration cacheConfiguration() {
        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofHours(1))
                .disableCachingNullValues()
                .serializeKeysWith(
                        RedisSerializationContext.SerializationPair.fromSerializer(
                                new StringRedisSerializer()
                        )
                )
                .serializeValuesWith(
                        RedisSerializationContext.SerializationPair.fromSerializer(
                                new GenericJackson2JsonRedisSerializer()
                        )
                );
    }
}
```

## Monitoring and Observability

### Metrics

```java
@Service
@RequiredArgsConstructor
public class MetricsService {

    private final MeterRegistry meterRegistry;

    public void recordUserCreation() {
        meterRegistry.counter("users.created").increment();
    }

    public void recordApiLatency(String endpoint, long durationMs) {
        meterRegistry.timer("api.latency",
                "endpoint", endpoint
        ).record(Duration.ofMillis(durationMs));
    }
}
```

### Distributed Tracing

```java
@Configuration
public class TracingConfig {

    @Bean
    public Tracer tracer() {
        return GlobalTracer.get();
    }
}

@Service
public class TracedService {

    @Autowired
    private Tracer tracer;

    public void performOperation() {
        Span span = tracer.buildSpan("custom-operation").start();
        try (Scope scope = tracer.activateSpan(span)) {
            span.setTag("operation.type", "custom");
            // Perform operation
        } finally {
            span.finish();
        }
    }
}
```

## Best Practices Checklist

- [ ] Use Java 17+ features
- [ ] Follow package-by-feature structure
- [ ] Use records for DTOs
- [ ] Implement proper exception handling
- [ ] Add comprehensive validation
- [ ] Use pagination for list endpoints
- [ ] Implement caching where appropriate
- [ ] Add OpenAPI documentation
- [ ] Write unit and integration tests
- [ ] Use optimistic locking for entities
- [ ] Implement proper logging
- [ ] Add metrics and tracing
- [ ] Use connection pooling
- [ ] Implement health checks
- [ ] Follow naming conventions

## Related Documentation

- [.NET Development Guidelines](./dotnet-guidelines)
- [API Design Standards](./api-design)
- [Database Best Practices](../databases/postgresql-best-practices)
- [Security Guidelines](../security/overview)
