'use server';
import { request, json } from '@/lib/api/http';
import { contactSchema } from '@/lib/site/contact';
export async function submitContact(
  form: FormData,
): Promise<{ success: boolean; message: string }> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      success: false,
      message: 'Lütfen formdaki alanları ve güvenlik doğrulamasını kontrol edin.',
    };
  try {
    const outgoing = json(parsed.data);
    const headers = new Headers(outgoing.headers);
    headers.set('X-Turnstile-Token', parsed.data.captchaToken);
    await request('/dine/v1/public/contact', { ...outgoing, method: 'POST', headers }, '');
    return {
      success: true,
      message: 'Mesajınız alındı. En kısa sürede sizinle iletişime geçeceğiz.',
    };
  } catch {
    return { success: false, message: 'Mesajınız kaydedilemedi. Lütfen tekrar deneyin.' };
  }
}
