import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');
const ownPhoto = /^\/photos\/([\w-]+)$/;
const maxBytes = 1_000_000;

/** The id of a photo on our API, or null when it is on another site, as older recipe photos are. */
export function photoId(url: string): string | null {
  return ownPhoto.exec(url)?.[1] ?? null;
}

/** Where everyone can load a photo from. */
export function publicPhotoUrl(url: string): string {
  return photoId(url) ? `${baseUrl}${url}` : url;
}

/** The device cannot open the file as a picture. */
export class UnreadablePhotoError extends Error {}

/** Photos that members upload. They are made small on the device first, which also drops details such as the location. */
@Injectable({ providedIn: 'root' })
export class PhotosService {
  private readonly httpClient = inject(HttpClient);

  /** Loads a photo that not everyone may see. */
  load(id: string): Observable<Blob> {
    return this.httpClient.get(`${baseUrl}/me/photos/${id}`, { responseType: 'blob' });
  }

  async upload(file: File): Promise<string> {
    const photo = await this.shrink(file);
    return (await firstValueFrom(this.httpClient.post<{ id: string }>(`${baseUrl}/me/photos`, photo))).id;
  }

  async setCupPhoto(cupId: string, file: File): Promise<string> {
    const photo = await this.shrink(file);
    return (await firstValueFrom(this.httpClient.put<{ id: string }>(`${baseUrl}/me/cups/${cupId}/photo`, photo))).id;
  }

  async removeCupPhoto(cupId: string): Promise<void> {
    await firstValueFrom(this.httpClient.delete<void>(`${baseUrl}/me/cups/${cupId}/photo`));
  }

  async shrink(file: File): Promise<Blob> {
    let picture: ImageBitmap;
    try {
      picture = await createImageBitmap(file);
    } catch {
      throw new UnreadablePhotoError();
    }

    const scale = Math.min(1, 1080 / picture.width, 1920 / picture.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      throw new UnreadablePhotoError();
    }

    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();

    // Safari cannot write WebP and answers with another type.
    for (const [type, quality] of [['image/webp', 0.8], ['image/jpeg', 0.8], ['image/jpeg', 0.5]] as const) {
      const photo = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      if (photo?.type === type && photo.size <= maxBytes) {
        return photo;
      }
    }

    throw new UnreadablePhotoError();
  }
}
