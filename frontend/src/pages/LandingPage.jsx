import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  Lightbulb,
  Moon,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Expense & Income Ledger',
    desc: 'Track income and expenses across UPI, cards, cash, and bank transfers with instant search and filtering.',
  },
  {
    icon: ShieldCheck,
    title: 'Smart Budget Tracking',
    desc: 'Set monthly and category-specific limits with visual progress bars and overspending warnings.',
  },
  {
    icon: BarChart3,
    title: 'Interactive Recharts Analytics',
    desc: 'Explore monthly income vs expenses, category breakdowns, and net savings trends.',
  },
  {
    icon: PiggyBank,
    title: 'Savings Goals & Milestones',
    desc: 'Monitor target amounts, completion percentages, and visual goal-achieved celebrations.',
  },
  {
    icon: Lightbulb,
    title: 'Rule-Based Financial Insights',
    desc: 'Automatic Python calculations reveal savings rates, rising categories, and reduction opportunities.',
  },
  {
    icon: FileSpreadsheet,
    title: 'CSV Financial Reports',
    desc: 'Inspect monthly summaries and download complete transaction reports as CSV files.',
  },
];

export default function LandingPage() {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Log In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            Personal Finance &amp; Expense Intelligence Platform
          </span>

          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-5xl">
            Your Money. Your Insights.{' '}
            <span className="text-teal-600 dark:text-teal-400">Your Future.</span>
          </h1>

          <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            FinSight helps you manage income, track expenses, stay on top of monthly budgets,
            achieve savings goals, and uncover actionable spending insights.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="btn-primary px-6 py-3 text-base"
            >
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-base">
              Try Demo Account
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              React + Vite + Tailwind
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              Python Flask REST API
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              Lightweight JSON Persistence
            </span>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6 transition hover:shadow-card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-navy-900 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
        FinSight – Personal Finance &amp; Expense Intelligence Platform
      </footer>
    </div>
  );
}
