/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Dashboard from './pages/Dashboard';
import Repairs from './pages/Repairs';
import Bills from './pages/Bills';
import Owners from './pages/Owners';
import Community from './pages/Community';
import Login from './pages/Login';
import TechnicianDashboard from './pages/TechnicianDashboard';
import ProfileModal from './components/ProfileModal';
import { getStoredUserInfo } from './utils/session';

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
    localStorage.removeItem('auth_user');
    setIsProfileOpen(false);
    navigate('/login');
  };

  if (isLoginPage) {
    return <main className="flex-1 flex flex-col">{children}</main>;
  }

  return (
    <div className="flex min-h-screen bg-background text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <Sidebar />
      <div className="ml-64 flex-1 flex flex-col relative min-h-screen">
        <TopBar onProfileClick={() => setIsProfileOpen(true)} />
        <main className="flex-1 flex flex-col">
          {children}
        </main>
      </div>
      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} onLogout={handleLogout} />
    </div>
  );
}

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const token = localStorage.getItem('auth_token');
  const user = getStoredUserInfo();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user) {
    // 技师只能访问 /technician
    if (user.role === 'TECHNICIAN' && !window.location.pathname.startsWith('/technician')) {
      return <Navigate to="/technician" replace />;
    }
    // 其他角色不能访问 /technician
    if (user.role !== 'TECHNICIAN' && window.location.pathname === '/technician') {
      return <Navigate to="/" replace />;
    }
    // 权限检查
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}

function TechnicianRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('auth_token');
  const user = getStoredUserInfo();

  // 未登录，跳转到登录页
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user) {
    // 技师才能访问技师工作台
    if (user.role !== 'TECHNICIAN') {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'USER']}><Dashboard /></ProtectedRoute>} />
          <Route path="/repairs" element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'USER']}><Repairs /></ProtectedRoute>} />
          <Route path="/bills" element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'USER']}><Bills /></ProtectedRoute>} />
          <Route path="/owners" element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'USER']}><Owners /></ProtectedRoute>} />
          <Route path="/community" element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'USER']}><Community /></ProtectedRoute>} />
          <Route path="/technician" element={<TechnicianRoute><TechnicianDashboard /></TechnicianRoute>} />

          {/* 备用路由 */}
          <Route path="/monitoring" element={<ProtectedRoute><div className="p-12 text-center text-on-surface-variant font-headline">实时监控功能开发中...</div></ProtectedRoute>} />
          <Route path="/dispatch" element={<ProtectedRoute><div className="p-12 text-center text-on-surface-variant font-headline">人员调度功能开发中...</div></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}
