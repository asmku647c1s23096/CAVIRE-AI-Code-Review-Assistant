# CAVIRE – AI Code Review Assistant

A local full-stack code-review practice project.

## Features
- React + Vite frontend and Express REST API
- SQLite user accounts, profile updates, and review history
- Paste code or upload one source file (1 MB upload limit; 50,000 characters pasted-code limit)
- Static heuristic checks for JavaScript/TypeScript, Python, Java, C, C++, and limited PHP patterns
- Code metrics and a heuristic complexity estimate
- Selected low-risk Auto Fix previews; original source is not overwritten
- Before/After comparison, copy fixed code, and send fixed code to a fresh review
- Print-to-PDF report
- Optional AI review; static analysis works without an API key

## Requirements
- Node.js 20 or newer recommended
- npm

## Run on Windows

### Backend (Terminal 1)
```powershell
Set-Location -LiteralPath ".\backend"
npm install
Copy-Item .env.example .env
```
Edit `backend/.env` and set a unique `JWT_SECRET` (at least 32 random characters). Keep `OPENAI_API_KEY` empty for local static checks. If your folder path contains spaces or parentheses, use `Set-Location -LiteralPath "D:\your\full\path\backend"` (with quotes) instead of an unquoted `cd` command.
```powershell
npm run dev
```
Backend: http://localhost:5000

### Frontend (Terminal 2)
```powershell
Set-Location -LiteralPath ".\frontend"
npm install
npm run dev
```
Open the Vite URL, normally http://localhost:5173.

## Limitations and safety
- Static checks are heuristics, not a compiler, full AST analyzer, or proof of security. Verify findings and run language compiler/tests.
- Auto Fix changes only selected patterns. It does not automatically repair every issue.
- C/C++ gets(buffer) conversion assumes a simple identifier and still requires checking newline handling and buffer declaration.
- Java String literal comparison conversion handles simple literal comparisons only.
- AI review requires your own provider API key and may incur charges. Never put an API key in frontend code.
- Password reset email delivery is not configured.
- GitHub repository/PR integration is not included.
- Before public deployment, configure HTTPS, strong secrets, rate limiting, backups, secure CORS origins, and production database hosting.
