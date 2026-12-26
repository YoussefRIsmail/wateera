/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React from 'react';

interface BdiMonoProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Strict BiDi numeric/time/email wrapper.
 * Never apply JetBrains Mono directly to Arabic strings.
 */
export const BdiMono: React.FC<BdiMonoProps> = ({ children, className = '' }) => (
  <bdi dir="ltr" className={`font-mono tabular-nums tracking-normal inline-block ${className}`}>
    {children}
  </bdi>
);
