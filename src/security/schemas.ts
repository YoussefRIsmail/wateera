/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { z } from 'zod';
import { isSafeReleaseUrl } from './sanitize';

const isoDateSchema = z.string().min(10).max(40);
const syncMetaShape = {
  updatedAt: isoDateSchema,
  deletedAt: isoDateSchema.optional(),
  deviceId: z.string().min(1).max(128),
};

const dayOfWeekSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
const windowSchema = z.enum(['morning', 'midday', 'evening']);
const statusSchema = z.enum(['pending', 'done', 'skipped', 'deferred']);
const themeSchema = z.enum(['stone', 'obsidian', 'sand', 'sage', 'sapphire', 'espresso']);

export const backupPayloadSchema = z.object({
  app: z.literal('wateera'),
  schemaVersion: z.number().int().min(1).max(4),
  exportedAt: isoDateSchema,
  data: z.object({
    blueprints: z.array(
      z.object({
        id: z.string().min(1).max(128),
        name: z.string().min(1).max(120),
        isActive: z.boolean(),
        createdAt: isoDateSchema,
        ...syncMetaShape,
      })
    ),
    blueprintTasks: z.array(
      z.object({
        id: z.string().min(1).max(128),
        blueprintId: z.string().min(1).max(128),
        title: z.string().min(1).max(200),
        daysOfWeek: z.array(dayOfWeekSchema).min(1).max(7),
        window: windowSchema,
        startTime: z.string().max(10).optional(),
        durationMinutes: z.number().int().min(1).max(480).optional(),
        reminderOffsetMinutes: z.number().int().nullable().optional(),
        priority: z.enum(['core', 'flexible']),
        linkedTrackId: z.string().max(128).optional(),
        orderIndex: z.number().int().min(0),
        isArchived: z.boolean(),
        ...syncMetaShape,
      })
    ),
    adHocTasks: z.array(
      z.object({
        id: z.string().min(1).max(128),
        dateKey: z.string().min(10).max(10),
        title: z.string().min(1).max(200),
        window: windowSchema,
        startTime: z.string().max(10).optional(),
        durationMinutes: z.number().int().min(1).max(480).optional(),
        priority: z.enum(['core', 'flexible']),
        status: statusSchema,
        completedAt: isoDateSchema.optional(),
        deferredFromDate: z.string().max(10).optional(),
        ...syncMetaShape,
      })
    ),
    dailyTaskLogs: z.array(
      z.object({
        id: z.string().min(1).max(200),
        dateKey: z.string().min(10).max(10),
        blueprintTaskId: z.string().min(1).max(128),
        status: statusSchema,
        completedAt: isoDateSchema.optional(),
        ...syncMetaShape,
      })
    ),
    dailyNotes: z.array(
      z.object({
        dateKey: z.string().min(10).max(10),
        reflection: z.string().max(1000),
        isGraceDay: z.boolean(),
        ...syncMetaShape,
      })
    ),
    roadmapTracks: z.array(
      z.object({
        id: z.string().min(1).max(128),
        title: z.string().min(1).max(200),
        outcome: z.string().max(1000),
        stage: z.enum(['active', 'next', 'deferred', 'completed']),
        targetDate: z.string().max(20).optional(),
        createdAt: isoDateSchema,
        ...syncMetaShape,
      })
    ),
    milestones: z.array(
      z.object({
        id: z.string().min(1).max(128),
        trackId: z.string().min(1).max(128),
        title: z.string().min(1).max(200),
        isDone: z.boolean(),
        orderIndex: z.number().int().min(0),
        ...syncMetaShape,
      })
    ),
    focusSessions: z
      .array(
        z.object({
          id: z.string().min(1).max(128),
          dateKey: z.string().min(10).max(10),
          taskId: z.string().max(128).optional(),
          taskTitle: z.string().max(200),
          window: windowSchema,
          startedAt: isoDateSchema,
          plannedSeconds: z.number().int().min(1).max(86400),
          actualSeconds: z.number().int().min(0).max(86400),
          completed: z.boolean(),
          ...syncMetaShape,
        })
      )
      .default([]),
    settings: z
      .array(
        z.object({
          id: z.literal('singleton'),
          language: z.enum(['ar', 'en']),
          themeMode: z.enum(['manual', 'system']).optional(),
          themeId: themeSchema.optional(),
          weekStart: dayOfWeekSchema,
          showHijriDate: z.boolean(),
          hijriOffsetDays: z.number().int().min(-2).max(2).optional(),
          graceDaysPerWeek: z.number().int().min(0).max(3),
        }).passthrough()
      )
      .default([]),
  }),
});

export type ValidatedBackupPayload = z.infer<typeof backupPayloadSchema>;

export const versionManifestSchema = z.object({
  latestVersion: z.string().regex(/^\d+\.\d+\.\d+/),
  minSupportedVersion: z.string().regex(/^\d+\.\d+\.\d+/).optional(),
  apkUrl: z.string().url().refine(isSafeReleaseUrl, 'Untrusted APK URL'),
  sha256: z.string().regex(/^[a-fA-F0-9]{64}$/),
  sizeBytes: z.number().int().nonnegative().optional(),
  publishedAt: z.string().optional(),
  notesAr: z.array(z.string()).default([]),
  notesEn: z.array(z.string()).default([]),
});

export type VersionManifest = z.infer<typeof versionManifestSchema>;
