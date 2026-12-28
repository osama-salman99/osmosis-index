// The scripts written in a page, and the name the browser knows each by (the page's Content-Security-Policy).
import { createHash } from 'node:crypto';

// A comment (which may speak of scripts), or a script with what stands in it.
const SCRIPT = /<!--[\s\S]*?-->|<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;

export const inlineScripts = page => [...page.replace(/\r\n?/g, '\n').matchAll(SCRIPT)]
  .filter(m => m[2] && !/(^|\s)src\s*=/i.test(m[1])).map(m => m[2]);

export const fingerprint = script => `'sha256-${createHash('sha256').update(script).digest('base64')}'`;
