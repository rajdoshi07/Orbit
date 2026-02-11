import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { BudgetBookProvider } from "@/contexts/BudgetBookContext";
import { lazy, Suspense } from "react";
import { BackButtonHandler } from "./components/BackButtonHandler";
import PageLoader from "./components/PageLoader";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { AppUrlListener } from "./components/AppUrlListener";
import { NetworkStatusManager } from "./components/NetworkStatusManager";

// Lazy load pages
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Transactions = lazy(() => import("./pages/Transactions"));
const RecurringTransactions = lazy(() => import("./pages/RecurringTransactions"));
const AcceptInvite = lazy(() => import("./pages/AcceptInvite").then(m => ({ default: m.AcceptInvite })));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

// Protected route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    // Preserve the current location to redirect back after login
    const currentPath = window.location.pathname + window.location.search;
    return <Navigate to={`/?redirect=${encodeURIComponent(currentPath)}`} replace />;
  }

  return <>{children}</>;
};

const PushNotificationManager = ({ children }: { children: React.ReactNode }) => {
  usePushNotifications();
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <BudgetBookProvider>
        <PushNotificationManager>
          <NetworkStatusManager>
            <TooltipProvider>
              <Toaster />
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AppUrlListener />
                <BackButtonHandler />
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route path="/" element={<Auth />} />
                    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                    <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
                    <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
                    <Route path="/recurring-transactions" element={<ProtectedRoute><RecurringTransactions /></ProtectedRoute>} />
                    <Route path="/accept-invite" element={<ProtectedRoute><AcceptInvite /></ProtectedRoute>} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </NetworkStatusManager>
        </PushNotificationManager>
      </BudgetBookProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
