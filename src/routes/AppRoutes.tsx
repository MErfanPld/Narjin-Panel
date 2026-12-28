import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router";

const HomePage = React.lazy(() => import("../pages/HomePage/HomePage"));
import Login from "../pages/Login/Login";
import Register from "../pages/Register/Register";
import PrivateRoutes from "./PrivateRoutes";
import Auth from "../pages/Auth/Auth";
import SplashScreen from "../components/SplashScreen/SplashScreen";
const UserProfile = React.lazy(() => import("../pages/UserProfile/UserProfile"));
const ForgotPassword = React.lazy(() => import("../pages/ForgotPassword/ForgotPassword"));
const ForgotPasswordCode = React.lazy(() => import("../pages/ForgotPasswordCode/ForgotPasswordCode"));
const ChangePassword = React.lazy(() => import("../pages/ChangePassword/ChangePassword"));
const Dashboard = React.lazy(() => import("../pages/Dashboard/Dashboard"));
const Reserve = React.lazy(() => import("../pages/Reserve/Reserve"));
import MainLayout from "../layout/MainLayout";
const AppointmentsList = React.lazy(() => import("../pages/AppointmentsList/AppointmentsList"));
const Settings = React.lazy(() => import("../pages/Settings/Settings"));
const ManageEmployees = React.lazy(() => import("../pages/ManageEmployees/ManageEmployees"));
import NotFound from "../../NotFound/NotFound";
import OfflinePage from "../pages/OfflinePage/OfflinePage";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
const ViewAppointment = React.lazy(() => import("../pages/ViewAppointment/ViewAppointment"));
const ManageServices = React.lazy(() => import("../pages/ManageServices/ManageServices"));

const WorkingTime = React.lazy(() => import("../pages/WorkingTime/WorkingTime"));
const Sliders = React.lazy(() => import("../pages/Sliders/Sliders"));
const Packages = React.lazy(() => import("../pages/Packages/Packages"));
const PackagesInfo = React.lazy(() => import("../pages/PackagesInfo/PackagesInfo"));
const Logout = React.lazy(() => import("../pages/Logout/Logout"));
import AclManager from "../components/AclManager/AclManager";
import { useAuth } from "../context/AuthContext";
const AvailableTimes = React.lazy(() => import("../pages/AvailableTimes/AvailableTimes"));
const UserProfileDetail = React.lazy(() => import("../pages/UserProfileDetail/UserProfileDetail"));
// import UpdateSlots from "../pages/UpdateSlots/UpdateSlots";
// import Users from "../pages/Users/Users";
import { UserTypeProvider, useUserType } from "../context/UserTypeContext";
const RoleAuthentication = React.lazy(() => import("../pages/RoleAuthentication/RoleAuthentication"));
const CreateBusiness = React.lazy(() => import("../pages/CreateBusiness/CreateBusiness"));
const RandomCodeInput = React.lazy(() => import("../pages/RandomCodeInput/RandomCodeInput"));
import UserFlow from "../layout/UserFlow";
const WaitingRoom = React.lazy(() => import("../pages/WaitingRoom/WaitingRoom"));
import { BusinessStatusGuard } from "../components/BusinessStatusGuard/BusinessStatusGuard";
import { RoleRoute } from "./RoleRoute";
const JoinSalon = React.lazy(() => import("../pages/JoinSalon/JoinSalon"));
import Dots from "../components/Dots/Dots";
const ManageAppointments = React.lazy(() => import("../pages/ManageAppointments/ManageAppointments"));
const CustomersList = React.lazy(() => import("../pages/CustomersList/CustomersList"));
const BankCards = React.lazy(() => import("../pages/BankCards/BankCards"));
const ManualPayments = React.lazy(() => import("../pages/ManualPayments/ManualPayments"));
const SubmitManualPayment = React.lazy(() => import("../pages/SubmitManualPayment/SubmitManualPayment"));
const BookingQr = React.lazy(() => import("../pages/BookingQr/BookingQr"));
const BusinessLogo = React.lazy(() => import("../pages/BusinessLogo/BusinessLogo"));
const OwnerAppointment = React.lazy(() => import("../pages/OwnerAppointment/OwnerAppointment"));
import SubscriptionGuard from "../components/SubscriptionGuard/SubscriptionGuard";
const Plans = React.lazy(() => import("../pages/Subscription/Plans"));
const BuySubscription = React.lazy(() => import("../pages/Subscription/BuySubscription"));
import FeatureGate from "../components/FeatureGate/FeatureGate";
import PwaInstallPrompt from "../components/PwaInstallPrompt/PwaInstallPrompt";
import { useBusinessMe } from "../hooks/business/useBusinessMe";
import { useGetProfile } from "../hooks/profile/useGetProfile";
const EmployeePortal = React.lazy(() => import("../pages/EmployeePortal/EmployeePortal"));
const Help = React.lazy(() => import("../pages/Help/Help"));
import { employeePathAllowed, helpPath } from "../pages/Help/guide";

/* -------------------------------------------------------------------------- */
/* Network wrapper                                                            */
/* -------------------------------------------------------------------------- */

const NetworkStatusWrapper: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  useNetworkStatus();
  return <>{children}</>;
};

/* -------------------------------------------------------------------------- */
/* Post-auth redirect                                                         */
/* -------------------------------------------------------------------------- */

const PostAuthRedirect: React.FC = () => {
  const { userType, isReady, setUserType } = useUserType();
  const { user, isLoading: authLoading } = useAuth();

  const isOwner = !!user?.is_owner || user?.application_role === "owner";

  useEffect(() => {
    if (authLoading || !isReady || !user) return;
    if (isOwner && userType !== "owner") {
      setUserType("owner");
    }
  }, [authLoading, isReady, user, isOwner, userType, setUserType]);

  if (authLoading || !isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Dots />
      </div>
    );
  }

  if (isOwner || userType === "owner") {
    return <Navigate to="/dashboard" replace />;
  }

  const joined = localStorage.getItem("joinedBusiness");
  if (!joined && !userType) return <Navigate to="/role-authentication" replace />;
  return <Navigate to={joined ? "/home" : "/join-salon"} replace />;
};

/* -------------------------------------------------------------------------- */
/* Onboarding-only guard                                                      */
/* -------------------------------------------------------------------------- */

const OnboardingOnly: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const { userType, isReady, setUserType } = useUserType();
  const location = useLocation();

  const profileOwner = !!user?.is_owner;
  const hasJoinedSalon = !!localStorage.getItem("joinedBusiness");
  const business = useBusinessMe(isAuthenticated && profileOwner);

  useEffect(() => {
    if (authLoading || !isReady || !user) return;
    if (profileOwner && userType !== "owner") {
      setUserType("owner");
    }
  }, [authLoading, isReady, user, profileOwner, userType, setUserType]);

  if (authLoading || !isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Dots />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (profileOwner && location.pathname !== "/create-business") {
    return <Navigate to="/dashboard" replace />;
  }
  if (profileOwner && location.pathname === "/create-business") {
    if (business.isLoading || !business.isFetched) return <Dots />;
    if (business.data) return <Navigate to="/dashboard" replace />;
    if (business.isError && (business.error as {response?: {status?: number}})?.response?.status !== 404) {
      return <div role="alert" className="p-6 text-center">بررسی سالن ناموفق بود. <button onClick={() => business.refetch()}>تلاش مجدد</button></div>;
    }
    return <>{children}</>;
  }

  if (location.pathname === "/role-authentication") {
    if (userType === "customer" && hasJoinedSalon) {
      return <Navigate to="/home" replace />;
    }
    if (userType === "owner") {
      return <Navigate to="/dashboard" replace />;
    }
  }

  if (location.pathname === "/create-business") {
    if (!userType) {
      return <Navigate to="/role-authentication" replace />;
    }
    if (userType === "customer") {
      return <Navigate to="/join-salon" replace />;
    }
  }

  if (location.pathname === "/random-code-input") {
    if (!userType) {
      return <Navigate to="/role-authentication" replace />;
    }
    if (userType === "owner") {
      return <Navigate to="/create-business" replace />;
    }
  }

  return <>{children}</>;
};

/* -------------------------------------------------------------------------- */
/* Layout shells — داخل src/routes/AppRoutes.tsx                              */
/* -------------------------------------------------------------------------- */

/** مشتری + صفحات مشترک — بدون محدودیت اشتراک */
const AppShell: React.FC = () => (
  <PrivateRoutes>
    <BusinessStatusGuard>
      <NetworkStatusWrapper>
        <MainLayout />
      </NetworkStatusWrapper>
    </BusinessStatusGuard>
  </PrivateRoutes>
);

/**
 * مالک — مدیریت سالن
 * - PrivateRoutes → لاگین
 * - BusinessStatusGuard → وضعیت کسب‌وکار
 * - SubscriptionGuard → can_use_panel / blocked → /plans
 * - MainLayout → Sidebar + TopBar + Outlet
 * فیچرهای جزئی با <FeatureGate> روی هر Route کنترل می‌شوند
 */
const OwnerShell: React.FC = () => (
  <PrivateRoutes>
    <BusinessStatusGuard>
      <SubscriptionGuard>
        <NetworkStatusWrapper>
          <MainLayout />
        </NetworkStatusWrapper>
      </SubscriptionGuard>
    </BusinessStatusGuard>
  </PrivateRoutes>
);

/**
 * پلن و خرید — همیشه برای مالک در دسترس
 * (بدون SubscriptionGuard تا وقتی اشتراک ندارد بتواند بخرد)
 */
const SubscriptionShell: React.FC = () => (
  <PrivateRoutes>
    <BusinessStatusGuard>
      <NetworkStatusWrapper>
        <MainLayout />
      </NetworkStatusWrapper>
    </BusinessStatusGuard>
  </PrivateRoutes>
);
/* -------------------------------------------------------------------------- */
/* Routes                                                                     */
/* -------------------------------------------------------------------------- */

const SafeInstallPrompt: React.FC = () => {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  return isAuthenticated && (pathname === "/dashboard" || pathname === "/home")
    ? <PwaInstallPrompt /> : null;
};

const PackageDetailRoute: React.FC = () => {
  const {userType,isReady}=useUserType();
  if (!isReady) return <Dots/>;
  return userType==="owner"
    ? <FeatureGate featureKey="packages"><PackagesInfo /></FeatureGate>
    : <RoleRoute allow="customer"><PackagesInfo /></RoleRoute>;
};

/** Dedicated employee shell, without owner payment/customer menus. */
const EmployeeRoleBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile();
  const { pathname } = useLocation();
  const { userType, setUserType, clearUserType } = useUserType();
  const role = profile?.application_role ?? user?.application_role;
  const employee = isAuthenticated && role === "employee";

  useEffect(() => {
    if (employee && userType !== "employee") setUserType("employee");
    if (!employee && profile?.application_role && userType === "employee") clearUserType();
  }, [employee, profile?.application_role, userType, setUserType, clearUserType]);

  if (isLoading || (isAuthenticated && !role && profileLoading)) return <Dots />;
  if (employee && !employeePathAllowed(pathname)) {
    return <Navigate to="/employee" replace />;
  }
  if (pathname === "/employee" && !employee) {
    // When a former employee's profile was cached, wait for role resolution.
    if (isAuthenticated && !role && profileLoading) return <Dots />;
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Router>
      <UserTypeProvider>
        <SafeInstallPrompt />
        <React.Suspense fallback={<div role="status" className="p-6 text-center">در حال بارگذاری…</div>}>
        <EmployeeRoleBoundary>
        <Routes>
          {/* ===================== PUBLIC ===================== */}
          <Route path="/" element={<SplashScreen />} />
          <Route
            path="/auth"
            element={isAuthenticated ? <PostAuthRedirect /> : <Auth />}
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register/*" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/receive-code" element={<ForgotPasswordCode />} />
          <Route path="/change-password" element={<ChangePassword />} />
          <Route path="/acl" element={<AclManager />} />
          <Route path="/offline" element={<OfflinePage />} />
          <Route path="/employee" element={<EmployeePortal />} />
          <Route path={helpPath} element={<Help />} />

          {/* ===================== ONBOARDING ===================== */}
          <Route
            element={
              <OnboardingOnly>
                <UserFlow />
              </OnboardingOnly>
            }
          >
            <Route
              path="/role-authentication"
              element={<RoleAuthentication />}
            />
            <Route path="/create-business" element={<CreateBusiness />} />
            <Route path="/random-code-input" element={<RandomCodeInput />} />
          </Route>

          {/* ===================== WAITING ROOM ===================== */}
          <Route
            path="/waiting-room"
            element={
              <PrivateRoutes>
                <NetworkStatusWrapper>
                  <BusinessStatusGuard>
                    <WaitingRoom />
                  </BusinessStatusGuard>
                </NetworkStatusWrapper>
              </PrivateRoutes>
            }
          />

          {/* ===================== SUBSCRIPTION (owner, always open) ===================== */}
          <Route element={<SubscriptionShell />}>
            <Route
              path="/plans"
              element={
                <RoleRoute allow="owner">
                  <Plans />
                </RoleRoute>
              }
            />
            <Route
              path="/subscription/buy"
              element={
                <RoleRoute allow="owner">
                  <BuySubscription />
                </RoleRoute>
              }
            />
          </Route>

          {/* ===================== SHARED + CUSTOMER ===================== */}
          <Route element={<AppShell />}>
            <Route
              path="/home"
              element={
                <RoleRoute allow="customer">
                  <HomePage />
                </RoleRoute>
              }
            />

            <Route
              path="/join-salon"
              element={
                <RoleRoute allow="customer">
                  <JoinSalon />
                </RoleRoute>
              }
            />

            <Route
              path="/packages/:id"
              element={<RoleRoute allow="any"><PackageDetailRoute /></RoleRoute>}
            />

            {/* داشبورد برای هر دو نقش — بنر اشتراک فقط داخل صفحه برای owner */}
            <Route path="/dashboard" element={<Dashboard />} />

            <Route
              path="/reserve"
              element={
                <RoleRoute allow="customer">
                  <Reserve />
                </RoleRoute>
              }
            />

            <Route path="/user-profile" element={<UserProfile />} />
            <Route
              path="/user-profile-detail/:id"
              element={<UserProfileDetail />}
            />

            <Route
              path="/appointments-list"
              element={
                <RoleRoute allow="customer">
                  <AppointmentsList />
                </RoleRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <RoleRoute allow="any">
                  {" "}
                  {/* یا owner/customer بسته به سیاستت */}
                  <Settings />
                </RoleRoute>
              }
            />

            <Route
              path="/view-appointment/:id"
              element={
                <RoleRoute allow="customer">
                  <ViewAppointment />
                </RoleRoute>
              }
            />

            <Route
              path="/submit-manual-payment"
              element={
                <RoleRoute allow="customer">
                  <SubmitManualPayment />
                </RoleRoute>
              }
            />

            <Route path="/logout" element={<Logout />} />
          </Route>

          {/* ===================== OWNER (subscription-gated) ===================== */}
          <Route element={<OwnerShell />}>
            <Route
              path="/manage-appointments"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <ManageAppointments />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/manage-employees"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <ManageEmployees />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/manage-services"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <ManageServices />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/available-times"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <AvailableTimes />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/update-appointment/:id"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <Navigate to="/manage-appointments" replace />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            {/* <Route
              path="/update-slots/:id"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <UpdateSlots />
                  </FeatureGate>
                </RoleRoute>
              }
            /> */}

            <Route
              path="/working-time"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <WorkingTime />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/customers-list"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <CustomersList />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/bank-cards"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <BankCards />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/manual-payments"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <ManualPayments />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/booking-qr"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <BookingQr />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/business-logo"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <BusinessLogo />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/owner-appointment/:id"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <OwnerAppointment />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/sliders"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <Sliders />
                  </FeatureGate>
                </RoleRoute>
              }
            />

            <Route
              path="/packages"
              element={
                <RoleRoute allow="owner">
                  <FeatureGate>
                    <Packages />
                  </FeatureGate>
                </RoleRoute>
              }
            />


            {/* فقط superuser پلتفرم — RoleRoute/ACL داخل Users */}
            {/* <Route path="/users" element={<Users />} /> */}
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        </EmployeeRoleBoundary>
        </React.Suspense>
      </UserTypeProvider>
    </Router>
  );
};

export default AppRoutes;
