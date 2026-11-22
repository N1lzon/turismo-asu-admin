import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
} from 'react-router-dom'
import AuthProvider from './context/AuthProvider'
import FeedbackProvider from './context/FeedbackProvider'
import Logout from './components/Logout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminLayout from './layouts/AdminLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import PlacesPage from './pages/PlacesPage'
import PlaceEditPage from './pages/PlaceEditPage'
import RoutesPage from './pages/RoutesPage'
import RouteEditPage from './pages/RouteEditPage'
import ReportsPage from './pages/ReportsPage'
import MetricsEditPage from './pages/MetricsEditPage'
import TestPage from './pages/TestPage'

// Data router: lo necesita useBlocker para avisar de cambios sin guardar
const router = createBrowserRouter(createRoutesFromElements(
  <>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/salir" element={<Logout />} />
    <Route
      element={
        <ProtectedRoute>
          <AdminLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<DashboardPage />} />
      <Route path="lugares" element={<PlacesPage />} />
      <Route path="lugares/:id" element={<PlaceEditPage />} />
      <Route path="rutas" element={<RoutesPage />} />
      <Route path="rutas/:id" element={<RouteEditPage />} />
      <Route path="reportes" element={<ReportsPage />} />
      <Route path="reportes/editar-metricas" element={<MetricsEditPage />} />
      <Route path="pruebas" element={<TestPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </>,
))

export default function App() {
  return (
    <AuthProvider>
      <FeedbackProvider>
        <RouterProvider router={router} />
      </FeedbackProvider>
    </AuthProvider>
  )
}
