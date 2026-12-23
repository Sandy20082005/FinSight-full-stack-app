# FinSight – Personal Finance & Expense Intelligence Platform

A clean, modern, full-stack personal finance management web application built with **React + Vite + Tailwind CSS + Recharts** on the frontend and **Python + Flask + local JSON file storage** on the backend — **no SQL, MySQL, PostgreSQL, or database setup required**.

---

## Features

- **Authentication & Security:** User registration, login with Remember Me, Werkzeug password hashing, HTTP-only Flask session cookies, and strict user-specific data isolation.
- **Dashboard:** Summary KPIs (Total Balance, Total Income, Total Expenses, Monthly Savings), Income vs Expenses bar chart, Expense Distribution pie chart, Monthly Spending Trend line chart, recent activity, budget indicators, and Quick Add Transaction.
- **Transaction Management:** Add, edit, and delete income/expense transactions with search, category/type/date filters, and sorting by date or amount.
- **Budget Management:** Create monthly and category-specific budgets with real-time utilization progress bars and visual warnings.
- **Financial Analytics:** Interactive Recharts visualizations with month, range (`3M`, `6M`, `12M`, `All`), and custom date filters.
- **Savings Goals:** Track target amounts, saved amounts, progress bars, quick progress updates, and visual celebration when goals are achieved.
- **Financial Insights:** Rule-based Python calculations identifying highest spending category, income utilization, monthly savings rate, category spending changes, and reduction opportunities.
- **Reports:** Monthly or custom-range summaries with **CSV file download**.
- **Profile & Settings:** Update profile details, change password, switch Light/Dark mode, choose display currency, or populate sample data.
- **Demo Account:** Ready-to-use `demo@finsight.app` / `Demo@1234` (plus a one-click **Sign in with Demo Account** button on the Login page).

---

## Project Structure

```text
FinSight/
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── requirements.txt
│   ├── routes/
│   ├── services/
│   ├── storage/
│   └── data/
│       ├── users.json
│       ├── transactions.json
│       ├── budgets.json
│       └── goals.json
│
└── README.md
```

---

## How to Run Locally (Windows)

You need **two terminals**: one for the **Flask backend** and one for the **React frontend**.

### Prerequisites
- **Python 3.10+** (`python --version`)
- **Node.js 18+** & **npm** (`node -v` and `npm -v`)

---

### Terminal 1: Backend Setup (Flask + JSON Storage)

1. Navigate to the `backend` folder:
   ```powershell
   cd "d:\DBMS PROJECT\backend"
   ```
2. Create a Python virtual environment:
   ```powershell
   python -m venv venv
   ```
3. Activate the virtual environment:
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```
   *(If PowerShell blocks script activation, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `.\venv\Scripts\activate.bat` in Command Prompt.)*
4. Install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
5. Run the Flask server:
   ```powershell
   python app.py
   ```
   The Flask backend will run at **`http://127.0.0.1:5000`**.

---

### Terminal 2: Frontend Setup (React + Vite)

1. Open a **second terminal** and navigate to the `frontend` folder:
   ```powershell
   cd "d:\DBMS PROJECT\frontend"
   ```
2. Install npm dependencies:
   ```powershell
   npm install
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   The React frontend will run at **`http://localhost:5173`**.
   All `/api/*` requests from React are automatically proxied to Flask at `http://127.0.0.1:5000` (configured in `frontend/vite.config.js`).

---

## Demo Account & Sample Data

- Open **`http://localhost:5173`** in your browser.
- Click **Log In** → **Sign in with Demo Account** (`demo@finsight.app` / `Demo@1234`) to inspect pre-populated transactions, budgets, savings goals, and insights.
- Or **Register** a brand-new account and click **Populate Sample Data** on the Dashboard or Settings page.

---

## API Endpoints Overview

| Area | Endpoints |
| --- | --- |
| **Auth** | `POST /api/register`, `POST /api/login`, `POST /api/demo-login`, `POST /api/logout`, `GET /api/me` |
| **Transactions** | `GET /api/transactions`, `POST /api/transactions`, `PUT /api/transactions/<id>`, `DELETE /api/transactions/<id>` |
| **Budgets** | `GET /api/budgets`, `POST /api/budgets`, `PUT /api/budgets/<id>`, `DELETE /api/budgets/<id>` |
| **Savings Goals** | `GET /api/goals`, `POST /api/goals`, `PUT /api/goals/<id>`, `DELETE /api/goals/<id>` |
| **Analytics & Reports** | `GET /api/dashboard`, `GET /api/analytics`, `GET /api/insights`, `GET /api/reports?format=json\|csv` |
| **Profile & Sample** | `GET /api/profile`, `PUT /api/profile`, `PUT /api/profile/password`, `POST /api/sample-data` |
