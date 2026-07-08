export type CreativeType = 'IMAGE' | 'VIDEO' | 'HTML5' | 'BANNER';
export type CreativeStatus = 'READY' | 'PENDING' | 'PROCESSING' | 'FAILED' | 'DELETED';
export type UploadType = 'GUMLET_CLOUDINARY' | 'INTERNAL';
export type CreativeTag = 'DISPLAY' | 'MARKETING' | 'SOCIAL' | 'EMAIL' | 'RETARGETING' | 'PROMOTIONAL';

export interface CreativeUploadPayload {
  clientId: number;
  name: string;
  type: CreativeType;
  width?: number;
  height?: number;
  fileMimeType: string;
  uploadType: UploadType;
  tags?: string[];
  userTags?: string[];
  metadata?: Record<string, unknown>;
}

export interface CreativeSearchPayload {
  clientId?: number;
  type?: CreativeType;
  status?: CreativeStatus;
  limit?: number;
  offset?: number;
  tags?: string | string[];
  search?: string;
  width?: number;
  height?: number;
  sizeInBytes?: number;
}
