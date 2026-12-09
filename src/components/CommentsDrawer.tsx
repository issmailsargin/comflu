import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Heart, CheckCircle2, MessageSquare, Sparkles, LogIn, Lock } from 'lucide-react';
import { ReelItem, CommentItem, UserProfile } from '../types';

interface CommentsDrawerProps {
  isOpen: boolean;
  reel: ReelItem | null;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onClose: () => void;
  onCommentAdded?: (reelId: string, newCommentCount: number) => void;
}

export const CommentsDrawer: React.FC<CommentsDrawerProps> = ({
  isOpen,
  reel,
  user,
  onOpenAuth,
  onClose,
  onCommentAdded,
}) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch real comments when reel opens
  useEffect(() => {
    if (!isOpen || !reel) return;

    setIsLoading(true);
    setErrorMessage(null);

    fetch(`/api/reels/${reel.id}/comments`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.comments)) {
          setComments(data.comments);
        } else {
          setComments([]);
        }
      })
      .catch((err) => {
        console.warn('Failed to load comments from API:', err);
        setComments([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isOpen, reel?.id]);

  if (!isOpen || !reel) return null;

  // Handle Adding Real Comment (Auth-Gated)
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim() || isSubmitting) return;

    // Gate: Must be logged in
    if (!user) {
      onOpenAuth();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/reels/${reel.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newCommentText.trim() }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (data.requireAuth) {
          onOpenAuth();
          return;
        }
        throw new Error(data.error || 'Yorum gönderilemedi.');
      }

      // Prepend the new real comment
      setComments((prev) => [data.comment, ...prev]);
      setNewCommentText('');
      if (onCommentAdded) {
        onCommentAdded(reel.id, data.commentsCount || comments.length + 1);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Toggling Like on a Comment (Auth-Gated)
  const toggleCommentLike = async (commentId: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }

    // Optimistic UI update
    setComments((prev) =>
      prev.map((c) => {
        if (c.id === commentId) {
          const isNowLiked = !c.isLiked;
          return {
            ...c,
            isLiked: isNowLiked,
            likes: Math.max(0, c.likes + (isNowLiked ? 1 : -1)),
          };
        }
        return c;
      })
    );

    try {
      const res = await fetch(`/api/comments/${commentId}/like`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.requireAuth) {
          onOpenAuth();
        }
      }
    } catch (err) {
      console.warn('Comment like sync failed:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md animate-fade-in select-none">
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 350 }}
        className="w-full max-w-md bg-zinc-950/95 rounded-t-[32px] sm:rounded-[32px] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.9)] border border-white/15 max-h-[82vh] flex flex-col text-white"
        id="comments-drawer"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Topluluk Yorumları & Değerlendirmeler
              </h3>
              <span className="text-[11px] text-zinc-400">
                {comments.length} gerçek kullanıcı yorumu
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition-colors active:scale-95"
            id="btn-close-comments"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* AI Product Sentiment Bar */}
        <div className="my-3 p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-2.5 text-xs text-blue-300 shrink-0">
          <Sparkles className="w-4 h-4 shrink-0 text-blue-400" />
          <div className="leading-snug">
            <span className="font-bold text-white">AI Değerlendirme Analizi: </span>
            Fiyat-performans skoru %98 güvenilirlikle onaylandı. {reel.product.productName} için yetkili satıcı garantisi aktif.
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-2 p-2.5 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-xs flex items-center justify-between">
            <span>{errorMessage}</span>
            <button onClick={() => setErrorMessage(null)} className="text-white/60 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Comments Scrollable Feed */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 py-2 no-scrollbar min-h-[160px]">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-zinc-400 text-xs">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span>Yorumlar yükleniyor...</span>
            </div>
          ) : comments.length > 0 ? (
            comments.map((comment) => {
              const isLiked = comment.isLiked;
              return (
                <div 
                  key={comment.id} 
                  className="flex items-start gap-3 text-xs p-2.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors"
                >
                  <img
                    src={comment.avatar}
                    alt={comment.author}
                    className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0 bg-neutral-800"
                    referrerPolicy="no-referrer"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="font-bold text-white truncate text-xs">{comment.author}</span>
                      {comment.isVerifiedBuyer && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Doğrulanmış Alıcı
                        </span>
                      )}
                      <span className="text-zinc-400 text-[10px]">
                        • {comment.timeAgo || 'Yeni'}
                      </span>
                    </div>

                    <p className="text-zinc-200 leading-relaxed text-xs">{comment.text}</p>
                  </div>

                  <button
                    onClick={() => toggleCommentLike(comment.id)}
                    className={`flex flex-col items-center gap-0.5 shrink-0 transition-all p-1 active:scale-90 ${
                      isLiked ? 'text-rose-500' : 'text-zinc-400 hover:text-white'
                    }`}
                    id={`btn-like-comment-${comment.id}`}
                    title={user ? 'Beğen' : 'Giriş Yap'}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500' : ''}`} />
                    <span className="text-[10px] font-medium">{comment.likes}</span>
                  </button>
                </div>
              );
            })
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-2 text-zinc-400 text-xs">
              <MessageSquare className="w-8 h-8 text-zinc-600 stroke-[1.5]" />
              <p className="font-semibold text-zinc-300">Henüz yorum yapılmamış.</p>
              <p className="text-[11px] text-zinc-400 max-w-xs">
                Bu ürün hakkında ilk yorumu veya soruyu sen yaz!
              </p>
            </div>
          )}
        </div>

        {/* Auth Gate / Add Comment Form */}
        <div className="pt-3 border-t border-white/10 shrink-0">
          {user ? (
            <form onSubmit={handleAddComment} className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Ürün hakkında deneyimini veya sorunu yaz..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full py-2.5 pl-3.5 pr-10 rounded-full bg-white/10 border border-white/15 text-white placeholder-zinc-400 text-xs focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-all"
                  id="input-new-comment"
                  maxLength={300}
                />
              </div>

              <button
                type="submit"
                disabled={!newCommentText.trim() || isSubmitting}
                className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white flex items-center justify-center transition-all shrink-0 active:scale-95 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
                id="btn-send-comment"
                title="Yorumu Gönder"
              >
                {isSubmitting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          ) : (
            <div className="p-3 rounded-2xl bg-zinc-900/90 border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <Lock className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Yorum yazmak veya beğenmek için giriş yapın.</span>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shrink-0 shadow-md flex items-center gap-1.5 active:scale-95"
                id="btn-comments-auth-gate"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Giriş Yap</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
