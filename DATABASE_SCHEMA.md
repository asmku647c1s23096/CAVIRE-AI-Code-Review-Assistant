# CAVIRE – Database Schema Documentation

## 1. Database Information

- **Database:** SQLite
- **Database File:** `backend/data/cavire.db`
- **Database Library:** better-sqlite3
- **Journal Mode:** WAL
- **Foreign Keys:** Enabled

## 2. Tables

### Table 1: users

Stores registered user account information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary Key, Auto Increment | Unique user ID |
| name | TEXT | NOT NULL | User name |
| email | TEXT | NOT NULL, UNIQUE | User email |
| password_hash | TEXT | NOT NULL | Hashed password |
| created_at | TEXT | Default CURRENT_TIMESTAMP | Account creation time |

### Table 2: reviews

Stores submitted code and code review results.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary Key, Auto Increment | Review ID |
| user_id | INTEGER | Foreign Key, NOT NULL | Owner user ID |
| project_name | TEXT | NOT NULL | Project name |
| language | TEXT | NOT NULL | Programming language |
| file_name | TEXT | Nullable | Uploaded file name |
| code | TEXT | NOT NULL | Submitted source code |
| overall_score | INTEGER | NOT NULL | Code quality score |
| summary | TEXT | NOT NULL | Review summary |
| metrics_json | TEXT | NOT NULL | Code metrics in JSON format |
| ai_review | TEXT | Nullable | AI review result |
| created_at | TEXT | Default CURRENT_TIMESTAMP | Review creation time |

### Table 3: findings

Stores individual issues detected during code analysis.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary Key, Auto Increment | Finding ID |
| review_id | INTEGER | Foreign Key, NOT NULL | Related review ID |
| severity | TEXT | NOT NULL | Issue severity |
| issue | TEXT | NOT NULL | Issue title |
| explanation | TEXT | NOT NULL | Issue explanation |
| suggested_fix | TEXT | NOT NULL | Recommended solution |
| file_name | TEXT | Nullable | Related file name |
| line_number | INTEGER | Nullable | Issue line number |

### Table 4: password_resets

Stores password reset token information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | INTEGER | Primary Key, Auto Increment | Reset record ID |
| user_id | INTEGER | Foreign Key, NOT NULL | Related user ID |
| token_hash | TEXT | NOT NULL, UNIQUE | Hashed reset token |
| expires_at | INTEGER | NOT NULL | Token expiration timestamp |
| used | INTEGER | NOT NULL, Default 0 | Token usage status |
| created_at | TEXT | Default CURRENT_TIMESTAMP | Record creation time |

## 3. Table Relationships

- One user can have multiple reviews.
- One review can have multiple findings.
- One user can have multiple password reset records.
- Deleting a user automatically deletes their reviews and password reset records.
- Deleting a review automatically deletes its associated findings.

## 4. Relationship Diagram

```text
USERS
  |
  | 1 to Many
  |
  +-------- REVIEWS
  |             |
  |             | 1 to Many
  |             |
  |             +-------- FINDINGS
  |
  +-------- PASSWORD_RESETS
             (1 to Many)
```

## 5. Database Constraints

- Primary keys uniquely identify records.
- Email addresses must be unique.
- Password reset token hashes must be unique.
- Foreign key relationships maintain data consistency.
- ON DELETE CASCADE automatically removes dependent records.

## 6. Security

- User passwords are stored as password hashes.
- Password reset tokens are stored as hashes.
- Foreign key enforcement is enabled.
- Database access is handled through the backend.

## 7. Conclusion

The CAVIRE application uses SQLite to store user accounts, code reviews, analysis findings, and password reset information. Foreign key relationships maintain consistency between related records.