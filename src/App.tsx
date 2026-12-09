import React from 'react';
import { ComfluProvider, useComflu } from './store/ComfluContext';
import { VideoFeedStage } from './components/comflu/VideoFeedStage';
import { CameraScannerView } from './components/comflu/CameraScannerView';
import { SimplePostView } from './components/comflu/SimplePostView';
import { BagView } from './components/comflu/BagView';
import { ProductBottomSheet } from './components/comflu/ProductBottomSheet';
import { BottomNav } from './components/comflu/BottomNav';
import { CommentsSheet } from './components/comflu/CommentsSheet';
import { ToastStack } from './components/comflu/ToastStack';

const ComfluAppShell: React.FC = () => {
  const { state } = useComflu();

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#09090B] text-zinc-100">
      {/* Main Full-Bleed Mobile-First Stage */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {state.activeTab === 'reels' && <VideoFeedStage />}
        {state.activeTab === 'camera' && <CameraScannerView />}
        {state.activeTab === 'post' && <SimplePostView />}
        {state.activeTab === 'bag' && <BagView />}
      </main>

      {/* Bottom Tab Navigation Bar */}
      <BottomNav />

      {/* Mobile-First Bottom Sheets & Toasts */}
      <ProductBottomSheet />
      <CommentsSheet />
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
