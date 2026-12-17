import { Navigate, Route, Routes } from "react-router-dom";
import { WebLayout } from "@app/layouts";
import { ForgotPassword, OwnerRegister, SignIn, SignUp } from "@modules/auth";
import { HomePage } from "@modules/home";
import {
  LocationBooking,
  LocationDetail,
  LocationList,
  LocationMap,
} from "@modules/location";
import { PaymentCheckoutResult, PaymentQRCode, PaymentCancelled } from "@modules/payment";
import { ProfilePage, UserBookingsPage, UserFavoritesPage } from "@modules/user";
import { SupportPage } from "@modules/support";
import { ProtectedRoute } from "./ProtectedRoute";
import { ROUTER_NAME, ROUTER_PATH } from "./routes";

export const WebRouter = () => (
  <Routes>
    <Route element={<WebLayout />}>
      <Route path="/" element={<Navigate to={ROUTER_PATH.HOME} replace />} />
      <Route path={ROUTER_NAME.SIGNIN} element={<SignIn />} />
      <Route path={ROUTER_NAME.SIGNUP} element={<SignUp />} />
      <Route path={ROUTER_NAME.FORGOT_PASSWORD} element={<ForgotPassword />} />
      <Route path={ROUTER_NAME.OWNER_REGISTER} element={<OwnerRegister />} />
      <Route path={ROUTER_NAME.HOME} element={<HomePage />} />
      <Route path={ROUTER_NAME.LOCATIONS} element={<LocationList />} />
      <Route path={ROUTER_NAME.LOCATION_DETAIL} element={<LocationDetail />} />
      <Route path={ROUTER_NAME.MAP} element={<LocationMap />} />
      <Route path={ROUTER_NAME.SUPPORT} element={<SupportPage />} />

      <Route element={<ProtectedRoute />}>
        <Route
          path={ROUTER_NAME.LOCATION_BOOKING}
          element={<LocationBooking />}
        />
        <Route
          path={ROUTER_NAME.PAYMENT_CHECKOUT}
          element={<PaymentCheckoutResult />}
        />
        <Route
          path={ROUTER_NAME.PAYMENT_QR_CODE}
          element={<PaymentQRCode />}
        />
        <Route
          path={ROUTER_NAME.PAYMENT_CANCELLED}
          element={<PaymentCancelled />}
        />
        <Route path={ROUTER_NAME.PROFILE} element={<ProfilePage />} />
        <Route path={ROUTER_NAME.USER_PROFILE} element={<ProfilePage />} />
        <Route
          path={ROUTER_NAME.USER_BOOKINGS}
          element={<UserBookingsPage />}
        />
        <Route
          path={ROUTER_NAME.USER_FAVORITES}
          element={<UserFavoritesPage />}
        />
        <Route path={ROUTER_NAME.CHAT} element={<div>Chat</div>} />
        <Route
          path={ROUTER_NAME.MY_LOCATIONS}
          element={<div>My Locations</div>}
        />
        <Route path={ROUTER_NAME.PACKAGE} element={<div>Package</div>} />
      </Route>
    </Route>
  </Routes>
);
