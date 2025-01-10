import { BrowserRouter, Route, Routes } from "react-router";
import Home from "./pages/Home";
import { AuthPagesLayout } from "./pages/auth/Layout";
import { Login } from "./pages/auth/Login";
import { AuthProvider } from "./contexts/Auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Register } from "./pages/auth/Register";
import { RegisterInfo } from "./pages/auth/RegisterInfo";
import { OAuth } from "./pages/auth/OAuth";
import { FreeTrial } from "./pages/auth/FreeTrial";
import { FreeTrialSuccess } from "./pages/auth/FreeTrialSuccess";
import { FreeTrialDenied } from "./pages/auth/FreeTrialDenied";
import { RequestFreeTrial } from "./pages/RequestFreeTrial";
import { RequestEnterprise } from "./pages/RequestEnterprise";
import { RequestEnterpriseSuccess } from "./pages/RequestEnterpriseSuccess";
import { TrialExpired } from "./pages/TrialExpired";
import { ConfirmDialogProvider } from "./contexts/ConfirmDialog";
import { Toaster } from "sonner";
import { AlertCircle, CheckCircle } from "lucide-react";
import { RecoverPassword } from "./pages/auth/RecoverPassword";
import { ResetPassword } from "./pages/auth/ResetPassword";
import { Invitations } from "./pages/auth/Invitations";
import { AuthenticatedLayout } from "./pages/authenticated/Layout";
import { Conversations } from "./pages/authenticated/Conversations";
import ConversationLayout from "./pages/authenticated/conversation/layout";
import { Assistant } from "./pages/authenticated/conversation/assistant";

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
    <div className="min-h-screen flex flex-col">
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
                <Route path="/" element={<Home />} />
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
                    </Route>
                  </Route>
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
