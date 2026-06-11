import { QueryClientProvider } from "@tanstack/react-query";
import { AlertCircle, CheckCircle } from "lucide-react";
import { lazy, Suspense } from "react";
import { HelmetProvider, Helmet } from "react-helmet-async";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Toaster } from "sonner";

import { queryClient } from "@/lib/queryClient";

import { BlockWhenFlag } from "./components/BlockWhenFlag";
import { AuthProvider } from "./contexts/Auth";
import { ConfirmDialogProvider } from "./contexts/ConfirmDialog";
import { Invitations } from "./pages/auth/Invitations";
import { AuthPagesLayout } from "./pages/auth/Layout";
import { Login } from "./pages/auth/Login";
import { NotAuthorized } from "./pages/auth/NotAuthorized";
import { OAuth } from "./pages/auth/OAuth";
import { RecoverPassword } from "./pages/auth/RecoverPassword";
import { Register } from "./pages/auth/Register";
import { RegisterInfo } from "./pages/auth/RegisterInfo";
import { ResetPassword } from "./pages/auth/ResetPassword";
const ApiDocsPage = lazy(() => import("./pages/authenticated/api-docs"));
import { ApiKeysPage } from "./pages/authenticated/api-keys";
import { CsmChartDetailView } from "./pages/authenticated/contextual-similarity/CsmChartDetailView";
import { ContextualSimilarityDetailPage } from "./pages/authenticated/ContextualSimilarityDetailPage";
import { ContextualSimilarityPage } from "./pages/authenticated/ContextualSimilarityPage";
import { Assistant } from "./pages/authenticated/conversation/assistant";
import { AudienceDelivery } from "./pages/authenticated/conversation/audience-delivery";
import { CustomInsights } from "./pages/authenticated/conversation/custom-insights";
import { ChartDetailView } from "./pages/authenticated/conversation/custom-insights/ChartDetailView";
import { ConversationLayout } from "./pages/authenticated/conversation/layout";
import { Conversations } from "./pages/authenticated/Conversations";
import DatasetDetailPage from "./pages/authenticated/DatasetDetailPage";
import { DatasetsPage } from "./pages/authenticated/DatasetsPage";
import { DataSources } from "./pages/authenticated/DataSources";
import { Deliveries } from "./pages/authenticated/Deliveries";
import { Destinations } from "./pages/authenticated/Destinations";
import LookalikeModelsV2Page from "./pages/authenticated/LookalikeModelsV2Page";
import LookalikeModelBatchDetailPage from "./pages/authenticated/lookalike-models-v2/LookalikeModelBatchDetailPage";
import LookalikeModelV2DetailPage from "./pages/authenticated/lookalike-models-v2/LookalikeModelV2DetailPage";
import Article from "./pages/authenticated/help/Article";
import GuidePage from "./pages/authenticated/help/index";
import HelpLayout from "./pages/authenticated/help/Layout";
import { Home } from "./pages/authenticated/Home";
import { AuthenticatedLayout } from "./pages/authenticated/Layout";
import { OrganizationsPage } from "./pages/authenticated/organization";
import { TaxonomyDetailPage } from "./pages/authenticated/TaxonomyDetailPage";
import { TaxonomyManagementPage } from "./pages/authenticated/TaxonomyManagementPage";
import { UpgradePlanLoggedIn } from "./pages/authenticated/UpgradePlan";
import { User } from "./pages/authenticated/user";
import Changelog from "./pages/changelog/index.mdx";
import { ChangelogLayout } from "./pages/changelog/Layout";
import { RequestEnterprise } from "./pages/RequestEnterprise";
import { RequestEnterpriseSuccess } from "./pages/RequestEnterpriseSuccess";
import { TrialExpired } from "./pages/TrialExpired";
import { MDXContentProvider } from "./providers/MDXProvider";

function App() {
  return (
    <div className="h-full">
      <BrowserRouter>
        <HelmetProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ConfirmDialogProvider>
                <MDXContentProvider>
                  <Toaster
                    className="toast group"
                    closeButton={true}
                    toastOptions={{
                      duration: 10000,
                      classNames: {
                        success: "border-2 border-royal-light",
                        error: "border-2 border-red-500",
                        closeButton:
                          "group-[.toast]:bg-white border-2 border-[inherit] hover:!border-[inherit]",
                      },
                    }}
                    icons={{
                      success: (
                        <CheckCircle
                          size={20}
                          className="text-royal-light mr-2"
                        />
                      ),
                      error: (
                        <AlertCircle size={20} className="text-red-500 mr-2" />
                      ),
                    }}
                  />
                  <Routes>
                    <Route
                      path="/"
                      element={
                        <>
                          <Helmet>
                            <title>Predactiv Data Platform - Home</title>
                          </Helmet>
                          <Navigate to="/home" replace />
                        </>
                      }
                    />
                    <Route
                      path="/oauth"
                      element={
                        <>
                          <Helmet>
                            <title>
                              Predactiv Data Platform - OAuth Authentication
                            </title>
                            <meta
                              name="description"
                              content="Authenticate with your preferred OAuth provider to access Predactiv Data Platform services."
                            />
                            <meta
                              property="og:title"
                              content="Predactiv Data Platform - OAuth Authentication"
                            />
                            <meta
                              property="og:description"
                              content="Authenticate with your preferred OAuth provider to access Predactiv Data Platform services."
                            />
                          </Helmet>
                          <OAuth />
                        </>
                      }
                    />
                    <Route
                      path="/request-enterprise"
                      element={
                        <>
                          <Helmet>
                            <title>
                              Predactiv Data Platform - Request Enterprise
                            </title>
                            <meta
                              name="description"
                              content="Discover Predactiv Data Platform's enterprise solutions for your business needs."
                            />
                            <meta
                              property="og:title"
                              content="Predactiv Data Platform - Request Enterprise"
                            />
                            <meta
                              property="og:description"
                              content="Discover Predactiv Data Platform's enterprise solutions for your business needs."
                            />
                          </Helmet>
                          <RequestEnterprise />
                        </>
                      }
                    />
                    <Route
                      path="/request-enterprise/success"
                      element={
                        <>
                          <Helmet>
                            <title>
                              Predactiv Data Platform - Enterprise Request
                              Submitted
                            </title>
                            <meta
                              name="description"
                              content="Thank you for your interest in Predactiv Data Platform Enterprise. We'll be in touch soon."
                            />
                            <meta
                              property="og:title"
                              content="Predactiv Data Platform - Enterprise Request Submitted"
                            />
                            <meta
                              property="og:description"
                              content="Thank you for your interest in Predactiv Data Platform Enterprise. We'll be in touch soon."
                            />
                          </Helmet>
                          <RequestEnterpriseSuccess />
                        </>
                      }
                    />
                    <Route
                      path="/trial-expired"
                      element={
                        <>
                          <Helmet>
                            <title>
                              Predactiv Data Platform - Trial Expired
                            </title>
                            <meta
                              name="description"
                              content="Your trial period has ended. Upgrade your plan to continue using Predactiv Data Platform."
                            />
                            <meta
                              property="og:title"
                              content="Predactiv Data Platform - Trial Expired"
                            />
                            <meta
                              property="og:description"
                              content="Your trial period has ended. Upgrade your plan to continue using Predactiv Data Platform."
                            />
                          </Helmet>
                          <TrialExpired />
                        </>
                      }
                    />

                    <Route element={<AuthenticatedLayout />}>
                      <Route path="/home" element={<Home />} />
                      <Route path="/help/*" element={<HelpLayout />}>
                        <Route index element={<GuidePage />} />
                        <Route path="*" element={<Article />} />
                      </Route>

                      <Route
                        element={
                          <BlockWhenFlag flag="disable_audience_builder" />
                        }
                      >
                      <Route path="/conversations">
                        <Route
                          index
                          element={
                            <>
                              <Helmet>
                                <title>
                                  Predactiv Data Platform - Conversations
                                </title>
                              </Helmet>
                              <Conversations />
                            </>
                          }
                        />
                        <Route
                          path="/conversations/:id"
                          element={<ConversationLayout />}
                        >
                          <Route
                            path="/conversations/:id/assistant"
                            element={
                              <>
                                <Helmet>
                                  <title>
                                    Predactiv Data Platform - Assistant
                                  </title>
                                </Helmet>
                                <Assistant />
                              </>
                            }
                          />
                          <Route
                            path="/conversations/:id/audience-delivery"
                            element={
                              <>
                                <Helmet>
                                  <title>
                                    Predactiv Data Platform - Audience Delivery
                                  </title>
                                </Helmet>
                                <AudienceDelivery />
                              </>
                            }
                          />
                          <Route
                            path="/conversations/:id/custom-insights"
                            element={
                              <>
                                <Helmet>
                                  <title>
                                    Predactiv Data Platform - Insights
                                  </title>
                                </Helmet>
                                <CustomInsights />
                              </>
                            }
                          />
                          <Route
                            path="/conversations/:id/custom-insights/:chartId"
                            element={
                              <>
                                <Helmet>
                                  <title>
                                    Predactiv Data Platform - Chart Detail
                                  </title>
                                </Helmet>
                                <ChartDetailView />
                              </>
                            }
                          />
                        </Route>
                      </Route>
                      </Route>
                      <Route
                        path="/organization"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Organization
                              </title>
                            </Helmet>
                            <OrganizationsPage />
                          </>
                        }
                      />
                      <Route
                        path="/api-keys"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - API Keys
                              </title>
                            </Helmet>
                            <ApiKeysPage />
                          </>
                        }
                      />
                      <Route
                        path="/user"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - User Profile
                              </title>
                            </Helmet>
                            <User />
                          </>
                        }
                      />
                      <Route
                        path="/upgrade-plan"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Upgrade Plan
                              </title>
                            </Helmet>
                            <UpgradePlanLoggedIn />
                          </>
                        }
                      />
                      <Route
                        path="/destination"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Destinations
                              </title>
                            </Helmet>
                            <Destinations />
                          </>
                        }
                      />
                      <Route
                        path="/data-source"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Data Sources
                              </title>
                            </Helmet>
                            <DataSources />
                          </>
                        }
                      />
                      <Route
                        element={
                          <BlockWhenFlag flag="disable_audience_builder" />
                        }
                      >
                        <Route
                          path="/deliveries"
                          element={
                            <>
                              <Helmet>
                                <title>
                                  Predactiv Data Platform - Deliveries
                                </title>
                              </Helmet>
                              <Deliveries />
                            </>
                          }
                        />
                        <Route
                          path="/audience"
                          element={<Navigate to="/deliveries" replace />}
                        />
                      </Route>

                      <Route
                        path="/datasets"
                        element={
                          <>
                            <Helmet>
                              <title>Predactiv Data Platform - Data</title>
                            </Helmet>
                            <DatasetsPage />
                          </>
                        }
                      />
                      <Route
                        path="/datasets/new"
                        element={
                          <>
                            <Helmet>
                              <title>Predactiv Data Platform - Data</title>
                            </Helmet>
                            <DatasetsPage initialCreateOpen />
                          </>
                        }
                      />
                      <Route
                        path="/datasets/:id/:tab?"
                        element={
                          <>
                            <Helmet>
                              <title>Predactiv Data Platform - Data</title>
                            </Helmet>
                            <DatasetDetailPage />
                          </>
                        }
                      />
                      <Route
                        element={
                          <BlockWhenFlag flag="disable_audience_builder" />
                        }
                      >
                      <Route
                        path="/taxonomy-management"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Taxonomy Management
                              </title>
                            </Helmet>
                            <TaxonomyManagementPage />
                          </>
                        }
                      />
                      <Route
                        path="/taxonomy-management/:id/*"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Taxonomy Management
                              </title>
                            </Helmet>
                            <TaxonomyDetailPage />
                          </>
                        }
                      />
                      <Route
                        path="/taxonomy-management/:id/audience/:audienceId"
                        element={<ConversationLayout />}
                      >
                        <Route
                          path="/taxonomy-management/:id/audience/:audienceId/assistant"
                          element={
                            <>
                              <Helmet>
                                <title>
                                  Predactiv Data Platform - Assistant
                                </title>
                              </Helmet>
                              <Assistant />
                            </>
                          }
                        />
                        <Route
                          path="/taxonomy-management/:id/audience/:audienceId/custom-insights"
                          element={
                            <>
                              <Helmet>
                                <title>
                                  Predactiv Data Platform - Insights
                                </title>
                              </Helmet>
                              <CustomInsights />
                            </>
                          }
                        />
                        <Route
                          path="/taxonomy-management/:id/audience/:audienceId/audience-delivery"
                          element={
                            <>
                              <Helmet>
                                <title>
                                  Predactiv Data Platform - Audience Delivery
                                </title>
                              </Helmet>
                              <AudienceDelivery />
                            </>
                          }
                        />
                      </Route>
                      </Route>

                      <Route
                        path="/contextual-similarity"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Contextual Similarity
                              </title>
                            </Helmet>
                            <ContextualSimilarityPage />
                          </>
                        }
                      />
                      <Route
                        path="/contextual-similarity/new"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Contextual Similarity
                              </title>
                            </Helmet>
                            <ContextualSimilarityPage initialCreateOpen />
                          </>
                        }
                      />
                      <Route
                        path="/contextual-similarity/:id/insights/:chartId"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Contextual Similarity
                              </title>
                            </Helmet>
                            <CsmChartDetailView />
                          </>
                        }
                      />
                      <Route
                        path="/contextual-similarity/:id/:tab?"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Contextual Similarity
                              </title>
                            </Helmet>
                            <ContextualSimilarityDetailPage />
                          </>
                        }
                      />
                      <Route
                        path="/lookalike-models"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Lookalike Models
                              </title>
                            </Helmet>
                            <LookalikeModelsV2Page />
                          </>
                        }
                      />
                      <Route
                        path="/lookalike-models/batches/:id"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Lookalike Model Batch
                              </title>
                            </Helmet>
                            <LookalikeModelBatchDetailPage />
                          </>
                        }
                      />
                      <Route
                        path="/lookalike-models/:id"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Lookalike Model
                              </title>
                            </Helmet>
                            <LookalikeModelV2DetailPage />
                          </>
                        }
                      />
                      <Route
                        path="/lookalike-models/new"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Lookalike Models
                              </title>
                            </Helmet>
                            <LookalikeModelsV2Page />
                          </>
                        }
                      />
                      <Route
                        path="/api-docs"
                        element={
                          <Suspense
                            fallback={<div className="p-6">Loading...</div>}
                          >
                            <>
                              <Helmet>
                                <title>
                                  Predactiv Data Platform - API Documentation
                                </title>
                              </Helmet>
                              <ApiDocsPage />
                            </>
                          </Suspense>
                        }
                      />
                    </Route>

                    <Route path="/changelog" element={<ChangelogLayout />}>
                      <Route
                        index
                        element={
                          <>
                            <Helmet>
                              <title>Predactiv Data Platform - Changelog</title>
                              <meta
                                name="description"
                                content="View the latest updates and changes to the Predactiv Data Platform."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Changelog"
                              />
                              <meta
                                property="og:description"
                                content="View the latest updates and changes to the Predactiv Data Platform."
                              />
                            </Helmet>
                            <Changelog />
                          </>
                        }
                      />
                    </Route>

                    <Route element={<AuthPagesLayout />}>
                      <Route
                        path="/login"
                        element={
                          <>
                            <Helmet>
                              <title>Predactiv Data Platform - Login</title>
                              <meta
                                name="description"
                                content="Log in to your Predactiv Data Platform account to access your conversations and insights."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Login"
                              />
                              <meta
                                property="og:description"
                                content="Log in to your Predactiv Data Platform account to access your conversations and insights."
                              />
                            </Helmet>
                            <Login />
                          </>
                        }
                      />
                      <Route
                        path="/register"
                        element={
                          <>
                            <Helmet>
                              <title>Predactiv Data Platform - Register</title>
                              <meta
                                name="description"
                                content="Create your Predactiv Data Platform account and start exploring our powerful features."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Register"
                              />
                              <meta
                                property="og:description"
                                content="Create your Predactiv Data Platform account and start exploring our powerful features."
                              />
                            </Helmet>
                            <Register />
                          </>
                        }
                      />
                      <Route
                        path="/register/info"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Complete Registration
                              </title>
                              <meta
                                name="description"
                                content="Complete your Predactiv Data Platform account registration with additional information."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Complete Registration"
                              />
                              <meta
                                property="og:description"
                                content="Complete your Predactiv Data Platform account registration with additional information."
                              />
                            </Helmet>
                            <RegisterInfo />
                          </>
                        }
                      />
                      <Route
                        path="/recover-password"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Recover Password
                              </title>
                              <meta
                                name="description"
                                content="Reset your Predactiv Data Platform account password securely."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Recover Password"
                              />
                              <meta
                                property="og:description"
                                content="Reset your Predactiv Data Platform account password securely."
                              />
                            </Helmet>
                            <RecoverPassword />
                          </>
                        }
                      />
                      <Route
                        path="/reset-password"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Reset Password
                              </title>
                              <meta
                                name="description"
                                content="Set a new password for your Predactiv Data Platform account."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Reset Password"
                              />
                              <meta
                                property="og:description"
                                content="Set a new password for your Predactiv Data Platform account."
                              />
                            </Helmet>
                            <ResetPassword />
                          </>
                        }
                      />
                      <Route
                        path="/pending-invitations"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Invitations
                              </title>
                              <meta
                                name="description"
                                content="View and manage your Predactiv Data Platform organization invitations."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Invitations"
                              />
                              <meta
                                property="og:description"
                                content="View and manage your Predactiv Data Platform organization invitations."
                              />
                            </Helmet>
                            <Invitations />
                          </>
                        }
                      />
                      <Route
                        path="/not-authorized"
                        element={
                          <>
                            <Helmet>
                              <title>
                                Predactiv Data Platform - Not Authorized
                              </title>
                              <meta
                                name="description"
                                content="You are not authorized to access Predactiv Data Platform."
                              />
                              <meta
                                property="og:title"
                                content="Predactiv Data Platform - Not Authorized"
                              />
                              <meta
                                property="og:description"
                                content="You are not authorized to access Predactiv Data Platform."
                              />
                            </Helmet>
                            <NotAuthorized />
                          </>
                        }
                      />
                    </Route>
                  </Routes>
                </MDXContentProvider>
              </ConfirmDialogProvider>
            </AuthProvider>
          </QueryClientProvider>
        </HelmetProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
