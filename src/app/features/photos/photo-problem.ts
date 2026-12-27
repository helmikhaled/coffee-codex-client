import { HttpErrorResponse } from '@angular/common/http';
import { UnreadablePhotoError } from './photos.service';

export type PhotoProblem = 'unreadable' | 'limit' | 'failed';

/** Which message to show when a photo was not saved. */
export function photoProblem(error: unknown): PhotoProblem {
  if (error instanceof UnreadablePhotoError) {
    return 'unreadable';
  }

  const status = error instanceof HttpErrorResponse ? error.status : 0;
  return status === 429 ? 'limit' : 'failed';
}
