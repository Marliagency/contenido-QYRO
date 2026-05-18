/**
 * Publicador para Instagram Business via Meta Graph API v21.
 * Soporta: Feed (imagen/video), Reels, Stories.
 */
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import FormData from 'form-data';
import { createLogger } from '../utils/logger';
import { retry } from '../utils/retry';
import type { ScheduledPost } from '../calendar/index';

const log = createLogger('instagram');
const BASE = 'https://graph.facebook.com/v21.0';

export interface IGCredentials {
  accessToken:     string;
  igBusinessId:    string;
}

async function uploadMedia(
  creds:     IGCredentials,
  mediaPath: string,
  caption:   string,
  mediaType: 'IMAGE' | 'VIDEO' | 'REELS',
  isStory:   boolean
): Promise<string> {
  const isVideo = mediaType === 'VIDEO' || mediaType === 'REELS';

  // Step 1: create media container
  const params: Record<string, string | boolean> = {
    access_token: creds.accessToken,
    caption,
  };

  if (isStory) {
    params['media_type'] = 'STORIES';
    if (isVideo) params['video_url'] = await uploadToFbServer(creds, mediaPath, 'video');
    else         params['image_url']  = await uploadToFbServer(creds, mediaPath, 'image');
  } else if (mediaType === 'REELS') {
    params['media_type']  = 'REELS';
    params['video_url']   = await uploadToFbServer(creds, mediaPath, 'video');
    params['share_to_feed'] = true;
  } else if (isVideo) {
    params['media_type'] = 'VIDEO';
    params['video_url']  = await uploadToFbServer(creds, mediaPath, 'video');
  } else {
    params['image_url'] = await uploadToFbServer(creds, mediaPath, 'image');
  }

  const containerRes = await axios.post(
    `${BASE}/${creds.igBusinessId}/media`,
    null,
    { params }
  );
  const containerId = containerRes.data.id as string;
  log.info(`  Container created: ${containerId}`);

  // Step 2: wait for video processing (if needed)
  if (isVideo || mediaType === ('REELS' as string)) {
    await pollVideoStatus(creds, containerId);
  }

  return containerId;
}

async function uploadToFbServer(
  creds:     IGCredentials,
  filePath:  string,
  mediaType: 'image' | 'video'
): Promise<string> {
  // For the Graph API we need a publicly accessible URL.
  // Use the resumable upload endpoint to host the file on Meta's servers.
  const fileSize = fs.statSync(filePath).size;
  const mimeType = mediaType === 'video' ? 'video/mp4' : 'image/png';

  // Initialize upload session
  const initRes = await axios.post(`${BASE}/${creds.igBusinessId}/uploads`, null, {
    params: {
      upload_phase:  'start',
      file_type:     mimeType,
      file_size:     fileSize,
      access_token:  creds.accessToken,
    },
  });
  const uploadId = initRes.data.id as string;

  // Transfer file
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath), {
    contentType: mimeType,
    filename:    path.basename(filePath),
  });

  await axios.post(`${BASE}/${uploadId}`, form, {
    headers: {
      ...form.getHeaders(),
      'Authorization':    `OAuth ${creds.accessToken}`,
      'file_offset':      '0',
    },
  });

  // Finish and get handle
  const finishRes = await axios.post(`${BASE}/${creds.igBusinessId}/uploads`, null, {
    params: {
      upload_phase: 'finish',
      upload_id:    uploadId,
      access_token: creds.accessToken,
    },
  });

  return finishRes.data.h as string; // fbupload:// handle
}

async function pollVideoStatus(
  creds:       IGCredentials,
  containerId: string,
  maxWaitSec:  number = 300
): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < maxWaitSec * 1000) {
    const res = await axios.get(`${BASE}/${containerId}`, {
      params: {
        fields:       'status_code,status',
        access_token: creds.accessToken,
      },
    });
    const status = res.data.status_code as string;
    if (status === 'FINISHED') return;
    if (status === 'ERROR') throw new Error(`Video processing failed: ${JSON.stringify(res.data)}`);
    log.info(`  Video processing: ${status} — waiting 5s...`);
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error('Video processing timeout (5 min)');
}

async function publishContainer(
  creds:       IGCredentials,
  containerId: string
): Promise<string> {
  const res = await axios.post(
    `${BASE}/${creds.igBusinessId}/media_publish`,
    null,
    { params: { creation_id: containerId, access_token: creds.accessToken } }
  );
  return res.data.id as string;
}

export async function publishToInstagram(
  post:  ScheduledPost,
  creds: IGCredentials
): Promise<string> {
  return retry(async () => {
    log.info(`Publishing to Instagram [${post.type}]: ${path.basename(post.media_path)}`);

    const fullCaption = post.hashtags.length
      ? `${post.caption}\n\n${post.hashtags.join(' ')}`
      : post.caption;

    const isStory   = post.type === 'story';
    const isReel    = post.type === 'reel';
    const isVideo   = post.media_path.endsWith('.mp4');
    const mediaType = isReel ? 'REELS' : isVideo ? 'VIDEO' : 'IMAGE';

    const containerId = await uploadMedia(creds, post.media_path, fullCaption, mediaType, isStory);
    const postId      = await publishContainer(creds, containerId);

    log.success(`  Published → post ID: ${postId}`);
    return postId;
  }, { maxAttempts: 3, baseDelayMs: 5000 });
}
