/**
 * Publicador para Facebook Page via Meta Graph API v21.
 * Soporta: foto, video, link.
 */
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import FormData from 'form-data';
import { createLogger } from '../utils/logger';
import { retry } from '../utils/retry';
import type { ScheduledPost } from '../calendar/index';

const log = createLogger('facebook');
const BASE = 'https://graph.facebook.com/v21.0';

export interface FBCredentials {
  accessToken: string;
  pageId:      string;
}

export async function publishToFacebook(
  post:  ScheduledPost,
  creds: FBCredentials
): Promise<string> {
  return retry(async () => {
    log.info(`Publishing to Facebook [${post.type}]: ${path.basename(post.media_path)}`);

    const fullCaption = post.hashtags.length
      ? `${post.caption}\n\n${post.hashtags.join(' ')}`
      : post.caption;

    const isVideo = post.media_path.endsWith('.mp4');
    let postId: string;

    if (isVideo) {
      postId = await publishVideo(creds, post.media_path, fullCaption);
    } else {
      postId = await publishPhoto(creds, post.media_path, fullCaption);
    }

    log.success(`  Published → post ID: ${postId}`);
    return postId;
  }, { maxAttempts: 3, baseDelayMs: 5000 });
}

async function publishPhoto(
  creds:     FBCredentials,
  imagePath: string,
  message:   string
): Promise<string> {
  const form = new FormData();
  form.append('source', fs.createReadStream(imagePath), {
    contentType: 'image/png',
    filename:    path.basename(imagePath),
  });
  form.append('message',      message);
  form.append('access_token', creds.accessToken);

  const res = await axios.post(
    `${BASE}/${creds.pageId}/photos`,
    form,
    { headers: form.getHeaders() }
  );
  return res.data.post_id ?? res.data.id as string;
}

async function publishVideo(
  creds:     FBCredentials,
  videoPath: string,
  message:   string
): Promise<string> {
  const fileSize = fs.statSync(videoPath).size;

  // Step 1: Initialize resumable upload
  const startRes = await axios.post(`${BASE}/${creds.pageId}/videos`, null, {
    params: {
      upload_phase:       'start',
      file_size:          fileSize,
      access_token:       creds.accessToken,
    },
  });
  const { upload_session_id, video_id, start_offset, end_offset } = startRes.data as {
    upload_session_id: string;
    video_id:          string;
    start_offset:      number;
    end_offset:        number;
  };

  // Step 2: Transfer file chunk
  const form = new FormData();
  form.append('upload_phase',     'transfer');
  form.append('upload_session_id', upload_session_id);
  form.append('start_offset',     String(start_offset));
  form.append('video_file_chunk', fs.createReadStream(videoPath, { start: start_offset, end: end_offset }), {
    contentType: 'video/mp4',
    filename:    path.basename(videoPath),
  });
  form.append('access_token', creds.accessToken);

  await axios.post(`${BASE}/${creds.pageId}/videos`, form, {
    headers: form.getHeaders(),
  });

  // Step 3: Finish upload and set description
  await axios.post(`${BASE}/${creds.pageId}/videos`, null, {
    params: {
      upload_phase:       'finish',
      upload_session_id,
      description:        message,
      access_token:       creds.accessToken,
    },
  });

  return video_id;
}
