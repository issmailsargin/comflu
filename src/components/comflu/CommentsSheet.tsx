import React, { useState } from 'react';
import { X, Heart, Send, MessageCircle } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const CommentsSheet: React.FC = () => {
  const { state, setCommentsVideoId, addComment, toggleLikeComment } = useComflu();
  const [author, setAuthor] = useState('Alex');
  const [text, setText] = useState('');

  if (!state.commentsVideoId) return null;

  const video = state.videos.find((v) => v.id === state.commentsVideoId);
  if (!video) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(video.id, author.trim() || 'Guest', text.trim());
    setText('');
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={() => setCommentsVideoId(null)} />

      <div className="relative z-10 flex h-[70vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border-t border-white/[0.12] bg-[#0D0D11] shadow-2xl">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/15" />

        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-sm font-semibold text-zinc-100">
              Comments ({video.comments.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCommentsVideoId(null)}
            aria-label="Close comments"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {video.comments.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-zinc-500">
              No comments yet. Ask about an item or share a deal.
            </div>
          ) : (
            video.comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-xl border border-white/[0.06] bg-zinc-900/45 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-semibold text-zinc-200">
                      {comment.author.charAt(0)}
                    </span>
                    <span className="text-xs font-medium text-zinc-100">{comment.author}</span>
                    <span className="text-[10px] text-zinc-500">{comment.createdAt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLikeComment(video.id, comment.id)}
                    className={`flex items-center gap-1 text-[11px] ${
                      comment.likedByMe ? 'text-amber-400' : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    <Heart
                      className={`h-3 w-3 ${comment.likedByMe ? 'fill-amber-400' : ''}`}
                    />
                    <span className="font-mono tabular-nums">{comment.likes}</span>
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">{comment.text}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-white/[0.08] bg-[#09090B] p-3.5 space-y-2"
        >
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name"
            className="h-8 w-full rounded-lg border border-white/[0.08] bg-zinc-900/70 px-3 text-[11px] text-zinc-200 outline-none focus:border-cyan-400/50"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a comment..."
              className="h-9 flex-1 rounded-lg border border-white/[0.08] bg-zinc-900 px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-cyan-400/50"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Send comment"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400 text-zinc-950 transition-colors hover:bg-cyan-300 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
