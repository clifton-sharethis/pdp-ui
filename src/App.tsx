import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AlertCircle, CheckCircle } from "lucide-react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Toaster } from "sonner";

import { AuthProvider } from "./contexts/Auth";
import { ConfirmDialogProvider } from "./contexts/ConfirmDialog";
import { FreeTrial } from "./pages/auth/FreeTrial";
import { FreeTrialDenied } from "./pages/auth/FreeTrialDenied";
import { FreeTrialSuccess } from "./pages/auth/FreeTrialSuccess";
import { Invitations } from "./pages/auth/Invitations";
import { AuthPagesLayout } from "./pages/auth/Layout";
import { Login } from "./pages/auth/Login";
import { OAuth } from "./pages/auth/OAuth";
import { RecoverPassword } from "./pages/auth/RecoverPassword";
import { Register } from "./pages/auth/Register";
import { RegisterInfo } from "./pages/auth/RegisterInfo";
import { ResetPassword } from "./pages/auth/ResetPassword";
import { Assistant } from "./pages/authenticated/conversation/assistant";
import { AudienceDelivery } from "./pages/authenticated/conversation/audience-delivery";
import { CustomInsights } from "./pages/authenticated/conversation/custom-insights";
import { ConversationLayout } from "./pages/authenticated/conversation/layout";
import { Conversations } from "./pages/authenticated/Conversations";
import { DataSources } from "./pages/authenticated/DataSources";
import { Deliveries } from "./pages/authenticated/Deliveries";
import { Destinations } from "./pages/authenticated/Destinations";
import { AuthenticatedLayout } from "./pages/authenticated/Layout";
import { OrganizationsPage } from "./pages/authenticated/organization";
import { UpgradePlanLoggedIn } from "./pages/authenticated/UpgradePlan";
import { User } from "./pages/authenticated/user";
import { RequestEnterprise } from "./pages/RequestEnterprise";
import { RequestEnterpriseSuccess } from "./pages/RequestEnterpriseSuccess";
import { RequestFreeTrial } from "./pages/RequestFreeTrial";
import { TrialExpired } from "./pages/TrialExpired";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnReconnect: false,
      retry: 2,
    },
  },
});

function App() {
  return (
    <div className="h-full">
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ConfirmDialogProvider>
              <Toaster
                className="toast group"
                closeButton={true}
                toastOptions={{
                  classNames: {
                    success: "border-2 border-royal-light",
                    error: "border-2 border-red-500",
                    closeButton:
                      "group-[.toast]:bg-white border-2 border-[inherit] hover:!border-[inherit]",
                  },
                }}
                icons={{
                  success: (
                    <CheckCircle size={20} className="text-royal-light mr-2" />
                  ),
                  error: (
                    <AlertCircle size={20} className="text-red-500 mr-2" />
                  ),
                }}
              />
              <Routes>
                <Route
                  path="/"
                  element={<Navigate to="/conversations" replace />}
                />
                <Route path="/oauth" element={<OAuth />} />
                <Route
                  path="/request-free-trial"
                  element={<RequestFreeTrial />}
                />
                <Route
                  path="/request-enterprise"
                  element={<RequestEnterprise />}
                />
                <Route
                  path="/request-enterprise/success"
                  element={<RequestEnterpriseSuccess />}
                />
                <Route path="/trial-expired" element={<TrialExpired />} />

                <Route element={<AuthenticatedLayout />}>
                  <Route path="/conversations">
                    <Route index element={<Conversations />} />
                    <Route
                      path="/conversations/:id"
                      element={<ConversationLayout />}
                    >
                      <Route
                        path="/conversations/:id/assistant"
                        element={<Assistant />}
                      />
                      <Route
                        path="/conversations/:id/audience-delivery"
                        element={<AudienceDelivery />}
                      />
                      <Route
                        path="/conversations/:id/custom-insights"
                        element={<CustomInsights />}
                      />
                    </Route>
                  </Route>
                  <Route path="/organization" element={<OrganizationsPage />} />
                  <Route path="/user" element={<User />} />
                  <Route
                    path="/upgrade-plan"
                    element={<UpgradePlanLoggedIn />}
                  />
                  <Route path="/destination" element={<Destinations />} />
                  <Route path="/data-source" element={<DataSources />} />
                  <Route path="/deliveries" element={<Deliveries />} />
                  <Route
                    path="/audience"
                    element={<Navigate to="/deliveries" replace />}
                  />
                </Route>

                <Route element={<AuthPagesLayout />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/register/info" element={<RegisterInfo />} />
                  <Route
                    path="/recover-password"
                    element={<RecoverPassword />}
                  />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/invitations" element={<Invitations />} />
                  <Route path="/free-trial" element={<FreeTrial />} />
                  <Route
                    path="/free-trial/success"
                    element={<FreeTrialSuccess />}
                  />
                  <Route
                    path="/free-trial/denied"
                    element={<FreeTrialDenied />}
                  />
                </Route>
              </Routes>
            </ConfirmDialogProvider>
          </AuthProvider>
        </QueryClientProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
