import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { LayoutDashboard, Users, Bell, LogOut, Menu, X, Sun } from 'lucide-react';

export default function Layout({ children, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/clients', label: 'Clients', icon: Users },
    { path: '/alerts', label: 'Alerts', icon: Bell }
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-md border-b border-white/20" data-testid="app-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                data-testid="menu-toggle"
                className="lg:hidden text-white hover:bg-white/10"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </Button>
              <div className="flex items-center gap-3">
                <img 
                  src="https://customer-assets.emergentagent.com/job_panel-pulse-2/artifacts/kzy47kbd_sunterra.jpg" 
                  alt="Sunterra Solar Energy" 
                  className="h-10 w-auto object-contain bg-white rounded-lg p-1"
                  data-testid="header-logo"
                />
                <h1 className="text-2xl font-bold text-white" data-testid="company-name">Sunterra Solar</h1>
              </div>
            </div>
            <Button
              variant="ghost"
              data-testid="logout-button"
              onClick={onLogout}
              className="text-white hover:bg-white/10"
            >
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar - Desktop */}
          <aside className="hidden lg:block w-64 shrink-0" data-testid="sidebar">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sticky top-8">
              <nav className="space-y-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Button
                      key={item.path}
                      data-testid={`nav-${item.label.toLowerCase()}`}
                      onClick={() => navigate(item.path)}
                      variant="ghost"
                      className={`w-full justify-start ${
                        isActive(item.path)
                          ? 'bg-white text-purple-600 hover:bg-white/90'
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.label}
                    </Button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Sidebar - Mobile */}
          {sidebarOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setSidebarOpen(false)} data-testid="mobile-sidebar-overlay">
              <aside
                className="absolute left-0 top-0 h-full w-64 bg-white/95 backdrop-blur-md p-4"
                onClick={(e) => e.stopPropagation()}
                data-testid="mobile-sidebar"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-bold gradient-text">Menu</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid="close-sidebar"
                    onClick={() => setSidebarOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <nav className="space-y-2">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Button
                        key={item.path}
                        data-testid={`mobile-nav-${item.label.toLowerCase()}`}
                        onClick={() => {
                          navigate(item.path);
                          setSidebarOpen(false);
                        }}
                        variant="ghost"
                        className={`w-full justify-start ${
                          isActive(item.path)
                            ? 'bg-purple-100 text-purple-600'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <Icon className="mr-3 h-5 w-5" />
                        {item.label}
                      </Button>
                    );
                  })}
                </nav>
              </aside>
            </div>
          )}

          {/* Main Content */}
          <main className="flex-1 min-w-0" data-testid="main-content">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}