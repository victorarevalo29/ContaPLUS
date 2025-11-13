import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 transition-colors">
      <Sidebar collapsed={!sidebarOpen} onSelect={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col lg:pl-72">
        <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="relative flex-1 bg-slate-950/95 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
