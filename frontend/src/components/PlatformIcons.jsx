import React from 'react';

export function BrandLogo({ size = 38, className = '' }) {
  return (
    <img
      src="/assets/logo-3d.png"
      alt="Samiul Downloader 3D Logo"
      width={size}
      height={size}
      className={`brand-logo-3d ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.27),
        display: 'block',
        objectFit: 'cover',
      }}
      draggable="false"
    />
  );
}

export function FacebookIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.8 21v-8.1h2.7l.4-3.1h-3.1V7.8c0-.9.26-1.52 1.56-1.52H17V3.5c-.29-.04-1.3-.12-2.46-.12-2.44 0-4.1 1.49-4.1 4.22v2.2H7.7v3.1h2.74V21h3.36Z" />
    </svg>
  );
}

/**
 * Pure brand vector mark rendered inside our 3D Gel Frosted-Glass tiles.
 */
export function PlatformGlyph({ id, size = 28 }) {
  switch (id) {
    case 'youtube':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M21.8 8.001a2.75 2.75 0 0 0-1.94-1.948C18.15 5.6 12 5.6 12 5.6s-6.15 0-7.86.453A2.75 2.75 0 0 0 2.2 8.001C1.75 9.72 1.75 12 1.75 12s0 2.28.45 3.999a2.75 2.75 0 0 0 1.94 1.948C5.85 18.4 12 18.4 12 18.4s6.15 0 7.86-.453a2.75 2.75 0 0 0 1.94-1.948c.45-1.719.45-3.999.45-3.999s0-2.28-.45-3.999ZM10 14.8V9.2l5.2 2.8-5.2 2.8Z"
          />
        </svg>
      );
    case 'facebook':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M13.8 21v-8.1h2.7l.4-3.1h-3.1V7.8c0-.9.26-1.52 1.56-1.52H17V3.5c-.29-.04-1.3-.12-2.46-.12-2.44 0-4.1 1.49-4.1 4.22v2.2H7.7v3.1h2.74V21h3.36Z"
          />
        </svg>
      );
    case 'tiktok':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#25F4EE"
            transform="translate(-0.75,-0.55)"
            d="M16.6 5.8A4.4 4.4 0 0 1 15.5 3h-2.9v11.6a2.3 2.3 0 1 1-1.6-2.2V9.4a5.3 5.3 0 1 0 4.5 5.2V8.8a7.2 7.2 0 0 0 4.2 1.3V7.2a4.3 4.3 0 0 1-3.1-1.4Z"
          />
          <path
            fill="#FE2C55"
            transform="translate(0.75,0.55)"
            d="M16.6 5.8A4.4 4.4 0 0 1 15.5 3h-2.9v11.6a2.3 2.3 0 1 1-1.6-2.2V9.4a5.3 5.3 0 1 0 4.5 5.2V8.8a7.2 7.2 0 0 0 4.2 1.3V7.2a4.3 4.3 0 0 1-3.1-1.4Z"
          />
          <path
            fill="#FFFFFF"
            d="M16.6 5.8A4.4 4.4 0 0 1 15.5 3h-2.9v11.6a2.3 2.3 0 1 1-1.6-2.2V9.4a5.3 5.3 0 1 0 4.5 5.2V8.8a7.2 7.2 0 0 0 4.2 1.3V7.2a4.3 4.3 0 0 1-3.1-1.4Z"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M12 3.8c2.7 0 3 0 4.1.06 1 .04 1.5.2 1.9.35.46.18.8.4 1.14.74.35.35.56.68.74 1.14.14.37.3.9.35 1.9.05 1.08.06 1.4.06 4.01s0 2.93-.06 4.01c-.04 1-.2 1.53-.35 1.9-.18.46-.4.8-.74 1.14a3.1 3.1 0 0 1-1.14.74c-.37.14-.9.3-1.9.35-1.08.05-1.4.06-4.1.06s-3 0-4.1-.06c-1-.04-1.53-.2-1.9-.35a3.1 3.1 0 0 1-1.14-.74 3.1 3.1 0 0 1-.74-1.14c-.14-.37-.3-.9-.35-1.9C3.8 14.93 3.8 14.6 3.8 12s0-2.93.06-4.01c.04-1 .2-1.53.35-1.9.18-.46.4-.8.74-1.14.35-.35.68-.56 1.14-.74.37-.14.9-.3 1.9-.35C9 3.8 9.3 3.8 12 3.8Zm0 3.7a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 7.4a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8Zm5.75-7.6a1.05 1.05 0 1 1-2.1 0 1.05 1.05 0 0 1 2.1 0Z"
          />
        </svg>
      );
    case 'pinterest':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M12.2 3C7.2 3 4.5 6.4 4.5 9.8c0 1.9.8 3.6 2.1 4.2.2.1.4 0 .4-.2l.3-1.2c0-.2 0-.3-.1-.5-.4-.5-.7-1.2-.7-2.1 0-2.7 2-5.1 5.3-5.1 2.9 0 4.5 1.8 4.5 4.2 0 3.1-1.4 5.7-3.4 5.7-1.1 0-2-.9-1.7-2.1.3-1.4.9-2.8.9-3.8 0-.9-.5-1.6-1.4-1.6-1.1 0-2 1.2-2 2.7 0 1 .3 1.7.3 1.7L7.6 17c-.4 1.6-.1 3.7 0 3.9 0 .1.2.1.2.1.1-.1 1.5-1.9 2-3.6l.8-3c.4.8 1.5 1.4 2.7 1.4 3.6 0 6-3.3 6-7.6C19.3 5.2 16.4 3 12.2 3Z"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M20.665 3.717 2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434Z"
          />
        </svg>
      );
    case 'x':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M17.5 4h2.9l-6.3 7.2L21.5 20h-5.8l-4.5-5.9L6 20H3.1l6.8-7.7L2.8 4h5.9l4.1 5.4L17.5 4Zm-1 14.3h1.6L7.9 5.6H6.2l10.3 12.7Z"
          />
        </svg>
      );
    case 'vimeo':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M21.2 7.6c-.1 2-1.5 4.7-4.2 8.2-2.8 3.6-5.2 5.4-7.1 5.4-1.2 0-2.2-1.1-3-3.3l-1.6-6C4.7 9.7 4 8.6 3.3 8.6c-.2 0-.8.4-1.7 1.1L.6 8.4c1.1-.9 2.1-1.9 3.2-2.8 1.4-1.2 2.5-1.9 3.2-2 1.7-.2 2.7 1 3.1 3.5.4 2.7.7 4.4.9 5 .5 2.3 1.1 3.4 1.7 3.4.5 0 1.2-.8 2.1-2.3.9-1.5 1.4-2.6 1.5-3.4.1-1.3-.4-1.9-1.5-1.9-.5 0-1.1.1-1.7.4 1.1-3.6 3.2-5.4 6.4-5.3 2.3.1 3.4 1.6 3.2 4.6Z"
          />
        </svg>
      );
    case 'reddit':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M20.6 12.2a2 2 0 0 0-3.4-1.4 9.7 9.7 0 0 0-4.9-1.5l.9-4.1 2.9.6a1.4 1.4 0 1 0 .2-1l-3.4-.7a.5.5 0 0 0-.6.4l-1 4.8a9.8 9.8 0 0 0-4.9 1.5 2 2 0 1 0-2.2 3.2 3.8 3.8 0 0 0-.1.9c0 3.2 3.6 5.8 8 5.8s8-2.6 8-5.8a3.8 3.8 0 0 0-.1-.9 2 2 0 0 0 .6-1.8ZM8.9 14a1.3 1.3 0 1 1 2.6 0 1.3 1.3 0 0 1-2.6 0Zm6.9 3.2a4.8 4.8 0 0 1-3.8 1.2 4.8 4.8 0 0 1-3.8-1.2.4.4 0 0 1 .6-.6 4 4 0 0 0 3.2 1 4 4 0 0 0 3.2-1 .4.4 0 0 1 .6.6Zm-.7-1.9a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z"
          />
        </svg>
      );
    case 'soundcloud':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M11.6 8.3a.6.6 0 0 0-.6.6v7.5a.6.6 0 0 0 .6.6h7.2a3 3 0 0 0 .4-6 4.4 4.4 0 0 0-7.6-2.7ZM9.1 10.2a.6.6 0 0 0-.6.6v5.6a.6.6 0 0 0 1.2 0v-5.6a.6.6 0 0 0-.6-.6Zm-2.4 1.2a.6.6 0 0 0-.6.6v4.4a.6.6 0 1 0 1.2 0V12a.6.6 0 0 0-.6-.6Zm-2.4 1.4a.6.6 0 0 0-.6.6v3a.6.6 0 1 0 1.2 0v-3a.6.6 0 0 0-.6-.6Z"
          />
        </svg>
      );
    case 'twitch':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M4.5 3 3 6.8v12.6h4.2V22l2.7-2.6h3.4l5.7-5.6V3H4.5Zm12.7 9.9-2.8 2.8H10l-2.3 2.2v-2.2H5.2V4.8h12v8.1Zm-2.9-5.3h-1.8v4.6h1.8V7.6Zm-4.1 0H8.4v4.6h1.8V7.6Z"
          />
        </svg>
      );
    case 'dailymotion':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M14.2 3.4v6.2a4.6 4.6 0 0 0-3.2-1.2c-2.9 0-5.1 2.4-5.1 5.6 0 3.2 2.2 5.6 5.1 5.6 1.4 0 2.5-.5 3.3-1.4v1.1h3.5V3.4h-3.6Zm-2.4 13.1c-1.5 0-2.5-1.1-2.5-2.6 0-1.6 1-2.7 2.5-2.7s2.5 1.1 2.5 2.7c0 1.5-1 2.6-2.5 2.6Z"
          />
        </svg>
      );
    case 'bilibili':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fill="#FFFFFF"
            d="M8.4 4.2 10.6 6.4h2.8l2.2-2.2a.9.9 0 0 1 1.3 1.3l-1.1 1.1h2.4A2.8 2.8 0 0 1 21 9.4v7.8a2.8 2.8 0 0 1-2.8 2.8H5.8A2.8 2.8 0 0 1 3 17.2V9.4a2.8 2.8 0 0 1 2.8-2.8h2.4L7.1 5.5a.9.9 0 1 1 1.3-1.3ZM5.8 8.4a1 1 0 0 0-1 1v7.8a1 1 0 0 0 1 1h12.4a1 1 0 0 0 1-1V9.4a1 1 0 0 0-1-1H5.8Zm3.1 2.9a1.1 1.1 0 0 1 1.1 1.1v1.7a1.1 1.1 0 1 1-2.2 0v-1.7a1.1 1.1 0 0 1 1.1-1.1Zm6.2 0a1.1 1.1 0 0 1 1.1 1.1v1.7a1.1 1.1 0 1 1-2.2 0v-1.7a1.1 1.1 0 0 1 1.1-1.1Z"
          />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <polygon points="8,5 19,12 8,19" fill="#FFFFFF" />
        </svg>
      );
  }
}

/**
 * 3D Gel Frosted-Glass & Jelly Platform Tile — matches our Style 2 & Style 3 Retina mocks!
 */
export function GelPlatformTile({ id, size = 56, className = '' }) {
  const glyphSize = Math.round(size * 0.49);
  return (
    <span
      className={`gel-3d-tile gel-${id} ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.31),
      }}
      aria-hidden="true"
    >
      <span className="gel-3d-gloss" />
      <span className="gel-3d-gleam" />
      <span className="gel-3d-glyph">
        <PlatformGlyph id={id} size={glyphSize} />
      </span>
    </span>
  );
}

// Backwards-compatible alias
export function PlatformIcon({ id, size = 24 }) {
  return <PlatformGlyph id={id} size={size} />;
}
