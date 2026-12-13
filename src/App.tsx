import React from 'react';
import { ComfluProvider, useComflu } from './store/ComfluContext';
import { TopHeader } from './components/comflu/TopHeader';
import { VideoFeedStage } from './components/comflu/VideoFeedStage';
import { CameraScannerView } from './components/comflu/CameraScannerView';
import { SimplePostView } from './components/comflu/SimplePostView';
import { BagView } from './components/comflu/BagView';
import { ProductBottomSheet } from './components/comflu/ProductBottomSheet';
import { BottomNav } from './components/comflu/BottomNav';
import { CommentsSheet } from './components/comflu/CommentsSheet';
import { CreatorProfileSheet } from './components/comflu/CreatorProfileSheet';
import { ComfluIntroModal } from './components/comflu/ComfluIntroModal';
import { AboutUsModal } from './components/comflu/AboutUsModal';
import { WaitlistModal } from './components/comflu/WaitlistModal';
import { ToastStack } from './components/comflu/ToastStack';

const ComfluAppShell: React.FC = () => {
  const { state } = useComflu();

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden overflow-x-hidden bg-white text-slate-900">
      {/* Sleek Pure-White Top Navigation Bar */}
      <TopHeader />

      {/* Main Stage */}
      <main className="relative min-h-0 flex-1 overflow-hidden bg-white">
        {state.activeTab === 'reels' && <VideoFeedStage />}
        {state.activeTab === 'camera' && <CameraScannerView />}
        {state.activeTab === 'post' && <SimplePostView />}
        {state.activeTab === 'bag' && <BagView />}
      </main>

      {/* Bottom Tab Navigation Bar */}
      <BottomNav />

      {/* Modals, Sheets & Toast Feedback */}
      <ProductBottomSheet />
      <CommentsSheet />
      <CreatorProfileSheet />
      <ComfluIntroModal />
      <AboutUsModal />
      <WaitlistModal />
      <ToastStack />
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
