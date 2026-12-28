import React, { useState } from 'react';
import { ComfluProvider, useComflu } from './store/ComfluContext';
import { TopHeader } from './components/comflu/TopHeader';
import { DesktopSidebar } from './components/comflu/DesktopSidebar';
import { VideoFeedStage } from './components/comflu/VideoFeedStage';
import { CameraScannerView } from './components/comflu/CameraScannerView';
import { CreatorStudioView } from './components/comflu/CreatorStudioView';
import { BagView } from './components/comflu/BagView';
import { BottomNav } from './components/comflu/BottomNav';
import { CommentsSheet } from './components/comflu/CommentsSheet';
import { ComfluIntroModal } from './components/comflu/ComfluIntroModal';
import { AboutUsModal } from './components/comflu/AboutUsModal';
import { WaitlistModal } from './components/comflu/WaitlistModal';
import { ToastStack } from './components/comflu/ToastStack';
import { LegalReaderModal } from './components/comflu/LegalReaderModal';
import { WelcomeAuthOverlay } from './components/comflu/WelcomeAuthOverlay';
import { HowToUseModal } from './components/comflu/HowToUseModal';
import { ProfileModal } from './components/comflu/ProfileModal';
import { ErrorBoundary } from './components/comflu/ErrorBoundary';
import { AdminAutomationView } from './components/comflu/AdminAutomationView';

const ComfluAppShell: React.FC = () => {
  const { state } = useComflu();
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1024;
  });

  return (
    <div className="relative h-[100dvh] min-h-[100dvh] w-full overflow-hidden overflow-x-hidden bg-[#070709] text-white">
      {/* Subtle Ambient Obsidian Radial Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% -10%, rgba(37, 99, 235, 0.14), transparent 70%)',
        }}
      />

      {/* Mobile-Only Sleek Top Navigation Bar */}
      <div className="absolute inset-x-0 top-0 z-30 md:hidden">
        <TopHeader />
      </div>

      {/* Tablet & Desktop Floating Expanding Glass Sidebar */}
      <DesktopSidebar
        expanded={sidebarExpanded}
        onToggleExpanded={() => setSidebarExpanded((prev) => !prev)}
        onOpenDocument={setLegalDoc}
      />

      {/* Main Stage locked to 100dvh so Reels never shrink or lose scroll position */}
      <main
        className={`relative z-10 h-[100dvh] min-h-[100dvh] w-full shrink-0 overflow-hidden transition-[padding] duration-300 ease-comflu ${
          sidebarExpanded ? 'md:pl-[268px]' : 'md:pl-[92px]'
        }`}
      >
        {state.activeTab === 'post' ? <CreatorStudioView /> : <VideoFeedStage />}
        {state.activeTab === 'camera' && <CameraScannerView />}
        {state.activeTab === 'bag' && <BagView />}
      </main>

      {/* Mobile Liquid Glass Floating Bottom Dock */}
      <BottomNav />

      {/* Portaled Modals, Sheets, Onboarding & Toast Feedback (all outside Reels DOM tree) */}
      <CommentsSheet />
      <ComfluIntroModal />
      <AboutUsModal onOpenDocument={setLegalDoc} />
      <WaitlistModal />
      <ProfileModal onOpenDocument={setLegalDoc} />
      <HowToUseModal />
      <WelcomeAuthOverlay onOpenDocument={setLegalDoc} />
      <ToastStack />

      {/* Full Legal Document Reader (Portaled above Welcome & Profile) */}
      <LegalReaderModal
        activeDoc={legalDoc}
        onSelectDoc={setLegalDoc}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
};

export default function App() {
  const isAdminAutomationRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin-automation';

  if (isAdminAutomationRoute) {
    return (
      <ErrorBoundary>
        <AdminAutomationView />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ComfluProvider>
        <ComfluAppShell />
      </ComfluProvider>
    </ErrorBoundary>
  );
}
