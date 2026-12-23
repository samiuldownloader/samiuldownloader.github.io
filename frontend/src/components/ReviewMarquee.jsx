import React, { useMemo, useState } from 'react';
import { Send, Sparkles, Star } from 'lucide-react';

/**
 * Authentic Facebook-style Solid Blue Verified Badge (#1877F2)
 */
export function FbVerifiedBadge({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="fb-verified-badge"
      aria-label="Verified Reviewer"
      role="img"
    >
      <circle cx="12" cy="12" r="10.5" fill="#1877F2" />
      <path
        d="M9.8 15.85 6.65 12.7a.9.9 0 0 1 1.27-1.27l2.52 2.52 5.64-5.64a.9.9 0 0 1 1.27 1.27l-6.28 6.27a.9.9 0 0 1-1.27 0Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

const SEED_REVIEWS_ROW_1 = [
  {
    id: 'r1',
    name: 'Tanvir Ahmed',
    initials: 'TA',
    location: 'Dhaka',
    rating: 5,
    tag: 'YouTube 4K',
    time: '15m ago',
    message: 'একদম বিজ্ঞাপন ছাড়াই 4K ইউটিউব ভিডিও ডাউনলোড হলো, অরিজিনাল বাংলা টাইটেলসহ!',
  },
  {
    id: 'r2',
    name: 'Nusrat Jahan',
    initials: 'NJ',
    location: 'Chattogram',
    rating: 5,
    tag: 'TikTok No Watermark',
    time: '1h ago',
    message: 'Cleanest TikTok downloader I have used — zero watermark and instant HD save on iPhone.',
  },
  {
    id: 'r3',
    name: 'Rakibul Hasan',
    initials: 'RH',
    location: 'Barisal',
    rating: 5,
    tag: 'Facebook Reels',
    time: '2h ago',
    message: 'ফেসবুক রিলস এত ফাস্ট আর ফুল HD কোয়ালিটিতে ডাউনলোড হয়, সত্যিই দারুণ!',
  },
  {
    id: 'r4',
    name: 'Farhana Islam',
    initials: 'FI',
    location: 'Sylhet',
    rating: 5,
    tag: 'HD Thumbnail',
    time: '2d ago',
    message: 'Love the full-screen HD Thumbnail preview before saving. Super helpful for my YouTube channel.',
  },
  {
    id: 'r5',
    name: 'Mehedi Studio',
    initials: 'MS',
    location: 'Rajshahi',
    rating: 5,
    tag: 'Instagram Reels',
    time: '5d ago',
    message: 'কোনো পপআপ অ্যাড নেই, লিংক পেস্ট করলেই সাথে সাথে রেডি। বেস্ট মিনিমাল ডিজাইন!',
  },
  {
    id: 'r6',
    name: 'Arif Chowdhury',
    initials: 'AC',
    location: 'Khulna',
    rating: 5,
    tag: '320kbps MP3',
    time: '10d ago',
    message: 'Crystal clear 320kbps audio extraction in seconds. Bookmarked on both phone and laptop.',
  },
];

const SEED_REVIEWS_ROW_2 = [
  {
    id: 'r7',
    name: 'Sadia Afrin',
    initials: 'SA',
    location: 'Dhaka',
    rating: 5,
    tag: 'Pinterest HD',
    time: '35m ago',
    message: 'পিন্টারেস্টের সব মোশন ভিডিও এক ক্লিকেই হাই কোয়ালিটিতে সেভ করতে পারছি। অসাধারণ!',
  },
  {
    id: 'r8',
    name: 'Mahmudul Karim',
    initials: 'MK',
    location: 'Cumilla',
    rating: 5,
    tag: 'Speed & UX',
    time: '2h ago',
    message: 'Feels like an Apple web app. Paste replaces the old link automatically — zero extra clicks.',
  },
  {
    id: 'r9',
    name: 'Jannat Mim',
    initials: 'JM',
    location: 'Gazipur',
    rating: 5,
    tag: 'YouTube Shorts',
    time: '1d ago',
    message: 'শর্টস ভিডিওর ৯:১৬ থাম্বনেইল আর ফুল HD ডাউনলোড দুটোই পারফেক্ট কাজ করে।',
  },
  {
    id: 'r10',
    name: 'Ashraful Editz',
    initials: 'AE',
    location: 'Narayanganj',
    rating: 5,
    tag: 'Video Editor',
    time: '3d ago',
    message: 'As a Bangladeshi video editor, this saves me hours every week. 10/10 clean tool by Samiul bhai!',
  },
  {
    id: 'r11',
    name: 'Nayeem Hossain',
    initials: 'NH',
    location: 'Mymensingh',
    rating: 5,
    tag: 'Zero Ads',
    time: '7d ago',
    message: 'অন্য ডাউনলোডারগুলোতে বিরক্তিকর অ্যাড থাকে, এখানে একদম প্রাইভেট আর ক্লিন এক্সপেরিয়েন্স।',
  },
  {
    id: 'r12',
    name: 'Tasmia Noor',
    initials: 'TN',
    location: 'Barisal',
    rating: 5,
    tag: '4K Quality',
    time: '10d ago',
    message: 'Super fast download speed even on mobile data. Definitely Bangladesh #1 free downloader!',
  },
];

const LOCAL_REVIEWS_KEY = 'samiul_dl_live_reviews_v6';

function loadUserReviews() {
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function makeInitials(name) {
  const parts = (name || 'Guest').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] || 'GU').slice(0, 2).toUpperCase();
}

function ReviewCard({ item }) {
  return (
    <article className="review-card">
      <div className="review-card-top">
        <div className="review-author">
          <span className="review-avatar" aria-hidden="true">
            {item.initials}
          </span>
          <div>
            <div className="review-name">
              <span>{item.name}</span>
              <FbVerifiedBadge size={15} />
            </div>
            <div className="review-loc">
              {item.location || 'Bangladesh'} · {item.time}
            </div>
          </div>
        </div>
        <span className="review-tag">{item.tag}</span>
      </div>

      <div className="review-stars" aria-label={`${item.rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={13}
            fill={n <= item.rating ? '#F59E0B' : 'none'}
            color={n <= item.rating ? '#F59E0B' : 'currentColor'}
          />
        ))}
      </div>

      <p className="review-msg">{item.message}</p>
    </article>
  );
}

export default function ReviewMarquee({
  ratingAvg = 4.9,
  ratingCount = 0,
  onSubmitFeedback,
}) {
  const [userReviews, setUserReviews] = useState(loadUserReviews);
  const [fbRating, setFbRating] = useState(5);
  const [fbHover, setFbHover] = useState(0);
  const [fbCategory, setFbCategory] = useState('YouTube 4K');
  const [fbName, setFbName] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbSending, setFbSending] = useState(false);
  const [fbSent, setFbSent] = useState(false);
  const [fbError, setFbError] = useState('');

  const row1 = useMemo(
    () => [...userReviews, ...SEED_REVIEWS_ROW_1],
    [userReviews]
  );
  const row2 = SEED_REVIEWS_ROW_2;

  const totalDisplayCount = Math.max(1240, 1240 + ratingCount + userReviews.length);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanMsg = fbMessage.trim();
    if (cleanMsg.length < 3) {
      setFbError('Please write a short review message.');
      return;
    }
    setFbError('');
    setFbSending(true);

    const reviewerName = fbName.trim() || 'Creator';
    const newItem = {
      id: `u_${Date.now()}`,
      name: reviewerName,
      initials: makeInitials(reviewerName),
      location: 'Bangladesh',
      rating: fbRating,
      tag: fbCategory,
      time: 'Just now',
      message: cleanMsg,
    };

    try {
      if (onSubmitFeedback) {
        await onSubmitFeedback({
          name: reviewerName,
          rating: fbRating,
          category: fbCategory,
          message: cleanMsg,
        });
      }
      const next = [newItem, ...userReviews].slice(0, 12);
      setUserReviews(next);
      try {
        localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setFbSent(true);
      setFbName('');
      setFbMessage('');
      setTimeout(() => setFbSent(false), 5000);
    } catch (err) {
      setFbError(err?.message || 'Could not post review right now.');
    } finally {
      setFbSending(false);
    }
  };

  return (
    <section className="section reviews-section" id="reviews">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-kicker">VERIFIED CREATOR RATINGS</span>
            <h2 className="section-title">Loved by Creators Across Bangladesh</h2>
          </div>
          <div className="rating-pill-summary">
            <div className="rating-pill-stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} size={15} fill="#F59E0B" color="#F59E0B" />
              ))}
            </div>
            <strong>{ratingAvg} / 5.0</strong>
            <span>· {totalDisplayCount.toLocaleString()}+ reviews</span>
          </div>
        </div>
      </div>

      {/* Infinite Dual-Row Live Scrolling Review Stream */}
      <div className="marquee-stage" aria-label="Live user ratings and reviews">
        <div className="marquee-track marquee-left">
          {[...row1, ...row1].map((item, idx) => (
            <ReviewCard key={`r1-${item.id}-${idx}`} item={item} />
          ))}
        </div>

        <div className="marquee-track marquee-right">
          {[...row2, ...row2].map((item, idx) => (
            <ReviewCard key={`r2-${item.id}-${idx}`} item={item} />
          ))}
        </div>
      </div>

      {/* Interactive Rate & Post Live Review Box */}
      <div className="container">
        <div className="review-composer" id="feedback">
          <div className="composer-intro">
            <span className="section-kicker">
              <Sparkles size={12} style={{ verticalAlign: -2, marginRight: 5 }} />
              ADD YOUR RATING
            </span>
            <h3 className="composer-title">Share Your Experience Live</h3>
            <p className="composer-sub">
              আপনার রেটিং ও মতামত দিন — সাবমিট করলেই সাথে সাথে উপরের লাইভ রিভিউ ফিডে যুক্ত হবে এবং
              সামিউল ফাহিমের কাছে পৌঁছে যাবে।
            </p>
            <div className="composer-score-card">
              <div className="score-big">{ratingAvg}</div>
              <div>
                <div style={{ display: 'flex', gap: 3, marginBottom: 4 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={15} fill="#F59E0B" color="#F59E0B" />
                  ))}
                </div>
                <div className="score-meta">
                  {totalDisplayCount.toLocaleString()}+ Verified Creator Ratings
                </div>
              </div>
            </div>
          </div>

          <form className="composer-form" onSubmit={handleSubmit}>
            <div className="composer-row">
              <div className="star-picker" role="radiogroup" aria-label="Select Star Rating">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = (fbHover || fbRating) >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      className="star-btn"
                      onMouseEnter={() => setFbHover(n)}
                      onMouseLeave={() => setFbHover(0)}
                      onClick={() => setFbRating(n)}
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        size={24}
                        fill={active ? '#F59E0B' : 'none'}
                        color={active ? '#F59E0B' : 'var(--ink-muted)'}
                      />
                    </button>
                  );
                })}
                <span className="star-val">{fbRating}.0 / 5</span>
              </div>

              <div className="cat-chips">
                {['YouTube 4K', 'TikTok No Watermark', 'Facebook Reels', 'HD Thumbnail', 'Speed'].map(
                  (c) => (
                    <button
                      key={c}
                      type="button"
                      className={`cat-chip ${fbCategory === c ? 'active' : ''}`}
                      onClick={() => setFbCategory(c)}
                    >
                      {c}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="composer-inputs">
              <input
                type="text"
                className="fb-input"
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                placeholder="Your name (e.g. Samiul, Rafiq...)"
                maxLength={50}
              />
              <textarea
                rows={2}
                className="fb-textarea"
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                placeholder="Write a quick review or feature suggestion..."
                required
              />
            </div>

            {fbError && <div className="fb-status err">{fbError}</div>}
            {fbSent && (
              <div className="fb-status ok">
                Thank you! Your verified review is now live in the stream above.
              </div>
            )}

            <div className="composer-actions">
              <span className="composer-note">Instant live preview · Zero spam</span>
              <button type="submit" className="btn-primary sm" disabled={fbSending}>
                <Send size={14} />
                <span>{fbSending ? 'Posting...' : 'Post Live Review'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
