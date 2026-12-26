/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React from 'react';
import { createBackupPayload } from '@/sync/localBackup';
import { exportFile } from '@/platform/backup';
import { db } from '@/db';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  private handleExport = async () => {
    try {
      const p = await createBackupPayload();
      await exportFile('wateera-recovery.json', JSON.stringify(p, null, 2));
    } catch { /* ignore */ }
  };

  private handleReset = async () => {
    try {
      await db.delete();
    } catch { /* ignore */ }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[var(--canvas)] p-6 text-center">
          <div className="w-card max-w-md space-y-4 p-6">
            <h1 className="text-lg font-bold text-[var(--text)]">حدث خطأ غير متوقّع / Recovery Mode</h1>
            <p className="text-xs text-[var(--secondary)]">{this.state.message}</p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void this.handleExport()}
                className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-4 text-sm font-medium text-[var(--text)]"
              >
                تصدير نسخة إنقاذ JSON / Export Backup
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] w-full rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--on-primary)]"
              >
                إعادة التحميل / Reload
              </button>
              <button
                type="button"
                onClick={() => void this.handleReset()}
                className="min-h-[40px] w-full rounded-[var(--radius-md)] text-xs text-[var(--danger)]"
              >
                إعادة تهيئة قاعدة البيانات / Reset Database
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
