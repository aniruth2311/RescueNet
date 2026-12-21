
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";

// Authentication
import { AuthProvider } from "./context/AuthContext";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

// Landing Page
import LandingPage from "./pages/LandingPage";

// Protected Routes
import ProtectedRoute from "./routes/ProtectedRoute";
import VirtualCityPage from "./pages/admin/VirtualCityPage";

// Dashboard
import DashboardPlaceholder from "./components/common/DashboardPlaceholder";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminLayout from "./layouts/AdminLayout";

// Incident Management Pages
import IncidentsPage from "./pages/user/IncidentsPage";
import IncidentsManagementPage from "./pages/admin/IncidentsManagementPage";
import RescueIncidentsPage from "./pages/rescue/RescueIncidentsPage";
import RescueDashboardPage from "./pages/rescue/RescueDashboardPage";

// Rescue Management
import RescueManagementPage from "./pages/admin/RescueManagementPage";
import ResourceShelterManagementPage from "./pages/admin/ResourceShelterManagementPage";

// Incident Details
import IncidentDetailsPage from "./pages/IncidentDetailsPage";
import DisasterMapPage from "./pages/admin/DisasterMapPage";

// AI Chatbot
import ChatbotPage from "./pages/chatbot/ChatbotPage";

// ==========================================
// 404 PAGE
// ==========================================

function NotFound() {
  return (
    <div className="not-found">
      <h1>404</h1>

      <h2>Page Not Found</h2>

      <p>The page you are looking for does not exist.</p>

      <Link to="/">
        Return to RescueNet
      </Link>
    </div>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* =================================
              PUBLIC ROUTES
          ================================= */}

          <Route
            path="/"
            element={<LandingPage />}
          />

          <Route
            path="/login/:role"
            element={<LoginPage />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />


          {/* =================================
              USER PROTECTED ROUTES
          ================================= */}

          <Route
            element={
              <ProtectedRoute allowedRoles={["USER"]} />
            }
          >
            <Route
              path="/user/dashboard"
              element={
                <DashboardPlaceholder
                  title="User Dashboard"
                  description="Welcome to your RescueNet user portal."
                />
              }
            />

            {/* User AI Chatbot */}
            <Route
              path="/user/chatbot"
              element={<ChatbotPage />}
            />

            <Route
              path="/user/incidents"
              element={<IncidentsPage />}
            />

            {/* User Incident Details */}
            <Route
              path="/user/incidents/:incidentId"
              element={<IncidentDetailsPage role="USER" />}
            />
          </Route>


          {/* =================================
              ADMIN PROTECTED ROUTES
          ================================= */}

          <Route
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]} />
            }
          >
            <Route element={<AdminLayout />}>

              <Route
                path="/admin/dashboard"
                element={<AdminDashboard />}
              />

              {/* Admin AI Chatbot */}
              <Route
                path="/admin/chatbot"
                element={<ChatbotPage />}
              />

              <Route
                path="/admin/incidents"
                element={<IncidentsManagementPage />}
              />

              {/* Admin Incident Details */}
              <Route
                path="/admin/incidents/:incidentId"
                element={<IncidentDetailsPage role="ADMIN" />}
              />

              <Route
                path="/admin/disaster-map"
                element={<DisasterMapPage />}
              />

              <Route
                path="/admin/virtual-city"
                element={<VirtualCityPage />}
              />

              {/* Admin Rescue Management */}
              <Route
                path="/admin/rescue-management"
                element={<RescueManagementPage />}
              />

              {/* Admin Resource & Shelter Management */}
              <Route
                path="/admin/resource-shelter-management"
                element={<ResourceShelterManagementPage />}
              />

            </Route>
          </Route>


          {/* =================================
              RESCUE TEAM PROTECTED ROUTES
          ================================= */}

          <Route
            element={
              <ProtectedRoute allowedRoles={["RESCUE_TEAM"]} />
            }
          >
            <Route
              path="/rescue/dashboard"
              element={<RescueDashboardPage />}
            />

            <Route
              path="/rescue/incidents"
              element={<RescueIncidentsPage />}
            />

            <Route
              path="/rescue/incidents/:incidentId"
              element={<IncidentDetailsPage role="RESCUE_TEAM" />}
            />
          </Route>


          {/* =================================
              NOT FOUND
          ================================= */}

          <Route
            path="*"
            element={<NotFound />}
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
