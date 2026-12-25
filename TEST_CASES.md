# CAVIRE – Test Cases Documentation

## 1. Authentication Testing

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC01 | Register with valid details | Account created successfully |
| TC02 | Register with existing email | Duplicate account rejected |
| TC03 | Login with valid credentials | Login successful |
| TC04 | Login with invalid password | Login rejected |
| TC05 | Logout | User session cleared |
| TC06 | Update profile name | Profile updated successfully |

## 2. Code Review Testing

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC07 | Submit valid JavaScript code | Analysis completed |
| TC08 | Submit invalid JavaScript code | Syntax issue detected |
| TC09 | Submit Python code | Python analysis completed |
| TC10 | Submit Java code | Java syntax check performed |
| TC11 | Submit C code | C syntax check performed |
| TC12 | Submit C++ code | C++ syntax check performed |
| TC13 | Submit code with security issue | Security finding displayed |
| TC14 | Submit empty code | Validation error displayed |

## 3. Review History Testing

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC15 | View review history | Saved reviews displayed |
| TC16 | Search by project name | Matching reviews displayed |
| TC17 | Delete a review | Selected review deleted |
| TC18 | Open an existing review | Review details displayed |

## 4. Additional Feature Testing

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC19 | Generate Auto Fix Preview | Suggested fixed code displayed |
| TC20 | Generate function documentation | Documentation displayed for supported code |
| TC21 | Copy fixed code | Fixed code copied |
| TC22 | Export review as PDF | Print dialog allows PDF saving |
| TC23 | Upload source file | File accepted within upload limit |

## 5. Pending Tests

| Test ID | Test Scenario | Current Status |
|---|---|---|
| TC24 | Forgot Password email delivery | Pending Brevo activation |
| TC25 | AI-powered code review | Pending OpenAI API key |

## 6. Conclusion

CAVIRE includes authentication, static code analysis, code metrics, review history, and selected code improvement features. Pending integrations will be tested after their configuration is completed.