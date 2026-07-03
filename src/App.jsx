import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEYS = {
  transactions: 'fintrack-lite-transactions',
  budget: 'fintrack-lite-budget',
};

const categoryOptions = {
  income: ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'],
  expense: ['Rent', 'Groceries', 'Transport', 'Bills', 'Health', 'Entertainment', 'Shopping', 'Travel', 'Other'],
};

const demoTransactions = [
  {
    id: 'tx-1',
    type: 'income',
    category: 'Salary',
    amount: 4200,
    note: 'Monthly payroll from Acme Studio',
    date: '2026-07-01',
    createdAt: '2026-07-01T09:10:00.000Z',
  },
  {
    id: 'tx-2',
    type: 'expense',
    category: 'Rent',
    amount: 1250,
    note: 'Apartment rent and maintenance',
    date: '2026-07-02',
    createdAt: '2026-07-02T08:40:00.000Z',
  },
  {
    id: 'tx-3',
    type: 'expense',
    category: 'Groceries',
    amount: 165,
    note: 'Weekly household essentials',
    date: '2026-07-03',
    createdAt: '2026-07-03T12:15:00.000Z',
  },
  {
    id: 'tx-4',
    type: 'income',
    category: 'Freelance',
    amount: 680,
    note: 'Brand copywriting project',
    date: '2026-07-04',
    createdAt: '2026-07-04T16:30:00.000Z',
  },
  {
    id: 'tx-5',
    type: 'expense',
    category: 'Transport',
    amount: 78,
    note: 'Commute and weekend ride-share',
    date: '2026-07-05',
    createdAt: '2026-07-05T18:05:00.000Z',
  },
  {
    id: 'tx-6',
    type: 'expense',
    category: 'Entertainment',
    amount: 92,
    note: 'Streaming subscriptions and cinema',
    date: '2026-07-06',
    createdAt: '2026-07-06T20:20:00.000Z',
  },
];

const initialFormState = {
  type: 'expense',
  category: categoryOptions.expense[0],
  amount: '',
  note: '',
  date: todayInputValue(),
};

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function safeParse(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function loadTransactions() {
  if (typeof window === 'undefined') {
    return demoTransactions;
  }

  const stored = window.localStorage.getItem(STORAGE_KEYS.transactions);
  const parsed = stored ? safeParse(stored, null) : null;

  return Array.isArray(parsed) && parsed.length > 0 ? parsed : demoTransactions;
}

function loadBudget() {
  if (typeof window === 'undefined') {
    return 5500;
  }

  const stored = window.localStorage.getItem(STORAGE_KEYS.budget);
  const parsed = stored ? Number(stored) : 5500;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5500;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatDate(value) {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatShortDate(value) {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getTotal(transactions, type) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
}

function ProgressRing({ value, label, caption, tone = 'primary' }) {
  const size = 128;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeValue = clamp(value, 0, 100);
  const dashOffset = circumference - (safeValue / 100) * circumference;

  return (
    <div className={`ring-card ring-card--${tone}`}>
      <svg className="ring-card__svg" viewBox={`0 0 ${size} ${size}`}>
        <circle className="ring-card__track" cx={size / 2} cy={size / 2} r={radius} />
        <circle
          className="ring-card__progress"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>

      <div className="ring-card__content">
        <span className="ring-card__value">{Math.round(safeValue)}%</span>
        <strong>{label}</strong>
        <p>{caption}</p>
      </div>
    </div>
  );
}

function StatCard({ label, value, detail, tone }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <span className="stat-card__label">{label}</span>
      <strong className="stat-card__value">{value}</strong>
      <span className="stat-card__detail">{detail}</span>
    </article>
  );
}

function Panel({ title, description, children, action }) {
  return (
    <section className="panel">
      <header className="panel__header">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function App() {
  const [transactions, setTransactions] = useState(() => loadTransactions());
  const [budget, setBudget] = useState(() => loadBudget());
  const [form, setForm] = useState(initialFormState);
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [budgetDraft, setBudgetDraft] = useState(String(loadBudget()));

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.budget, String(budget));
    setBudgetDraft(String(budget));
  }, [budget]);

  const incomeTotal = useMemo(() => getTotal(transactions, 'income'), [transactions]);
  const expenseTotal = useMemo(() => getTotal(transactions, 'expense'), [transactions]);
  const balance = incomeTotal - expenseTotal;
  const savingsRate = incomeTotal > 0 ? clamp((balance / incomeTotal) * 100, 0, 100) : 0;
  const budgetUsage = budget > 0 ? clamp((expenseTotal / budget) * 100, 0, 999) : 0;
  const budgetRemaining = budget - expenseTotal;
  const categoryBreakdown = useMemo(() => {
    const totals = transactions.reduce((accumulator, transaction) => {
      if (transaction.type !== 'expense') {
        return accumulator;
      }

      accumulator[transaction.category] = (accumulator[transaction.category] || 0) + Number(transaction.amount || 0);
      return accumulator;
    }, {});

    return Object.entries(totals)
      .map(([category, amount]) => ({ category, amount }))
      .sort((left, right) => right.amount - left.amount);
  }, [transactions]);

  const categoryMax = categoryBreakdown.reduce((max, item) => Math.max(max, item.amount), 1);
  const healthScore = clamp(Math.round(72 + savingsRate * 0.22 - budgetUsage * 0.18 + (balance >= 0 ? 4 : -14)), 0, 100);

  const filteredTransactions = useMemo(() => {
    const search = query.trim().toLowerCase();

    return [...transactions]
      .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
      .filter((transaction) => {
        const matchesType = filterType === 'all' || transaction.type === filterType;

        if (!search) {
          return matchesType;
        }

        const haystack = [transaction.category, transaction.note, transaction.amount, transaction.date, transaction.type]
          .join(' ')
          .toLowerCase();

        return matchesType && haystack.includes(search);
      });
  }, [filterType, query, transactions]);

  const overviewBars = useMemo(
    () => [
      { label: 'Income', value: incomeTotal, tone: 'income' },
      { label: 'Expenses', value: expenseTotal, tone: 'expense' },
      { label: 'Budget', value: budget, tone: 'budget' },
    ],
    [budget, expenseTotal, incomeTotal],
  );

  const overviewMax = overviewBars.reduce((max, item) => Math.max(max, item.value), 1);
  const recentTransactions = filteredTransactions.slice(0, 8);
  const availableCategories = categoryOptions[form.type];

  function handleSubmit(event) {
    event.preventDefault();

    const amountValue = Number(form.amount);

    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      return;
    }

    const nextTransaction = {
      id: createId(),
      type: form.type,
      category: form.category,
      amount: amountValue,
      note: form.note.trim() || (form.type === 'income' ? 'Income entry' : 'Expense entry'),
      date: form.date,
      createdAt: new Date().toISOString(),
    };

    setTransactions((current) => [nextTransaction, ...current]);
    setForm({
      type: 'expense',
      category: categoryOptions.expense[0],
      amount: '',
      note: '',
      date: todayInputValue(),
    });
  }

  function removeTransaction(transactionId) {
    setTransactions((current) => current.filter((transaction) => transaction.id !== transactionId));
  }

  function updateBudget(event) {
    event.preventDefault();

    const amountValue = Number(budgetDraft);

    if (!Number.isFinite(amountValue) || amountValue < 0) {
      return;
    }

    setBudget(amountValue);
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow">FinTrack Lite</span>
          <h1>Professional budget tracking with a calm, light interface.</h1>
          <p>
            Track income, expenses, and monthly budget goals in one polished dashboard designed for quick daily use.
          </p>
          <div className="hero__chips">
            <span>LocalStorage sync</span>
            <span>Transaction search</span>
            <span>Budget insights</span>
          </div>
        </div>

        <div className="hero__rings">
          <ProgressRing
            value={healthScore}
            label="Financial health"
            caption="A quick signal of how balanced your cash flow is this month."
            tone="primary"
          />
          <ProgressRing
            value={budgetUsage}
            label="Budget used"
            caption={budgetRemaining >= 0 ? `${formatCurrency(budgetRemaining)} still available` : `${formatCurrency(Math.abs(budgetRemaining))} over budget`}
            tone={budgetRemaining >= 0 ? 'success' : 'danger'}
          />
        </div>
      </section>

      <section className="stats-grid" aria-label="Financial summary">
        <StatCard label="Current balance" value={formatCurrency(balance)} detail="Income minus expenses" tone={balance >= 0 ? 'positive' : 'negative'} />
        <StatCard label="Total income" value={formatCurrency(incomeTotal)} detail="All credited transactions" tone="income" />
        <StatCard label="Total expenses" value={formatCurrency(expenseTotal)} detail="All spending this cycle" tone="expense" />
        <StatCard label="Savings rate" value={`${Math.round(savingsRate)}%`} detail="Balance compared with income" tone="neutral" />
      </section>

      <div className="dashboard-grid">
        <div className="dashboard-grid__main">
          <Panel title="Add transaction" description="Log income or spending in a single form. The entry is saved instantly.">
            <form className="transaction-form" onSubmit={handleSubmit}>
              <div className="field-group field-group--compact">
                <label>
                  Type
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        type: event.target.value,
                        category: categoryOptions[event.target.value][0],
                      }))
                    }
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </label>

                <label>
                  Category
                  <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
                    {availableCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="field-group field-group--compact">
                <label>
                  Amount
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={form.amount}
                    onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
                  />
                </label>

                <label>
                  Date
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                  />
                </label>
              </div>

              <label>
                Note
                <input
                  type="text"
                  placeholder="Short context for this entry"
                  value={form.note}
                  onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                />
              </label>

              <div className="form-actions">
                <button type="submit" className="button button--primary">
                  Save transaction
                </button>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() =>
                    setForm({
                      type: 'expense',
                      category: categoryOptions.expense[0],
                      amount: '',
                      note: '',
                      date: todayInputValue(),
                    })
                  }
                >
                  Reset form
                </button>
              </div>
            </form>
          </Panel>

          <Panel
            title="Transaction history"
            description="Search, filter, and remove entries without leaving the dashboard."
            action={
              <div className="filters">
                <input
                  type="search"
                  placeholder="Search note, category, amount"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <select value={filterType} onChange={(event) => setFilterType(event.target.value)}>
                  <option value="all">All</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </div>
            }
          >
            <div className="transaction-list">
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction) => (
                  <article key={transaction.id} className="transaction-item">
                    <div className={`transaction-item__type transaction-item__type--${transaction.type}`}>
                      {transaction.type}
                    </div>
                    <div className="transaction-item__body">
                      <div className="transaction-item__heading">
                        <h3>{transaction.category}</h3>
                        <strong>{formatCurrency(transaction.amount)}</strong>
                      </div>
                      <p>{transaction.note}</p>
                      <span>{formatDate(transaction.date)}</span>
                    </div>
                    <button type="button" className="transaction-item__delete" onClick={() => removeTransaction(transaction.id)}>
                      Delete
                    </button>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <h3>No matches found</h3>
                  <p>Try a broader search term or switch back to the full transaction list.</p>
                </div>
              )}
            </div>
          </Panel>
        </div>

        <aside className="dashboard-grid__side">
          <Panel title="Budget control" description="Set a monthly target and see how much runway remains.">
            <form className="budget-form" onSubmit={updateBudget}>
              <label>
                Monthly budget
                <input type="number" min="0" step="1" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} />
              </label>
              <button type="submit" className="button button--primary button--full">
                Update budget
              </button>
            </form>

            <div className="budget-summary">
              <div>
                <span>Budget remaining</span>
                <strong className={budgetRemaining >= 0 ? 'is-positive' : 'is-negative'}>
                  {budgetRemaining >= 0 ? formatCurrency(budgetRemaining) : `-${formatCurrency(Math.abs(budgetRemaining))}`}
                </strong>
              </div>
              <div>
                <span>Usage</span>
                <strong>{Math.round(budgetUsage)}%</strong>
              </div>
            </div>

            <div className="progress-bar" aria-hidden="true">
              <div className="progress-bar__fill" style={{ width: `${clamp(budgetUsage, 0, 100)}%` }} />
            </div>
          </Panel>

          <Panel title="Spending breakdown" description="The largest expense categories are shown first.">
            <div className="category-list">
              {categoryBreakdown.length > 0 ? (
                categoryBreakdown.map((item) => {
                  const width = (item.amount / categoryMax) * 100;

                  return (
                    <div key={item.category} className="category-item">
                      <div className="category-item__header">
                        <span>{item.category}</span>
                        <strong>{formatCurrency(item.amount)}</strong>
                      </div>
                      <div className="progress-bar progress-bar--soft" aria-hidden="true">
                        <div className="progress-bar__fill progress-bar__fill--accent" style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-state empty-state--compact">
                  <h3>No expense data yet</h3>
                  <p>Add an expense to see category analytics here.</p>
                </div>
              )}
            </div>
          </Panel>

          <Panel title="Income vs expense" description="A quick snapshot of cash flow versus the spending target.">
            <div className="bar-chart" aria-label="Income versus expense overview">
              {overviewBars.map((item) => (
                <div key={item.label} className="bar-chart__item">
                  <span>{item.label}</span>
                  <div className="bar-chart__track">
                    <div
                      className={`bar-chart__fill bar-chart__fill--${item.tone}`}
                      style={{ height: `${(item.value / overviewMax) * 100}%` }}
                    />
                  </div>
                  <strong>{formatCurrency(item.value)}</strong>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Financial notes" description="A compact view of the current month’s operating picture.">
            <ul className="insight-list">
              <li>
                <span>Net position</span>
                <strong className={balance >= 0 ? 'is-positive' : 'is-negative'}>{formatCurrency(balance)}</strong>
              </li>
              <li>
                <span>Latest entry</span>
                <strong>{recentTransactions[0] ? formatShortDate(recentTransactions[0].date) : 'N/A'}</strong>
              </li>
              <li>
                <span>Tracked items</span>
                <strong>{transactions.length}</strong>
              </li>
            </ul>
          </Panel>
        </aside>
      </div>
    </main>
  );
}

export default App;
