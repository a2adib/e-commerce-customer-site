import { Routes, Route, Navigate } from "react-router-dom";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { DashboardPage } from "./components/dashboard/DashboardPage";
import { ProductForm } from "./components/products/ProductForm";
import { ProductList } from "./components/products/ProductList";
import { OrderList } from "./components/orders/OrderList";
import { CategoryCreatePage } from "./components/categories/CategoryCreatePage";
import { CouponListPage } from "./components/coupons/CouponListPage";
import { UserListPage } from "./components/users/UserListPage";
import { HomeBuilderPage } from "./components/cms/HomeBuilderPage";
import { CMSConfigPage } from "./components/cms/CMSConfigPage";
import { ReviewsPage } from "./components/reviews/ReviewsPage";
import { LoginPage } from "./components/auth/LoginPage";
import { useAuthStore } from "./store/auth";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuthStore();
  if (!token) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<LoginPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="products" element={<ProductList />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="orders" element={<OrderList />} />
        <Route path="categories/new" element={<CategoryCreatePage />} />
        <Route path="coupons" element={<CouponListPage />} />
        <Route path="users" element={<UserListPage />} />
        <Route path="home" element={<HomeBuilderPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="cms" element={<CMSConfigPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
