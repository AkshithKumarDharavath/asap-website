import assert from 'node:assert/strict';

// Read-only source inspection from the runner when the local preview cannot
// reach the original site. No authentication, form submission, or source write.
const pages = [
  'https://stemteachers.asu.edu/',
  'https://stemteachers.asu.edu/pd-partners',
  'https://stemteachers.asu.edu/our-fellows',
  'https://stemteachers.asu.edu/about-asap',
  'https://docs.google.com/forms/d/1_YOxuj5TSRA9Akro1NvTGV29OVTXujZ_qRctMJJq40Q/viewform',
];
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#039;', "'");
for (const requested of pages) {
  try {
    const response = await fetch(requested, { signal: AbortSignal.timeout(30000) });
    const final = new URL(response.url);
    assert(['stemteachers.asu.edu', 'docs.google.com', 'accounts.google.com'].includes(final.hostname));
    const html = await response.text();
    const attrs = [...html.matchAll(/\b(href|src|data-src|poster)\s*=\s*["']([^"']+)["']/giu)].map(([,kind,value]) => ({kind,value:decode(value)}));
    const imageStyles = [...html.matchAll(/url\(["']?([^)'"\s]+)["']?\)/giu)].map(([,value])=>decode(value));
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/iu)?.[1] ?? '';
    const text = main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/giu, '').replace(/<[^>]*>/gu, ' ').replace(/\s+/gu,' ').trim();
    const formUrls = [...new Set([...html.matchAll(/https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/(?:viewform|formResponse)[^"'<>\s]*/gu)].map(m=>decode(m[0])))];
    const formTitle = html.match(/<title>([\s\S]*?)<\/title>/iu)?.[1]?.replace(/<[^>]*>/gu,'').slice(0,240);
    console.log('PUBLIC_SOURCE_RESULT ' + JSON.stringify({requested,status:response.status,url:response.url,title:formTitle,bytes:html.length,attributes:attrs.slice(0,500),imageStyles:imageStyles.slice(0,100),mainText:text.slice(0,24000),formUrls}));
  } catch (error) {
    console.log('PUBLIC_SOURCE_RESULT ' + JSON.stringify({requested,error:String(error.message)}));
  }
}
