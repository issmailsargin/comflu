import React from 'react';
import {
  X,
  Play,
  ScanLine,
  Scale,
  CheckCircle2,
  Info,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const ComfluIntroModal: React.FC = () => {
  const { state, setIntroModalOpen, setActiveTab } = useComflu();

  if (!state.introModalOpen) return null;

  const handleClose = () => {
    setIntroModalOpen(false, true);
  };

  return (
    <div className="animate-fade-in fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="animate-card-enter relative z-10 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.22)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 font-display text-base font-bold text-white shadow-sm">
              C
            </span>
            <div>
              <h2 className="font-display text-base font-bold tracking-tight text-slate-950">
                Comflu Nedir?
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Sosyal Video Keşfi + Akıllı Fiyat Karşılaştırma
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tanıtımı kapat"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Core Value Proposition */}
          <p className="text-sm leading-relaxed text-slate-700">
            <strong className="font-semibold text-slate-950">Comflu</strong>, kısa ürün
            videolarında veya kameranızla taradığınız herhangi bir fiziksel üründe{' '}
            <strong className="font-semibold text-slate-950">
              tam marka ve modeli saniyeler içinde belirleyip
            </strong>{' '}
            Türkiye’deki büyük pazaryerlerinde en uygun fiyatı bulmanızı sağlar.
          </p>

          {/* 3-Step Visual Workflow */}
          <div className="space-y-2.5">
            <h3 className="font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
              3 Adımda Nasıl Çalışır?
            </h3>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Play className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">1. Keşfet veya Fotoğraf Tara</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Her Reels videosu tek bir ana ürüne odaklanır. Dilerseniz <strong>Tara</strong>{' '}
                  sekmesinden fotoğraf çekebilir veya galeriden görsel yükleyebilirsiniz.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ScanLine className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">2. Marka &amp; Modeli Doğrula</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Görsel analiz üründeki gerçek marka, model ve detayları okur. Güven skoru
                  düşükse sizden doğrulama ister.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Scale className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">3. En Uygun Mağazadan Al</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Trendyol, Hepsiburada, Amazon TR, N11 ile Akakçe &amp; Cimri bağlantılarını
                  karşılaştırın; beğendiklerinizi kalıcı sepetinize kaydedin.
                </p>
              </div>
            </div>
          </div>

          {/* Transparent Separation: Live vs Curated/Demo Data */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Info className="h-3.5 w-3.5 text-blue-600" />
              <span>Canlı Özellikler ve Demo Veriler</span>
            </div>

            <div className="space-y-2 text-[11px] leading-relaxed text-slate-600">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  <strong className="font-semibold text-slate-900">Canlı Çalışan:</strong>{' '}
                  Kamera &amp; galeri fotoğrafından gerçek görsel tanıma API’si, Trendyol /
                  Hepsiburada / Amazon TR / N11 / Akakçe / Cimri canlı arama linkleri, kalıcı
                  alışveriş sepeti, beğeni, yorum, takip ve yeni video ekleme.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>
                  <strong className="font-semibold text-slate-900">Küratörlü / Tahmini:</strong>{' '}
                  Keşfet akışındaki başlangıç Reels içerikleri ve mağaza kartlarındaki TL
                  rakamları referans piyasa tahminleridir; kesin anlık fiyat için karttaki canlı
                  mağaza ve Akakçe butonlarını kullanabilirsiniz.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="flex items-center gap-2.5 border-t border-slate-100 bg-[#F8FAFC] px-6 py-4">
          <button
            type="button"
            onClick={() => {
              setIntroModalOpen(false, true);
              setActiveTab('camera');
            }}
            className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-95"
          >
            <ScanLine className="h-3.5 w-3.5 text-blue-600" />
            <span>Ürün Tara</span>
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-slate-900 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-600 active:scale-95"
          >
            <span>Keşfetmeye Başla</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
