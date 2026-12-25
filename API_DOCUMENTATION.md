# CAVIRE – AI Code Review Assistant
## API Documentation

**Base URL:** `http://localhost:5000`

### 1. Health Check

- **Method:** GET
- **Endpoint:** `/api/health`
- **Authentication:** Not required
- **Purpose:** Checks whether the backend is running.

### 2. User Signup

- **Method:** POST
- **Endpoint:** `/api/auth/signup`
- **Authentication:** Not required

**Request Body:**
```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "password123"
}
```

**Purpose:** Creates a new user account and returns an authentication token.

### 3. User Login

- **Method:** POST
- **Endpoint:** `/api/auth/login`
- **Authentication:** Not required

**Request Body:**
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

**Purpose:** Authenticates the user and returns a JWT token.

### 4. Get Current User

- **Method:** GET
- **Endpoint:** `/api/auth/me`
- **Authentication:** Required

**Purpose:** Retrieves the logged-in user's profile information.

### 5. Update Profile

- **Method:** PUT
- **Endpoint:** `/api/profile`
- **Authentication:** Required

**Request Body:**
```json
{
  "name": "Updated User"
}
```

**Purpose:** Updates the user's profile name.

### 6. Forgot Password

- **Method:** POST
- **Endpoint:** `/api/auth/forgot-password`
- **Authentication:** Not required

**Request Body:**
```json
{
  "email": "test@example.com"
}
```

**Purpose:** Generates a password reset token and sends a reset email.

**Note:** Email delivery is pending Brevo SMTP account activation.

### 7. Reset Password

- **Method:** POST
- **Endpoint:** `/api/auth/reset-password`
- **Authentication:** Not required

**Request Body:**
```json
{
  "token": "RESET_TOKEN",
  "password": "newpassword123"
}
```

**Purpose:** Validates the reset token and updates the user's password.

### 8. Submit Code for Review

- **Method:** POST
- **Endpoint:** `/api/reviews`
- **Authentication:** Required
- **Content-Type:** `multipart/form-data`

**Fields:**
- `projectName`
- `language`
- `code` (for pasted code)
- `file` (for uploaded source files)

**Purpose:** Performs static code analysis, calculates code metrics, stores the review, and optionally requests AI feedback when configured.

### 9. Get Review History

- **Method:** GET
- **Endpoint:** `/api/reviews`
- **Authentication:** Required

**Optional Query Parameter:**
`search` – searches by project name or file name.

**Purpose:** Retrieves the user's saved code reviews.

### 10. Get Individual Review

- **Method:** GET
- **Endpoint:** `/api/reviews/:id`
- **Authentication:** Required

**Purpose:** Retrieves a specific review, including its findings and metrics.

### 11. Delete Review

- **Method:** DELETE
- **Endpoint:** `/api/reviews/:id`
- **Authentication:** Required

**Purpose:** Deletes a saved review belonging to the logged-in user.

---

## Authentication

Protected endpoints use JSON Web Token (JWT) authentication.

**Request Header:**
```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## Technologies Used

- Frontend: React.js, Vite
- Backend: Node.js, Express.js
- Database: SQLite
- Authentication: JWT and bcrypt
- Code Analysis: Static Analysis
- Email Service: Brevo SMTP (activation pending)
- AI Review: OpenAI API (API key configuration pending)

## Notes

- Protected endpoints require a valid JWT token.
- Source file upload is limited to 1 MB.
- Pasted code is limited to 50,000 characters.
- AI feedback requires a valid OpenAI API key.
- Forgot Password email delivery requires Brevo SMTP activation.