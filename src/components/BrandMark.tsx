/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 28, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect width="64" height="64" rx="14" fill="var(--primary)" />
    <rect x="14" y="16" width="36" height="6" rx="3" fill="var(--on-primary)" fillOpacity="0.95" />
    <rect x="14" y="29" width="23" height="6" rx="3" fill="var(--accent)" />
    <rect x="41" y="29" width="9" height="6" rx="3" fill="var(--on-primary)" fillOpacity="0.45" />
    <rect x="14" y="42" width="30" height="6" rx="3" fill="var(--done)" />
  </svg>
);
