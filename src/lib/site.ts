import site from '../data/site.json';

export { site };

/** WhatsApp click-to-chat link with a pre-filled message (SRS FR-31, FR-32). */
export function whatsappLink(message: string): string {
  const number = site.whatsappNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function greeting(): string {
  return `Hello ${site.businessName},`;
}

/** mailto link with a subject (SRS FR-42). */
export function mailtoLink(subject = `Enquiry – ${site.businessName}`, body = ''): string {
  const params = new URLSearchParams({ subject });
  if (body) params.set('body', body);
  return `mailto:${site.email}?${params.toString().replace(/\+/g, '%20')}`;
}

export function telLink(): string {
  return `tel:${site.phone.replace(/[^\d+]/g, '')}`;
}

/** "From USD 450" or "Price on request" when no price is set yet. */
export function formatPrice(value?: number, prefix = 'From'): string {
  if (typeof value !== 'number' || Number.isNaN(value) || value <= 0) return 'Price on request';
  const amount = `USD ${value.toLocaleString('en-US')}`;
  return prefix ? `${prefix} ${amount}` : amount;
}

export function days(n: number): string {
  return n === 1 ? '1 day' : `${n} days`;
}

export const destinationNames: Record<string, string> = {
  udawalawe: 'Udawalawe',
  ella: 'Ella',
  'down-south': 'Down South',
};
