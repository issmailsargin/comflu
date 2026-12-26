import React, { useState } from 'react';
import { ComfluProvider, useComflu } from './store/ComfluContext';
import { TopHeader } from './components/comflu/TopHeader';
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
import { FooterBar } from './components/comflu/FooterBar';
import { LegalOnboardingModal } from './components/comflu/LegalOnboardingModal';
import { LegalReaderModal } from './components/comflu/LegalReaderModal';
import { ErrorBoundary } from './components/comflu/ErrorBoundary';

const ComfluAppShell: React.FC = () => {
  const { state } = useComflu();
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);

  return (
    <div className="relative h-[100dvh] min-h-[100dvh] w-full overflow-hidden overflow-x-hidden bg-white text-slate-900">
      {/* Sleek Pure-White Top Navigation Bar pinned above stage */}
      <div className="absolute inset-x-0 top-0 z-30">
        <TopHeader />
      </div>

      {/* Main Stage locked to 100dvh so Reels never shrink or lose scroll position */}
      <main className="relative h-[100dvh] min-h-[100dvh] w-full shrink-0 overflow-hidden bg-white">
        {state.activeTab === 'post' ? <CreatorStudioView /> : <VideoFeedStage />}
        {state.activeTab === 'camera' && <CameraScannerView />}
        {state.activeTab === 'bag' && <BagView />}
      </main>

      {/* Bottom Tab Navigation Bar & Legal Footer pinned cleanly at bottom */}
      <div className="absolute inset-x-0 bottom-0 z-30">
        <BottomNav />
        <FooterBar onOpenDocument={setLegalDoc} />
      </div>

      {/* Modals, Sheets & Toast Feedback */}
      <CommentsSheet />
      <ComfluIntroModal />
      <AboutUsModal onOpenDocument={setLegalDoc} />
      <WaitlistModal />
      <ToastStack />

      {/* First-Visit Mandatory Legal Gate & Full Document Reader */}
      <LegalOnboardingModal onOpenDocument={setLegalDoc} />
      <LegalReaderModal
        activeDoc={legalDoc}
        onSelectDoc={setLegalDoc}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ComfluProvider>
        <ComfluAppShell />
      </ComfluProvider>
    </ErrorBoundary>
  );
}
