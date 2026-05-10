import React from 'react';
import { 
  Home, 
  Wrench, 
  Receipt, 
  User, 
  MapPin, 
  Bell 
} from 'lucide-react';
import { motion } from 'motion/react';

interface NavigationProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export const TopBar: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-6 py-4 bg-brand-surface/80 backdrop-blur-xl">
      <button className="p-2 transition-colors rounded-full hover:bg-black/5">
        <MapPin className="w-6 h-6" />
      </button>
      <h1 className="font-headline text-lg font-bold tracking-tight">智慧社区</h1>
      <button className="relative p-2 transition-colors rounded-full hover:bg-black/5">
        <Bell className="w-6 h-6" />
        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-brand-surface" />
      </button>
    </header>
  );
};

export const BottomNav: React.FC<NavigationProps> = ({ currentTab, onTabChange }) => {
  const tabs = [
    { id: 'home', label: '首页', icon: Home },
    { id: 'repair', label: '报修', icon: Wrench },
    { id: 'payment', label: '缴费', icon: Receipt },
    { id: 'me', label: '我的', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around px-4 pt-4 pb-8 bg-brand-surface/95 backdrop-blur-2xl border-t border-brand-muted rounded-t-2xl shadow-lg md:max-w-md md:mx-auto">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`relative flex flex-col items-center gap-1 px-4 py-2 transition-all ${
              isActive ? 'text-brand-primary' : 'text-gray-400'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="activeTab"
                className="absolute inset-0 bg-brand-primary/5 rounded-xl -z-10"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
              />
            )}
            <Icon className={`w-6 h-6 ${isActive ? 'fill-brand-primary/10' : ''}`} />
            <span className="text-[10px] font-medium tracking-widest">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
