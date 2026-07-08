export const VALID_ASSET_TYPES: string[] = ['IMAGE', 'VIDEO', 'HTML5', 'BANNER'];

export const INVALID_ASSET_TYPES: { type: string; reason: string }[] = [
  { type: 'PDF',        reason: 'unsupported document format' },
  { type: 'AUDIO',      reason: 'audio files not supported' },
  { type: 'UNKNOWN',    reason: 'unrecognized asset type' },
  { type: '',           reason: 'empty type not allowed' },
  { type: 'EXECUTABLE', reason: 'executable files not allowed' },
];

export const SUPPORTED_MIME_TYPES: string[] = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'text/html',
  'application/zip',
];

export const MAX_FILE_SIZE_MB: number = 10;

export const CREATIVE_DIMENSIONS: { width: number; height: number }[] = [
  { width: 300,  height: 250  },
  { width: 728,  height: 90   },
  { width: 320,  height: 50   },
  { width: 160,  height: 600  },
  { width: 568,  height: 522  },
  { width: 1200, height: 628  },
  { width: 1080, height: 1080 },
];
