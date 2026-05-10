import { Search, Bell, Moon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@/src/lib/utils';

const navLinks = [
  { label: '数据看板', path: '/' },
  { label: '实时监控', path: '/monitoring' },
  { label: '人员调度', path: '/dispatch' },
];

interface TopBarProps {
  onProfileClick?: () => void;
}

export default function TopBar({ onProfileClick }: TopBarProps) {
  const location = useLocation();

  return (
    <header className="sticky top-0 w-full z-40 flex justify-between items-center px-8 h-20 bg-white/80 backdrop-blur-xl border-b border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] font-headline text-sm tracking-tight text-primary">
      {/* 搜索 */}
      <div className="flex-1 flex items-center">
        <div className="relative w-64 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant opacity-50 group-focus-within:opacity-100 transition-opacity" size={20} />
          <input
            type="text"
            placeholder="搜索单元、车牌或业主..."
            className="w-full bg-surface-container-low text-on-surface placeholder:text-on-surface-variant/50 text-sm rounded-full py-2 pl-10 pr-4 focus:outline-none focus:ring-1 focus:ring-primary/10 transition-all border-none"
          />
        </div>
      </div>

      {/* 导航链接（居中） */}
      <nav className="hidden lg:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
        {navLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) =>
              cn(
                "pb-2 border-b-2 transition-all",
                isActive
                  ? "text-primary font-semibold border-primary"
                  : "text-slate-400 border-transparent hover:text-slate-600"
              )
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      {/* 右侧操作按钮 */}
      <div className="flex-1 flex items-center justify-end gap-2">
        <button className="p-2 text-on-surface-variant hover:bg-slate-50 rounded-full transition-colors relative active:scale-95 duration-150">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border border-surface-container-lowest"></span>
        </button>
        <button className="p-2 text-on-surface-variant hover:bg-slate-50 rounded-full transition-colors active:scale-95 duration-150 mr-4">
          <Moon size={20} />
        </button>
        
        {/* 个人头像（迷你版） */}
        <button 
          onClick={onProfileClick}
          className="group transition-all active:scale-90 duration-150"
        >
          <img
            src="https://picsum.photos/seed/admin/100/100"
            alt="Admin"
            className="w-9 h-9 rounded-full object-cover border-2 border-surface-container-lowest shadow-sm group-hover:shadow-md group-hover:border-primary/10 transition-all"
            referrerPolicy="no-referrer"
          />
        </button>
      </div>
    </header>
  );
}
