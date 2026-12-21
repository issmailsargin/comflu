import React, { useState } from 'react';
import { ComfluProvider, useComflu } from './store/ComfluContext';
import { TopHeader } from './components/comflu/TopHeader';
import { VideoFeedStage } from './components/comflu/VideoFeedStage';
import { CameraScannerView } from './components/comflu/CameraScannerView';
import { CreatorStudioView } from './components/comflu/CreatorStudioView';
import { BagView } from './components/comflu/BagView';
import { ProductBottomSheet } from './components/comflu/ProductBottomSheet';
import { BottomNav } from './components/comflu/BottomNav';
import { CommentsSheet } from './components/comflu/CommentsSheet';
import { ComfluIntroModal } from './components/comflu/ComfluIntroModal';
import { AboutUsModal } from './components/comflu/AboutUsModal';
import { WaitlistModal } from './components/comflu/WaitlistModal';
import { ToastStack } from './components/comflu/ToastStack';
import { FooterBar } from './components/comflu/FooterBar';
import { LegalOnboardingModal } from './components/comflu/LegalOnboardingModal';
import { LegalReaderModal } from './components/comflu/LegalReaderModal';

const ComfluAppShell: React.FC = () => {
  const { state } = useComflu();
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden overflow-x-hidden bg-white text-slate-900">
      {/* Sleek Pure-White Top Navigation Bar */}
      <TopHeader />

      {/* Main Stage */}
      <main className="relative min-h-0 flex-1 overflow-hidden bg-white">
        {state.activeTab === 'reels' && <VideoFeedStage />}
        {state.activeTab === 'camera' && <CameraScannerView />}
        {state.activeTab === 'post' && <CreatorStudioView />}
        {state.activeTab === 'bag' && <BagView />}
      </main>

      {/* Bottom Tab Navigation Bar */}
      <BottomNav />

      {/* Persistent Legal Links & Transparency Disclaimer Footer */}
      <FooterBar onOpenDocument={setLegalDoc} />

      {/* Modals, Sheets & Toast Feedback */}
      <ProductBottomSheet />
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
    <ComfluProvider>
      <ComfluAppShell />
    </ComfluProvider>
  );
}
