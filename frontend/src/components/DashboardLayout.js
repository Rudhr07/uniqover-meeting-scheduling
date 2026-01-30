import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Calendar,
  Settings,
  LogOut,
  Clock,
  Link as LinkIcon,
  Users
} from 'lucide-react';

function DashboardLayout({ children, activeTab, setActiveTab }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const employeeTabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'meetings', label: 'Meetings', icon: Calendar },
    { id: 'availability', label: 'Availability', icon: Clock },
    { id: 'customers', label: 'Customers', icon: Users },
  ];

  const adminTabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'bookings', label: 'All Bookings', icon: Calendar },
  ];

  const tabs = user?.role === 'admin' ? adminTabs : employeeTabs;

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className={`bg-background-sidebar text-white ${sidebarOpen ? 'w-64' : 'w-20'} transition-all duration-200 flex flex-col`}>
        {/* Logo */}
        <div className="p-6 border-b border-slate-700">
          {sidebarOpen ? (
            <img 
              src="https://customer-assets.emergentagent.com/job_appointsync-4/artifacts/rnogskbt_uniqover_logo.png" 
              alt="UniQover" 
              className="h-10 w-auto brightness-0 invert"
            />
          ) : (
            <div className="text-2xl font-bold text-center">UQ</div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                data-testid={`nav-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-primary text-white'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                {sidebarOpen && <span className="font-medium">{tab.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* User Info & Logout */}
        <div className="border-t border-slate-700 p-4 space-y-2">
          <div className={`flex items-center gap-3 px-4 py-2 ${!sidebarOpen && 'justify-center'}`}>
            {user?.picture ? (
              <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-bold">
                {user?.name?.charAt(0)}
              </div>
            )}
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-slate-400 truncate capitalize">{user?.role}</p>
              </div>
            )}
          </div>
          <Button
            data-testid="logout-button"
            onClick={handleLogout}
            variant="ghost"
            className={`w-full text-slate-300 hover:text-white hover:bg-slate-700 ${!sidebarOpen && 'px-2'}`}
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span className="ml-2">Logout</span>}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}

export default DashboardLayout;