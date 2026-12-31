import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import HomePage from './pages/HomePage.jsx'
import CciPage from './pages/CciPage.jsx'
import CciGalleryPage from './pages/CciGalleryPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SubmitPage from './pages/SubmitPage.jsx'
import MySubmissionsPage from './pages/MySubmissionsPage.jsx'
import ManagerPage from './pages/ManagerPage.jsx'
import SiteFooter from './components/SiteFooter.jsx'

export default function App() {
  return (
    <AuthProvider>
      <div className="app-shell">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cci" element={<CciPage />} />
          <Route path="/cci/gallery/:from" element={<CciGalleryPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/submit" element={<SubmitPage />} />
          <Route path="/my-submissions" element={<MySubmissionsPage />} />
          <Route path="/manager" element={<ManagerPage />} />
        </Routes>
        <SiteFooter />
      </div>
    </AuthProvider>
  )
}
