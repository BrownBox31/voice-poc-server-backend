// Shared across producer + processor — single source of truth for queue name
export const INSPECTION_AUDIO_QUEUE = 'inspection-audio';

export const INSPECTION_AUDIO_JOB = {
  PROCESS: 'process-audio',
} as const;