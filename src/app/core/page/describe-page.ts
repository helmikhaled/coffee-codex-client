import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';

const site = 'https://www.coffeecodex.my';
const name = 'Coffee Codex';

/** What search engines, AI tools and chat apps are told about a page. */
export interface PageDescription {
  /** The address in English, such as "/recipes". */
  path: string;
  title: string;
  description: string;
  image?: { url: string; width?: number; height?: number } | null;
  /** The page as schema.org data. */
  data?: (address: string) => object;
}

export const pageTitle = (title: string) => (title.includes(name) ? title : `${title} | ${name}`);

/**
 * Describes a page that is for everyone, until it closes. Pages without a description stay out of search engines.
 * Undefined while the page loads, which leaves everything as it is, and null for a page that does not exist.
 */
export function describePage(describe: () => PageDescription | null | undefined): void {
  const document = inject(DOCUMENT);
  const { head } = document;
  const i18n = inject(I18nService);

  const clear = () => head.querySelectorAll('[data-page]').forEach((element) => element.remove());
  const hide = () => {
    clear();
    document.title = name;
    add('meta', { name: 'robots', content: 'noindex' });
  };
  const add = (tag: 'meta' | 'link' | 'script', attributes: Record<string, string>, text = '') => {
    const element = document.createElement(tag);
    element.setAttribute('data-page', '');
    for (const [key, value] of Object.entries(attributes)) {
      element.setAttribute(key, value);
    }
    element.textContent = text;
    head.appendChild(element);
  };

  effect(() => {
    const page = describe();
    if (page === undefined) {
      return;
    }

    if (!page) {
      hide();
      return;
    }

    const { path, title, description, image, data } = page;
    const [english, malay] = [path, path === '/' ? '/ms' : `/ms${path}`].map((at) => site + at);
    const address = i18n.locale() === 'ms' ? malay : english;
    clear();
    document.title = pageTitle(title);
    add('meta', { name: 'description', content: description });
    add('link', { rel: 'canonical', href: address });
    add('link', { rel: 'alternate', hreflang: 'en', href: english });
    add('link', { rel: 'alternate', hreflang: 'ms', href: malay });
    add('link', { rel: 'alternate', hreflang: 'x-default', href: english });
    const shared = {
      'og:site_name': name,
      'og:type': 'website',
      'og:title': title,
      'og:description': description,
      'og:url': address,
      ...(image && { 'og:image': image.url }),
      ...(image?.width && { 'og:image:width': String(image.width) }),
      ...(image?.height && { 'og:image:height': String(image.height) }),
    };
    for (const [property, content] of Object.entries(shared)) {
      add('meta', { property, content });
    }
    if (image) {
      add('meta', { name: 'twitter:card', content: 'summary_large_image' });
    }
    if (data) {
      // People write recipes, so nothing in them may close the script in the finished page.
      const json = JSON.stringify(data(address)).replace(/</g, '\\u003c');
      add('script', { type: 'application/ld+json' }, json);
    }
  });
  inject(DestroyRef).onDestroy(hide);
}

/** The start of a text, for places that show about two lines. */
export function shorten(text: string, length = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= length
    ? clean
    : `${clean.slice(0, length - 1).replace(/[\s,.;:]+\S*$/, '')}…`;
}
