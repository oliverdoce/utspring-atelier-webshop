import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from '../components/Layout.jsx'
import HomePage from '../pages/HomePage.jsx'
import ProductPage from '../pages/ProductPage.jsx'
import CartPage from '../pages/CartPage.jsx'
import CheckoutPage from '../pages/CheckoutPage.jsx'
import LoginPage from '../pages/LoginPage.jsx'
import ForgotPasswordPage from '../pages/ForgotPasswordPage.jsx'
import RegisterPage from '../pages/RegisterPage.jsx'
import AccountPage from '../pages/AccountPage.jsx'
import FavoritesPage from '../pages/FavoritesPage.jsx'
import SearchPage from '../pages/SearchPage.jsx'
import AboutPage from '../pages/AboutPage.jsx'
import ContactPage from '../pages/ContactPage.jsx'
import ShippingPage from '../pages/ShippingPage.jsx'
import ReturnsPage from '../pages/ReturnsPage.jsx'
import PrivacyPage from '../pages/PrivacyPage.jsx'
import TermsPage from '../pages/TermsPage.jsx'
import FAQPage from '../pages/FAQPage.jsx'
import OrderConfirmationPage from '../pages/OrderConfirmationPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'

// Admin imports
import { AdminAuthProvider } from '../hooks/useAdminAuth.jsx'
import AdminRoute from '../components/AdminRoute.jsx'
import AdminDashboard from '../pages/AdminDashboard.jsx'
import AdminProducts from '../pages/AdminProducts.jsx'
import AdminProductForm from '../pages/AdminProductForm.jsx'
import AdminOrders from '../pages/AdminOrders.jsx'
import AdminOrderDetail from '../pages/AdminOrderDetail.jsx'
import AdminUsers from '../pages/AdminUsers.jsx'
import AdminUserDetail from '../pages/AdminUserDetail.jsx'
import AdminDeliverySettings from '../pages/AdminDeliverySettings.jsx'
import AdminUserForm from '../pages/AdminUserForm.jsx'
import AdminReviews from '../pages/AdminReviews.jsx'

const AppRouter = () => {
  return (
    <Router>
      <AdminAuthProvider>
        <Routes>
          {/* Routes with Layout */}
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="product/:id" element={<ProductPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="order-confirmation/:orderId" element={<OrderConfirmationPage />} />
            
            {/* Footer Pages */}
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="shipping" element={<ShippingPage />} />
            <Route path="returns" element={<ReturnsPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="faq" element={<FAQPage />} />
          </Route>
          
          {/* Admin Routes */}
          <Route path="/admin" element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          } />
          <Route path="/admin/products" element={
            <AdminRoute>
              <AdminProducts />
            </AdminRoute>
          } />
          <Route path="/admin/products/new" element={
            <AdminRoute>
              <AdminProductForm />
            </AdminRoute>
          } />
          <Route path="/admin/products/edit/:id" element={
            <AdminRoute>
              <AdminProductForm />
            </AdminRoute>
          } />
          <Route path="/admin/orders" element={
            <AdminRoute>
              <AdminOrders />
            </AdminRoute>
          } />
          <Route path="/admin/orders/:id" element={
            <AdminRoute>
              <AdminOrderDetail />
            </AdminRoute>
          } />
          <Route path="/admin/users" element={
            <AdminRoute>
              <AdminUsers />
            </AdminRoute>
          } />
          <Route path="/admin/users/:id" element={
            <AdminRoute>
              <AdminUserDetail />
            </AdminRoute>
          } />
          <Route path="/admin/users/edit/:id" element={
            <AdminRoute>
              <AdminUserForm />
            </AdminRoute>
          } />
          <Route path="/admin/delivery-settings" element={
            <AdminRoute>
              <AdminDeliverySettings />
            </AdminRoute>
          } />
          {/* NEW ROUTE FOR REVIEW MANAGEMENT */}
          <Route path="/admin/reviews" element={
            <AdminRoute>
              <AdminReviews />
            </AdminRoute>
          } />
          
          {/* 404 Page */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AdminAuthProvider>
    </Router>
  )
}

export default AppRouter
