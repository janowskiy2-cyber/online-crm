import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  CheckSquare,
  Calendar,
  HelpCircle,
  Paperclip,
  Send,
  Heart,
  Eye,
  FileText,
  Search,
  MessageCircle,
  Download,
  Pin,
  Loader2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { showToast } from '../common/ToastProvider';

interface FeedComment {
  id: string;
  author: string;
  authorId?: string;
  avatar?: string;
  date: string;
  text: string;
  file?: { name: string; size: string; version?: number };
  likes: number;
}

interface FeedPost {
  id: string;
  author: string;
  authorId?: string;
  authorAvatar?: string;
  authorRole?: string;
  recipient: string;
  type?: string;
  date: string;
  createdAt?: string;
  text: string;
  file?: { name: string; size: string; version?: number };
  reactions: { type: string; count: number; users: string[] }[];
  views: number;
  isPinned?: boolean;
  comments: FeedComment[];
}

export const LiveFeedView: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'message' | 'task' | 'event' | 'poll' | 'file'>('message');
  const [postText, setPostText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPinnedPost, setIsPinnedPost] = useState(false);
  const [activeReactionPostId, setActiveReactionPostId] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});
  const [posts, setPosts] = useState<FeedPost[]>([]);

  const fetchPosts = async () => {
    try {
      const res = await api.get('/feed');
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        setPosts(res.data);
      } else {
        setPosts([
          {
            id: '1',
            author: 'Наталія Грихіна',
            authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&h=100&fit=crop&crop=face',
            authorRole: 'Юрист (Візи)',
            recipient: 'Всім співробітникам',
            date: 'Сьогодні о 10:35',
            text: 'Шановні колеги! Оновили шаблон комерційної пропозиції для заводів та додали новий розрахунок траншів 4×25%. Прохання ознайомитися та використовувати в роботі.',
            file: { name: 'Новий_договір_та_КП_2026.docx', size: '6.43 КБ', version: 4 },
            reactions: [{ type: '👍', count: 3, users: ['Катерина Шеленкова', 'Дмитро Філаткін', 'Олег Строкатий'] }],
            views: 18,
            isPinned: true,
            comments: []
          }
        ]);
      }
    } catch (e) {
      console.warn('Live feed fetch error:', e);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim() || isPosting) return;
    try {
      setIsPosting(true);
      const res = await api.post('/feed', {
        text: postText.trim(),
        recipient: 'Всім співробітникам',
        type: activeTab,
        isPinned: isPinnedPost
      });
      if (res.data) {
        setPosts(prev => [res.data, ...prev]);
        setPostText('');
        setIsPinnedPost(false);
        showToast('Повідомлення опубліковано');
      }
    } catch {
      showToast('Помилка створення публікації', 'error');
    } finally {
      setIsPosting(false);
    }
  };

  const handleAddReaction = async (postId: string, emoji: string) => {
    try {
      const res = await api.post(`/feed/${postId}/reactions`, { emoji });
      if (res.data?.reactions) {
        setPosts(prev => prev.map(p => (p.id === postId ? { ...p, reactions: res.data.reactions } : p)));
      }
    } catch {
      setPosts(prev =>
        prev.map(p => {
          if (p.id !== postId) return p;
          const myName = currentUser?.name || 'Ви';
          const existing = p.reactions.find(r => r.type === emoji);
          let updated = [...p.reactions];
          if (existing) {
            if (existing.users.includes(myName)) {
              updated = updated
                .map(r => (r.type === emoji ? { ...r, count: r.count - 1, users: r.users.filter(u => u !== myName) } : r))
                .filter(r => r.count > 0);
            } else {
              updated = updated.map(r => (r.type === emoji ? { ...r, count: r.count + 1, users: [...r.users, myName] } : r));
            }
          } else {
            updated.push({ type: emoji, count: 1, users: [myName] });
          }
          return { ...p, reactions: updated };
        })
      );
    }
    setActiveReactionPostId(null);
  };

  const handleAddComment = async (postId: string) => {
    const text = commentInputs[postId];
    if (!text?.trim()) return;
    try {
      const res = await api.post(`/feed/${postId}/comments`, { text: text.trim() });
      if (res.data) {
        setPosts(prev => prev.map(p => (p.id === postId ? { ...p, comments: [...p.comments, res.data] } : p)));
        setCommentInputs(prev => ({ ...prev, [postId]: '' }));
      }
    } catch {
      showToast('Помилка надсилання коментаря', 'error');
    }
  };

  const handleTogglePin = async (postId: string) => {
    try {
      const res = await api.post(`/feed/${postId}/pin`);
      if (res.data?.success) {
        setPosts(prev => prev.map(p => (p.id === postId ? { ...p, isPinned: res.data.isPinned } : p)));
        showToast(res.data.isPinned ? 'Закріплено як оголошення' : 'Відкріплено');
      }
    } catch {}
  };

  const visiblePosts = searchQuery.trim()
    ? posts.filter(p => `${p.author} ${p.text}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : posts;

  const availableEmojis = ['👍', '❤️', '🎉', '🔥', '👏'];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <h1 className="hidden md:block font-display text-sm font-bold text-ink tracking-tight">Стрічка команди</h1>
          <span className="font-mono text-xs text-ink-muted px-2.5 py-0.5 rounded-full bg-surface border border-line">{posts.length} подій</span>
        </div>

        <div className="relative flex-1 sm:flex-initial sm:w-52 max-w-[220px]">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.7} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Пошук у стрічці..."
            className="crm-input h-9 rounded-full pl-8.5 pl-8 text-xs"
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Publisher Card */}
          <div className="bg-surface border border-line rounded-[24px] overflow-hidden shadow-card">
            <div className="flex items-center gap-1 px-3 pt-2.5 border-b border-line overflow-x-auto scrollbar-none text-xs">
              {[
                { id: 'message' as const, label: 'Повідомлення', icon: MessageSquare },
                { id: 'task' as const, label: 'Завдання', icon: CheckSquare },
                { id: 'event' as const, label: 'Подія', icon: Calendar },
                { id: 'poll' as const, label: 'Опитування', icon: HelpCircle },
                { id: 'file' as const, label: 'Файл', icon: Paperclip }
              ].map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-2 px-2.5 flex items-center gap-1.5 border-b-2 transition whitespace-nowrap ${
                      isActive ? 'border-ink text-ink font-medium' : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={1.65} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleCreatePost} className="p-4 space-y-3">
              <textarea
                rows={3}
                placeholder="Написати повідомлення або оголошення для команди..."
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none resize-none"
              />
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-line flex-wrap">
                <div className="flex items-center gap-2 text-xs">
                  <span className="crm-badge bg-subtle border-line text-ink-2">Всім співробітникам</span>
                  <button
                    type="button"
                    onClick={() => setIsPinnedPost(p => !p)}
                    className={`h-7 px-2.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition ${
                      isPinnedPost
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
                        : 'bg-surface text-ink-2 border-line hover:bg-hover'
                    }`}
                  >
                    <Pin className="w-3 h-3" />
                    <span>Закріпити в «Сьогодні»</span>
                  </button>
                </div>

                <button type="submit" disabled={!postText.trim() || isPosting} className="crm-btn-primary h-8">
                  {isPosting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Опублікувати</span>
                </button>
              </div>
            </form>
          </div>

          {/* Posts Stream */}
          <div className="space-y-3">
            {visiblePosts.map(post => (
              <article key={post.id} className="bg-surface border border-line rounded-xl p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {post.authorAvatar ? (
                      <img src={post.authorAvatar} alt={post.author} className="w-8 h-8 rounded-full object-cover ring-1 ring-line flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-subtle border border-line flex items-center justify-center font-semibold text-xs text-ink flex-shrink-0">
                        {post.author?.[0] || 'U'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs flex-wrap">
                        <span className="font-semibold text-ink">{post.author}</span>
                        <span className="text-ink-muted">·</span>
                        <span className="text-ink-2">{post.recipient}</span>
                        {post.isPinned && (
                          <span className="crm-badge bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25">
                            Закріплено
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {post.date} {post.authorRole ? `· ${post.authorRole}` : ''}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePin(post.id)}
                    title={post.isPinned ? 'Відкріпити' : 'Закріпити'}
                    className={`crm-btn-ghost w-7 h-7 p-0 ${post.isPinned ? 'text-amber-500' : ''}`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{post.text}</p>

                {post.file && (
                  <div className="p-3 bg-subtle border border-line rounded-lg flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-ink-2 flex-shrink-0" />
                      <div className="min-w-0">
                        <div className="font-medium text-ink truncate">{post.file.name}</div>
                        <div className="text-[11px] text-ink-muted">
                          {post.file.size} {post.file.version ? `· Версія ${post.file.version}` : ''}
                        </div>
                      </div>
                    </div>
                    <button type="button" className="crm-btn-ghost w-7 h-7 p-0" title="Завантажити">
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2 text-xs relative">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setActiveReactionPostId(activeReactionPostId === post.id ? null : post.id)}
                        className="flex items-center gap-1.5 text-ink-2 hover:text-ink transition"
                      >
                        <Heart className="w-3.5 h-3.5" strokeWidth={1.7} />
                        <span>Реакція</span>
                      </button>

                      {activeReactionPostId === post.id && (
                        <div className="absolute -top-11 left-0 z-30 p-1 bg-surface border border-line rounded-xl shadow-popover flex items-center gap-1">
                          {availableEmojis.map(emoji => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleAddReaction(post.id, emoji)}
                              className="w-7 h-7 rounded-lg hover:bg-hover flex items-center justify-center text-sm transition"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => document.getElementById(`comment-input-${post.id}`)?.focus()}
                      className="flex items-center gap-1.5 text-ink-2 hover:text-ink transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.7} />
                      <span>Коментувати</span>
                    </button>
                  </div>

                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-ink-muted">
                    <Eye className="w-3.5 h-3.5" />
                    {post.views}
                  </span>
                </div>

                {post.reactions.filter(r => (r.count || 0) > 0).length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {post.reactions.filter(r => (r.count || 0) > 0).map((r, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddReaction(post.id, r.type)}
                        title={r.users.join(', ')}
                        className="px-2 py-0.5 rounded-full bg-subtle hover:bg-hover border border-line flex items-center gap-1 text-xs transition"
                      >
                        <span>{r.type}</span>
                        <span className="font-mono text-[11px] font-medium text-ink">{r.count}</span>
                      </button>
                    ))}
                  </div>
                )}

                {post.comments.length > 0 && (
                  <div className="space-y-2 pt-2 pl-3 border-l-2 border-line">
                    {post.comments.map(c => (
                      <div key={c.id} className="text-xs space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-ink">{c.author}</span>
                          <span className="text-[10.5px] text-ink-muted">{c.date}</span>
                        </div>
                        <p className="text-ink-2 leading-relaxed">{c.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <input
                    id={`comment-input-${post.id}`}
                    type="text"
                    placeholder="Написати коментар..."
                    value={commentInputs[post.id] || ''}
                    onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddComment(post.id);
                      }
                    }}
                    className="crm-input h-8 text-xs flex-1"
                  />
                  <button type="button" onClick={() => handleAddComment(post.id)} className="crm-btn-secondary h-8 w-8 p-0">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
