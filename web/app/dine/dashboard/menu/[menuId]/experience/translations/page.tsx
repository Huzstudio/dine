import { ExperienceEditorPage } from '@/components/menu/experience/editor-page';
export const dynamic = 'force-dynamic';
export default function TranslationsPage(props: { params: Promise<{ menuId: string }> }) {
  return <ExperienceEditorPage {...props} mode="translations" />;
}
