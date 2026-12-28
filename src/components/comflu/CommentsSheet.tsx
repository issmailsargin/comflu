import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Heart, Send, MessageCircle } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const CommentsSheet: React.FC = () => {
  const { state, setCommentsVideoId, addComment, toggleLikeComment } = useComflu();
  const [author, setAuthor] = useState('Misafir');
  const [text, setText] = useState('');

  if (!state.commentsVideoId) return null;

  const video = state.videos.find((v) => v.id === state.commentsVideoId);
  if (!video || typeof document === 'undefined') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(video.id, author.trim() || 'Misafir', text.trim());
    setText('');
  };

  return createPortal(
    <div className="animate-fade-in fixed inset-0 z-[9999] flex items-end justify-center bg-black/55 dark:bg-black/70">
      <div className="fixed inset-0" onClick={() => setCommentsVideoId(null)} />

      <div className="animate-modal-spring relative z-10 flex h-[70dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border-t border-black/[0.08] bg-white text-[#0B0B0F] shadow-[0_-24px_80px_rgba(0,0,0,0.22)] dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_-24px_80px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-3.5 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
            <h2 className="font-display text-sm font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
              Yorumlar ({video.comments.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCommentsVideoId(null)}
            aria-label="Yorumları kapat"
            className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/[0.09] bg-black/[0.04] text-[#52525B] transition-all hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/70 dark:hover:bg-white/[0.12] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4 pb-6">
          {video.comments.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[#52525B] dark:text-[#9CA3AF]">
              Henüz yorum yok. Ürün kalitesi veya fiyat hakkında ilk soruyu sen sor.
            </div>
          ) : (
            video.comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-2xl border border-black/[0.07] bg-[#F5F5F7] p-3 dark:border-white/[0.08] dark:bg-[#16181E]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB]/12 text-[10px] font-bold text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                      {comment.author.charAt(0).toUpperCase()}
                    </span>
                    <span className="text-xs font-semibold text-[#0B0B0F] dark:text-white">
                      {comment.author}
                    </span>
                    <span className="text-[10px] text-[#52525B] dark:text-white/40">
                      {comment.createdAt}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLikeComment(video.id, comment.id)}
                    className={`flex items-center gap-1 text-[11px] transition-colors ${
                      comment.likedByMe
                        ? 'text-rose-500 dark:text-rose-400'
                        : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-white/45 dark:hover:text-white'
                    }`}
                  >
                    <Heart
                      className={`h-3 w-3 ${
                        comment.likedByMe ? 'fill-rose-500 dark:fill-rose-400' : ''
                      }`}
                    />
                    <span className="font-mono tabular-nums">{comment.likes}</span>
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#0B0B0F]/85 dark:text-white/80">
                  {comment.text}
                </p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-2 border-t border-black/[0.08] bg-[#F5F5F7] px-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5 dark:border-white/[0.08] dark:bg-[#0B0C0F]"
        >
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Adın"
            className="h-9 w-full rounded-xl border border-black/[0.1] bg-white px-3 text-[11px] text-[#0B0B0F] placeholder:text-[#52525B]/60 outline-none focus:border-[#2563EB] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#3B82F6]"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Yorum yaz..."
              className="h-11 min-h-[44px] flex-1 rounded-xl border border-black/[0.1] bg-white px-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/60 outline-none focus:border-[#2563EB] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#3B82F6]"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Yorum gönder"
              className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white transition-all hover:bg-[#3B82F6] active:scale-[0.95] disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
