import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, RouterProvider, useRouteError } from 'react-router-dom'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { RequireAdmin } from '@/components/layout/RequireAdmin'
import { FullPageLoader } from '@/components/shared/FullPageLoader'
import { ErrorState } from '@/components/shared/ErrorState'

const LoginPage = lazy(() => import('@/pages/LoginPage'))
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const PartsPage = lazy(() => import('@/pages/public/PartsPage'))
const ProductDetailPage = lazy(() => import('@/pages/public/ProductDetailPage'))
const OverviewPage = lazy(() => import('@/pages/admin/OverviewPage'))
const ProductsPage = lazy(() => import('@/pages/admin/ProductsPage'))
const ProductFormPage = lazy(() => import('@/pages/admin/ProductFormPage'))
const CompaniesPage = lazy(() => import('@/pages/admin/CompaniesPage'))
const CategoriesPage = lazy(() => import('@/pages/admin/CategoriesPage'))
const VehiclesPage = lazy(() => import('@/pages/admin/VehiclesPage'))
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'))

const page = (node: ReactNode) => <Suspense fallback={<FullPageLoader />}>{node}</Suspense>

function RouteError() {
  const error = useRouteError()
  const chunkFailed = error instanceof Error && /dynamically imported module|Importing a module script failed/i.test(error.message)
  return (
    <div className="mx-auto max-w-lg p-8">
      <ErrorState
        error={chunkFailed ? 'A new version of the app was deployed. Reload the page to continue.' : error}
        onRetry={() => window.location.reload()}
      />
    </div>
  )
}

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: page(<HomePage />) },
          { path: 'parts', element: page(<PartsPage />) },
          { path: 'parts/:id', element: page(<ProductDetailPage />) },
        ],
      },
      { path: 'login', element: page(<LoginPage />) },
      { path: 'reset-password', element: page(<ResetPasswordPage />) },
      {
        path: 'admin',
        element: (
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        ),
        children: [
          { index: true, element: page(<OverviewPage />) },
          { path: 'products', element: page(<ProductsPage />) },
          { path: 'products/new', element: page(<ProductFormPage />) },
          { path: 'products/:id/edit', element: page(<ProductFormPage />) },
          { path: 'companies', element: page(<CompaniesPage />) },
          { path: 'categories', element: page(<CategoriesPage />) },
          { path: 'vehicles', element: page(<VehiclesPage />) },
          { path: 'settings', element: page(<SettingsPage />) },
        ],
      },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
