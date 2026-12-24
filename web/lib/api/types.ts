export type User = {
  id: string;
  verified: boolean;
  email?: string;
  email_confirmed_at?: string;
  app_metadata: Record<string, unknown> & {
    dine_account_status?: string;
    dine_subscription?: {
      expires_at?: string;
      scheduled_change?: { action?: string };
      polar_status?: string;
      polar_subscription_id?: string;
      polar_customer_id?: string;
      paddle_subscription_id?: string;
      next_billed_at?: string;
      pending_plan?: string;
      pending_plan_at?: string;
      plan?: string;
      status?: string;
    };
    onboarding_completed?: boolean;
  };
  user_metadata: Record<string, unknown>;
};
export type ApiError = { code: string; message: string; status: number };
export type ApiResult<T> = { data: T | null; error: ApiError | null };
