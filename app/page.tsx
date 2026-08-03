'use client';

import { AppProvider } from '@/app/contexts/AppContext';
import SidebarNav from '@/app/components/SidebarNav';
import TopBar from '@/app/components/TopBar';
import ToolsContainer from '@/app/components/ToolsContainer';

export default function Home() {
  return (
    <AppProvider>
      <div id="root" className="app">
        <SidebarNav />
        <div className="main">
          <TopBar />
          <ToolsContainer />
        </div>
      </div>
    </AppProvider>
  );
}
