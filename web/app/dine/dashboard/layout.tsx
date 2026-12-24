import { membership } from '@/lib/billing/plans';
import type { ReactNode } from 'react';
import { Footer } from '@/components/dashboard/footer';
import { ModeStrip } from '@/components/dashboard/mode-banner';
import { AnnouncementStrip } from '@/components/dashboard/announcement-strip';
import { publicationState } from '@/lib/dashboard/publication-state';
import { requireRestaurant } from '@/lib/restaurants/context';
import { Sidebar } from '@/components/dashboard/sidebar';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const context = await requireRestaurant();
  const ready = await publicationState(context);
  return (
    <div className="dashboard-shell">
      <Sidebar paid={membership(context.user.app_metadata).paid} ready={ready} />
      <div className="dashboard-main">
        <ModeStrip ready={ready} />
        <div className="dashboard-content dashboard-page-layout">
          <AnnouncementStrip />
          {children}
        </div>
        <Footer />
      </div>
    </div>
  );
}
