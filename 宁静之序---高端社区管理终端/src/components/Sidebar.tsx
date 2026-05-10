import { LayoutDashboard, Wrench, ReceiptText, Globe, Settings, Plus, HelpCircle, LogOut, UserCircle, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/src/lib/utils';

const navItems = [
  { icon: LayoutDashboard, label: '仪表盘', path: '/' },
  { icon: Wrench, label: '报事报修', path: '/repairs' },
  { icon: ReceiptText, label: '物业账单', path: '/bills' },
  { icon: Users, label: '业主管理', path: '/owners' },
  { icon: Globe, label: '智慧社区', path: '/community' },
  { icon: UserCircle, label: '师傅工作台', path: '/technician' },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 flex flex-col py-8 bg-gradient-to-b from-background to-[#f0f2f5] shadow-[20px_0_40px_rgba(0,0,0,0.02)] z-50 border-r border-surface-container-high">
      {/* 品牌标识 */}
      <div className="px-8 mb-12">
        <h1 className="text-lg font-extrabold tracking-widest text-primary uppercase font-headline">宁静之序</h1>
        <p className="text-[10px] text-on-surface-variant mt-1 tracking-wider opacity-60 uppercase">高端社区管理终端</p>
      </div>

      {/* 导航菜单 */}
      <nav className="flex-1">
        <ul className="flex flex-col gap-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-4 py-3 px-6 transition-all duration-300",
                    isActive
                      ? "text-primary font-bold bg-white rounded-l-full ml-4 shadow-sm"
                      : "text-slate-400 hover:text-primary hover:translate-x-1"
                  )
                }
              >
                <item.icon size={20} className={cn("transition-transform")} />
                <span className="text-sm tracking-wide">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* 行动号召和页脚 */}
      <div className="px-8 mt-auto flex flex-col gap-6">
        <button className="w-full bg-primary text-on-primary py-3 rounded-lg text-sm font-medium hover:bg-primary-container transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95 duration-150">
          <Plus size={18} />
          发布新公告
        </button>
        
        <div className="h-px bg-outline-variant opacity-20 w-full" />
        
        <ul className="flex flex-col gap-4">
          <li>
            <a href="#" className="flex items-center gap-3 text-on-surface-variant hover:text-primary transition-colors text-sm">
              <HelpCircle size={18} />
              帮助中心
            </a>
          </li>
          <li>
            <NavLink to="/login" className="flex items-center gap-3 text-on-surface-variant hover:text-primary transition-colors text-sm">
              <LogOut size={18} />
              退出登录
            </NavLink>
          </li>
        </ul>
      </div>
    </aside>
  );
}
