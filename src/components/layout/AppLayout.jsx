import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { Toast } from '../common/Toast';
import { useDataset } from '../../context/DatasetContext';

export const AppLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { toast, hideToast } = useDataset();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Collapsible Persistent Sidebar */}
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

      {/* Main Container */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 min-w-0 ${
          isCollapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        {/* Sticky Navbar */}
        <Navbar isCollapsed={isCollapsed} />

        {/* Page Main Content Area */}
        <main className="flex-1 mt-16 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Global Toast Alert */}
      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
};
