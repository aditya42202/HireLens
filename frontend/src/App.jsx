import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import useAuthStore from "./store/authStore";
import { initializeSocket } from "./services/socket";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import CandidateDashboard from "./pages/CandidateDashboard";
import InterviewerDashboard from "./pages/InterviewerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import CreateInterview from "./pages/CreateInterview";
import InterviewPage from "./pages/InterviewPage";
import ResumeChecker from "./pages/ResumeChecker/ResumeChecker";
import QuizPractice from "./pages/QuizPractice/QuizPractice";
import QuizManagement from "./pages/QuizManagement/QuizManagement";
import CandidateReports from "./pages/CandidateReports";
import CandidateReportDetail from "./pages/CandidateReportDetail";
import QuizResult from "./pages/QuizResult";
import ProfilePage from "./pages/ProfilePage";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import CookiePolicy from "./pages/CookiePolicy";
import AboutUs from "./pages/AboutUs";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import Blog from "./pages/Blog";
import Careers from "./pages/Careers";

function AppContent() {
  const { token, hydrateUser } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  useEffect(() => {
    if (token) {
      initializeSocket(token);
    }
  }, [token]);

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: "18px",
            background: "rgba(255,255,255,0.96)",
            color: "#111827",
            border: "1px solid #e5e7eb",
            boxShadow: "0 16px 36px rgba(15, 23, 42, 0.14)",
            fontSize: "15px",
            fontWeight: 600,
            padding: "14px 18px",
          },
          success: {
            style: {
              background: "rgba(255,255,255,0.96)",
              border: "1px solid #e5e7eb",
            },
            iconTheme: {
              primary: "#22c55e",
              secondary: "#ffffff",
            },
          },
          error: {
            style: {
              background: "rgba(255,255,255,0.96)",
              border: "1px solid #f1f5f9",
            },
            iconTheme: {
              primary: "#ef4444",
              secondary: "#ffffff",
            },
          },
        }}
      />
      {![
        "/",
        "/signup",
        "/login",
        "/forgot-password",
        "/reset-password",
        "/privacy-policy",
        "/terms-of-service",
        "/cookie-policy",
        "/about-us",
        "/contact",
        "/faq",
        "/blog",
        "/careers",
      ].includes(location.pathname) && <Navbar />}

      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/cookie-policy" element={<CookiePolicy />} />
        <Route path="/about-us" element={<AboutUs />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/careers" element={<Careers />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard/candidate"
          element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/interviewer"
          element={
            <ProtectedRoute requiredRole="interviewer">
              <InterviewerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/recruiter"
          element={
            <ProtectedRoute requiredRole="recruiter">
              <InterviewerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recruiter/interviews"
          element={
            <ProtectedRoute requiredRole="interviewer">
              <InterviewerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recruiter/interviews/create"
          element={
            <ProtectedRoute requiredRole="interviewer">
              <CreateInterview />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recruiter/interviews/:id"
          element={
            <ProtectedRoute requiredRole="interviewer">
              <InterviewPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recruiter/interviews/:interviewId/report/:candidateId"
          element={
            <ProtectedRoute requiredRole={["interviewer", "admin"]}>
              <CandidateReportDetail />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/interviews"
          element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/interviews/:id"
          element={
            <ProtectedRoute requiredRole="candidate">
              <InterviewPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/interviews/:id/report"
          element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateReportDetail isMyReport />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/create-interview"
          element={
            <ProtectedRoute requiredRole="interviewer">
              <CreateInterview />
            </ProtectedRoute>
          }
        />

        <Route
          path="/interview/:interviewId"
          element={
            <ProtectedRoute>
              <InterviewPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/resume-checker"
          element={
            <ProtectedRoute requiredRole="candidate">
              <ResumeChecker />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-report"
          element={
            <ProtectedRoute requiredRole="candidate">
              <CandidateReportDetail isMyReport />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate-reports"
          element={
            <ProtectedRoute requiredRole={["interviewer", "admin"]}>
              <CandidateReports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate-reports/:candidateId"
          element={
            <ProtectedRoute requiredRole={["interviewer", "admin"]}>
              <CandidateReportDetail />
            </ProtectedRoute>
          }
        />

        <Route
          path="/practice"
          element={
            <ProtectedRoute requiredRole="candidate">
              <QuizPractice />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-quiz-report"
          element={
            <ProtectedRoute requiredRole="candidate">
              <QuizResult />
            </ProtectedRoute>
          }
        />

        <Route
          path="/quiz-management"
          element={
            <ProtectedRoute requiredRole={["admin", "interviewer"]}>
              <QuizManagement />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
