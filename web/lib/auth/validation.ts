import { z } from 'zod';

export const emailSchema = z
  .email('Geçerli bir e-posta adresi girin.')
  .max(254)
  .transform((value) => value.trim().toLowerCase());
export const passwordSchema = z
  .string()
  .min(8, 'Şifreniz en az 8 karakter olmalı.')
  .max(128, 'Şifre en fazla 128 karakter olabilir.');
const name = z.string().trim().min(1, 'Bu alan zorunlu.').max(80, 'En fazla 80 karakter girin.');
export const signupSchema = z.object({
  first_name: name,
  last_name: name,
  email: emailSchema,
  password: passwordSchema,
  business_name: z.string().trim().min(2, 'İşyeri adı en az 2 karakter olmalı.').max(160),
  captchaToken: z.string().min(1, 'Turnstile doğrulamasını tamamlayın.').max(2048),
});
export const socialSignupSchema = signupSchema.pick({
  first_name: true,
  last_name: true,
  business_name: true,
});
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  captchaToken: z.string().min(1).max(2048),
});
export const emailRequestSchema = loginSchema.pick({ email: true, captchaToken: true });
export const resetSchema = z
  .object({ password: passwordSchema, confirm_password: z.string() })
  .refine((value) => value.password === value.confirm_password, {
    path: ['confirm_password'],
    message: 'Şifreler eşleşmiyor.',
  });
export type AuthState = {
  confirmationEmail?: string;
  confirmationSent?: boolean;
  confirmationRevision?: number;
  error?: string;
  message?: string;
  fields?: Record<string, string[]>;
  revision?: number;
};
