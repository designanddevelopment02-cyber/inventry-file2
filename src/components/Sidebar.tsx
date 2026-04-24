import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Users, 
  FileText, 
  Settings,
  Factory
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export const Sidebar: React.FC = () => {
  const { profile, logout } = useAuth();

  const links = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/inventory', icon: Package, label: 'Inventory' },
    { to: '/stock-in', icon: ArrowDownCircle, label: 'Stock In (GRN)' },
    { to: '/production', icon: Factory, label: 'Production / WIP' },
    { to: '/stock-out', icon: ArrowUpCircle, label: 'Stock Out (Dispatch)' },
    { to: '/suppliers', icon: Users, label: 'Suppliers' },
    { to: '/reports', icon: FileText, label: 'Reports' },
  ];

  return (
    <div className="w-64 bg-slate-900 text-white flex flex-col border-r border-slate-800 h-screen sticky top-0 shadow-xl z-20">
      <div className="p-6 border-b border-slate-800 bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-lg text-white">V</div>
          <h1 className="text-xl font-bold tracking-tight">
            Vsmart <span className="text-orange-500 underline decoration-2 underline-offset-4">Ops</span>
          </h1>
        </div>
        <p className="text-[10px] text-slate-500 mt-2 uppercase tracking-widest font-bold">Inventory & Ops</p>
      </div>

      <nav className="flex-1 py-6 space-y-1 overflow-y-auto">
        <div className="px-6 mb-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold">Main Menu</div>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-6 py-3 text-sm font-medium transition-all group",
                isActive 
                  ? "bg-blue-600/10 border-l-4 border-blue-500 text-blue-400" 
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              )
            }
          >
            <link.icon size={18} className={cn("transition-colors", "group-hover:text-blue-400")} />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 bg-slate-950">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold ring-2 ring-slate-800">
            {profile?.name?.charAt(0) || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold truncate text-white">{profile?.name}</p>
            <p className="text-[10px] text-slate-500 uppercase font-bold">{profile?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
