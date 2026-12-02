import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X, FileText, Briefcase, BarChart3, Users, Code } from 'lucide-react';
import useAuthStore from '../store/authStore';
import { useState } from 'react';
import { getNavItems } from './navbarConfig';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = getNavItems(user);

  const isActiveRoute = (to) => {
    if (!to) return false;
    if (to === '/candidate-reports') {
      return location.pathname === to || location.pathname.startsWith('/candidate-reports/');
    }
    return location.pathname === to;
  };

  return (
    <nav className="border-b border-slate-200 bg-white/90 backdrop-blur-sm shadow-[0_1px_0_rgba(15,23,42,0.04)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 shadow-sm">
              <span className="text-sm font-extrabold text-white">IP</span>
            </div>
            <span className="hidden text-lg font-bold tracking-[-0.04em] text-slate-900 sm:inline">HireLens</span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                {navItems.map((item) => {
                  const active = isActiveRoute(item.to);
                  const iconMap = {
                    Dashboard: <Users size={17} className="mr-1.5" />,
                    Resume: <FileText size={17} className="mr-1.5" />,
                    'Resume Analysis': <BarChart3 size={17} className="mr-1.5" />,
                    Interview: <Briefcase size={17} className="mr-1.5" />,
                    'My Report': <Briefcase size={17} className="mr-1.5" />,
                    Candidates: <Users size={17} className="mr-1.5" />,
                    'Candidate Reports': <BarChart3 size={17} className="mr-1.5" />,
                    Interviews: <Briefcase size={17} className="mr-1.5" />,
                    'Quiz Management': <FileText size={17} className="mr-1.5" />,
                    Profile: <Users size={17} className="mr-1.5" />,
                    Practice: <Code size={17} className="mr-1.5" />,
                  };

                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      className={`flex items-center rounded-xl px-3 py-2 text-sm font-medium transition ${
                        active
                          ? 'bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {iconMap[item.label]}
                      {item.label}
                    </Link>
                  );
                })}

                <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-4">
                  <span className="text-sm font-medium text-slate-600">
                    {user.firstName} {user.lastName}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
                  >
                    <LogOut size={17} />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-slate-700 transition hover:bg-slate-100 md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {isMobileMenuOpen && (
          <div className="space-y-2 border-t border-slate-200 pb-4 pt-3 md:hidden">
            {user ? (
              <>
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`block rounded-xl px-3 py-2 text-sm font-medium ${
                      isActiveRoute(item.to)
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="px-3 py-2 text-sm font-medium text-slate-600">
                  {user.firstName} {user.lastName}
                </div>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white"
                >
                  <LogOut size={17} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="block rounded-xl bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
