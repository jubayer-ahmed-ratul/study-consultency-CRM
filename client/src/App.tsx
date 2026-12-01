import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CrmShell } from './components/CrmShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ApplicationsTrackerPage } from './features/applications/ApplicationsTrackerPage';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { LeadInboxPage } from './features/leads/LeadInboxPage';
import { PipelinePage } from './features/pipeline/PipelinePage';
import { SettingsPage } from './features/settings/SettingsPage';
import { Student360Page } from './features/students/Student360Page';
import { StudentsDirectoryPage } from './features/students/StudentsDirectoryPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <CrmShell />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/leads" element={<LeadInboxPage />} />
              <Route path="/pipeline" element={<PipelinePage />} />
              <Route path="/students" element={<StudentsDirectoryPage />} />
              <Route path="/students/:id" element={<Student360Page />} />
              <Route
                path="/applications"
                element={<ApplicationsTrackerPage />}
              />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
