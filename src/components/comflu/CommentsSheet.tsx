import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Heart, Send, MessageCircle } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const CommentsSheet: React.FC = () => {
  const { state, setCommentsVideoId, addComment, toggleLikeComment } = useComflu();
  const [author, setAuthor] = useState('Alex');
  const [text, setText] = useState('');

  if (!state.commentsVideoId) return null;

  const video = state.videos.find((v) => v.id === state.commentsVideoId);
  if (!video || typeof document === 'undefined') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(video.id, author.trim() || 'Guest', text.trim());
    setText('');
  };

  return createPortal(
    <div className="animate-fade-in fixed inset-0 z-[9999] flex items-end justify-center bg-black/55">
      <div className="fixed inset-0" onClick={() => setCommentsVideoId(null)} />

      <div className="animate-sheet-rise relative z-10 flex h-[70dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-[0_-24px_70px_rgba(15,23,42,0.18)]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-200" />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-blue-600" />
            <h2 className="font-display text-sm font-bold text-slate-950">
              Comments ({video.comments.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCommentsVideoId(null)}
            aria-label="Close comments"
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {video.comments.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500">
              No comments yet. Ask about sizing, value, or share your review.
            </div>
          ) : (
            video.comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-950 text-[10px] font-bold text-white">
                      {comment.author.charAt(0)}
                    </span>
                    <span className="text-xs font-semibold text-slate-950">{comment.author}</span>
                    <span className="text-[10px] text-slate-400">{comment.createdAt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLikeComment(video.id, comment.id)}
                    className={`flex items-center gap-1 text-[11px] transition-colors ${
                      comment.likedByMe ? 'text-rose-500' : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <Heart
                      className={`h-3 w-3 ${comment.likedByMe ? 'fill-rose-500' : ''}`}
                    />
                    <span className="font-mono tabular-nums">{comment.likes}</span>
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{comment.text}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-2 border-t border-slate-100 bg-white px-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5"
        >
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[11px] text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a comment..."
              className="h-11 min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Send comment"
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white transition-all hover:bg-blue-600 active:scale-95 disabled:opacity-40"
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
