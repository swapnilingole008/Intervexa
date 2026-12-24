import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import LandingPage from './pages/LandingPage.jsx'
import SignIn from './pages/SignIn.jsx'
import SignUp from './pages/SignUp.jsx'
import Dashboard from './pages/Dashboard.jsx'
import InterviewSetup from './pages/InterviewSetup.jsx'
import InterviewSession from './pages/InterviewSession.jsx'
import InterviewHistory from './pages/InterviewHistory.jsx'
import CodingPractice from './pages/CodingPractice.jsx'
import CodingWorkspace from './pages/CodingWorkspace.jsx'
import Profile from './pages/Profile.jsx'
import AccountSettings from './pages/AccountSettings.jsx'
import Performance from './pages/Performance.jsx'
import LearningPath from './pages/LearningPath.jsx'
import Placeholder from './pages/Placeholder.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Routes>
          {/* Public Landing & Auth Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Dedicated Fullscreen LeetCode-style Problem Workspace */}
          <Route
            path="/coding-practice/problem/:id"
            element={
              <ProtectedRoute>
                <CodingWorkspace />
              </ProtectedRoute>
            }
          />

          {/* Main Authenticated App Layout with Sidebar & Navbar */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/mock-interview" element={<InterviewSetup />} />
            <Route path="/mock-interview/session" element={<InterviewSession />} />
            <Route path="/coding-practice" element={<CodingPractice />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/learning-path" element={<LearningPath />} />
            <Route path="/interview-history" element={<InterviewHistory />} />
            <Route path="/my-profile" element={<Profile />} />
            <Route path="/settings" element={<AccountSettings />} />
            <Route path="/:slug" element={<Placeholder />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ErrorBoundary>
  )
}
