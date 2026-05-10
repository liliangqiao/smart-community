import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TopBar, BottomNav } from './components/Navigation';
import { HomeView } from './views/Home';
import { RepairView } from './views/Repair';
import { PaymentView } from './views/Payment';
import { MeView } from './views/Me';
import { LoginView } from './views/Login';
import { getOwnerByUserId } from './api/owner';

const TOKEN_KEY = 'auth_token';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentTab, setCurrentTab] = useState('me');
  const [checkingOwner, setCheckingOwner] = useState(true);

  useEffect(() => {
    // 启动时检查现有token
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      setIsLoggedIn(true);
      // 默认显示首页
      setCurrentTab('home');
      checkOwnerInfo();
    } else {
      setCheckingOwner(false);
    }
  }, []);

  const checkOwnerInfo = async () => {
    const userStr = localStorage.getItem('auth_user');
    if (!userStr) {
      setCheckingOwner(false);
      return;
    }

    try {
      const user = JSON.parse(userStr);
      const owner = await getOwnerByUserId(user.id);
      // 如果业主信息不完整（没有楼栋/房间号），重定向到"我的"标签页
      if (!owner || !owner.building || !owner.roomNumber) {
        setCurrentTab('me');
      }
    } catch (err) {
      console.error('检查业主信息失败', err);
      setCurrentTab('me');
    } finally {
      setCheckingOwner(false);
    }
  };

  const handleLogin = () => {
    setIsLoggedIn(true);
    setCurrentTab('home');
    checkOwnerInfo();
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('auth_user');
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return (
      <AnimatePresence mode="wait">
        <LoginView onLogin={handleLogin} />
      </AnimatePresence>
    );
  }

  if (checkingOwner) {
    return (
      <div className="min-h-screen bg-brand-surface flex items-center justify-center">
        <div className="text-gray-400">加载中...</div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentTab) {
      case 'home':
        return <HomeView key="home" onNavigate={setCurrentTab} />;
      case 'repair':
        return <RepairView key="repair" />;
      case 'payment':
        return <PaymentView key="payment" />;
      case 'me':
        return <MeView key="me" onLogout={handleLogout} />;
      default:
        return <HomeView key="home" />;
    }
  };

  return (
    <div className="min-h-screen bg-brand-surface text-brand-primary selection:bg-brand-primary selection:text-white">
      <TopBar />

      <main className="max-w-md mx-auto px-6 py-4">
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </main>

      <BottomNav currentTab={currentTab} onTabChange={setCurrentTab} />
    </div>
  );
}