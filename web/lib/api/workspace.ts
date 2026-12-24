import 'server-only';
import { cache } from 'react';
import { randomUUID } from 'node:crypto';
import { request, workspaceRequest, json } from './http';
import { dineSession } from '@/lib/auth/cookies';
import type { User } from './types';
export type Workspace = Record<string, unknown> & {
  restaurant: { id: string; organization_id: string; qr_id: string };
  business_revision: string;
  business_information?: unknown;
  domains?: Record<string, unknown> | null;
};
export const readWorkspace = cache(async () => workspaceRequest<Workspace>('/workspace'));
export const sessionSnapshot = cache(async () =>
  request<{
    user: User;
    organizations: { id: string; name: string; role: string }[];
    selected_organization_id?: string;
  }>('/dine/v1/session'),
);
export async function saveWorkspace(values: Record<string, unknown>) {
  const session = await dineSession();
  if (!session.organizationId) {
    const business = values.business_information as { company_name?: string } | undefined;
    if (!business?.company_name) throw new Error('Business name is required before initialization');
    if (
      session.pendingOrganizationName &&
      session.pendingOrganizationName !== business.company_name
    )
      throw new Error('Retry the pending organization request before changing its name');
    session.pendingOrganizationRequestId ??= randomUUID();
    session.pendingOrganizationName = business.company_name;
    await session.save();
    const organization = await request<{ id?: string; organization_id?: string }>(
      '/dine/v1/organizations',
      {
        method: 'POST',
        ...json({ name: business.company_name, request_id: session.pendingOrganizationRequestId }),
      },
    );
    session.organizationId = organization.id ?? organization.organization_id;
    if (!session.organizationId) throw new Error('Invalid organization response');
    delete session.pendingOrganizationRequestId;
    delete session.pendingOrganizationName;
    await session.save();
  }
  let current: Workspace;
  try {
    current = await workspaceRequest<Workspace>('/workspace');
  } catch (error) {
    if ((error as { status?: number }).status !== 404) throw error;
    current = await workspaceRequest<Workspace>('/workspace', { method: 'POST', ...json({}) });
  }
  return workspaceRequest<Workspace>('/workspace', {
    method: 'PUT',
    ...json({
      ...values,
      expected_revision: values.expected_revision ?? current.business_revision,
    }),
  });
}
