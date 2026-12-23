import React from 'react';
import { ArrowUpRight, BadgeCheck, Lock, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { BRAND } from '../config';
import { BrandLogo, FacebookIcon } from './PlatformIcons';

const DOWNLOADER_LINKS = [
  { label: 'YouTube 4K & Shorts', pageKey: 'youtube', href: '/youtube-video-downloader/' },
  { label: 'Facebook Reels & HD', pageKey: 'facebook', href: '/facebook-video-downloader/' },
  { label: 'TikTok No Watermark', pageKey: 'tiktok', href: '/tiktok-video-downloader/' },
  { label: 'Instagram Reels HD', pageKey: 'instagram', href: '/instagram-video-downloader/' },
  { label: 'Pinterest Video & Pins', pageKey: 'pinterest', href: '/pinterest-video-downloader/' },
  { label: 'HD Thumbnail Grabber', pageKey: 'thumbnail', href: '/youtube-thumbnail-downloader/' },
];

export default function Footer({ onNavigatePage, onOpenModal }) {
  return (
    <footer className="site-footer">
      <div className="container">
        {/* Creator Spotlight Banner (ONLY Facebook!) */}
        <div className="creator-spotlight">
          <div className="creator-left">
            <div className="avatar-frame">
              <img
                src={BRAND.creator.avatar}
                alt={BRAND.creator.name}
                className="creator-avatar"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="creator-title-row">
                <h3>{BRAND.creator.name}</h3>
                <span className="creator-badge">
                  <BadgeCheck size={13} />
                  <span>CREATOR</span>
                </span>
              </div>
              <p className="creator-role">{BRAND.creator.role}</p>
              <div className="creator-meta">
                {BRAND.creator.organization} · {BRAND.creator.location}
              </div>
            </div>
          </div>

          <a
            href={BRAND.creator.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary sm"
          >
            <FacebookIcon size={15} />
            <span>Follow on Facebook</span>
            <ArrowUpRight size={14} />
          </a>
        </div>

        {/* Complete 4-Column Minimal Luxury Footer */}
        <div className="footer-grid">
          <div className="footer-brand-col">
            <a
              href="/"
              className="footer-brand-lockup"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePage?.('home');
              }}
            >
              <BrandLogo size={42} />
              <div>
                <div className="footer-brand-name">{BRAND.fullName}</div>
                <div className="footer-brand-tag">Minimal 4K Media Studio</div>
              </div>
            </a>
            <p className="footer-desc">
              Bangladesh&apos;s cleanest ad-free 4K video, audio &amp; HD thumbnail downloader.
              Built with zero-log privacy for creators, editors, and everyday users.
            </p>
            <a
              href={BRAND.creator.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-fb-pill"
            >
              <FacebookIcon size={14} />
              <span>facebook.com/m.samiulfahim31</span>
            </a>
          </div>

          <div className="footer-col">
            <h4>Downloaders</h4>
            <ul>
              {DOWNLOADER_LINKS.map((item) => (
                <li key={item.pageKey}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePage?.(item.pageKey);
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Explore</h4>
            <ul>
              <li>
                <a href="#platforms">Supported Platforms (12+)</a>
              </li>
              <li>
                <a href="#reviews">Live User Reviews</a>
              </li>
              <li>
                <a href="#security">Zero-Log Security</a>
              </li>
              <li>
                <a href="#faq">Quick FAQ</a>
              </li>
              <li>
                <a href="#coming-soon">Studio v2.0 Roadmap</a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Studio Standards</h4>
            <div className="footer-standards">
              <div className="standard-row">
                <Sparkles size={14} />
                <span>Up to 4K 60fps Ultra HD</span>
              </div>
              <div className="standard-row">
                <Zap size={14} />
                <span>Direct Instant Streaming</span>
              </div>
              <div className="standard-row">
                <ShieldCheck size={14} />
                <span>Zero Ads · No Watermarks</span>
              </div>
              <div className="standard-row">
                <Lock size={14} />
                <span>100% Zero-Log Private Transfer</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-legal-bar">
          <div>
            © 2026 <strong>{BRAND.fullName}</strong> · Crafted in Bangladesh by{' '}
            <strong>{BRAND.creator.name}</strong>
          </div>
          <div className="footer-legal-links">
            <button type="button" onClick={() => onOpenModal?.('privacy')}>
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenModal?.('terms')}>
              Terms of Use
            </button>
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">
              Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
