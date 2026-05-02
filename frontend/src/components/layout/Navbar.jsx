import { Bell, Sun, Moon, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function Navbar({ sidebarCollapsed }) {
  const { user } = useAuth();
  const { dark, toggleTheme } = useTheme();

  return (
    <header
      className={`fixed top-0 right-0 h-16 bg-dark-900/80 backdrop-blur-md border-b border-dark-700 flex items-center justify-between px-6 z-30 transition-all duration-300 ${
        sidebarCollapsed ? 'left-16' : 'left-64'
      }`}
    >
      {/* Search */}
      <div className="flex items-center gap-3 bg-dark-800 border border-dark-700 rounded-xl px-3 py-2 w-64 hidden md:flex">
        <Search size={16} className="text-dark-400" />
        <input
          type="text"
          placeholder="Search..."
          className="bg-transparent text-sm text-white placeholder-dark-400 outline-none flex-1"
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Dark mode toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-dark-800 border border-dark-700 text-dark-300 hover:text-white hover:bg-dark-700 transition-colors"
          title="Toggle theme"
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Notifications */}
        <button className="p-2 rounded-xl bg-dark-800 border border-dark-700 text-dark-300 hover:text-white hover:bg-dark-700 transition-colors relative">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full"></span>
        </button>

        {/* User avatar */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-white leading-none">{user?.name}</p>
            <p className="text-xs text-dark-400 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
