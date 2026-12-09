import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute } from './auth/RouteGuards'
import AppLayout from './components/layout/AppLayout'
import AccountsPage from './features/accounts/AccountsPage'
import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import BillsPage from './features/bills/BillsPage'
import RecurringPage from './features/recurring/RecurringPage'
import BudgetsPage from './features/budgets/BudgetsPage'
import CategoriesPage from './features/categories/CategoriesPage'
import DashboardPage from './features/dashboard/DashboardPage'
import SavingsGoalsPage from './features/goals/SavingsGoalsPage'
import GoalDetailsPage from './features/goals/GoalDetailsPage'
import ModulePlaceholder from './features/placeholder/ModulePlaceholder'
import ReportsPage from './features/reports/ReportsPage'
import SettingsPage from './features/settings/SettingsPage'
import TransactionsPage from './features/transactions/TransactionsPage'

function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="budgets" element={<BudgetsPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="recurring" element={<RecurringPage />} />
          <Route path="bills" element={<BillsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="goals" element={<SavingsGoalsPage />} />
          <Route path="goals/:goalId" element={<GoalDetailsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<ModulePlaceholder title="Page not found" />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
