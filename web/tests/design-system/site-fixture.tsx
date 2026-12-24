import { SiteShell } from '../../components/site/site-shell';
import { PublicPageContent } from '../../components/site/site-pages';
import { isPublicPage } from '../../lib/site/routes';
export function SiteFixture() {
  const slug =
    new URLSearchParams(location.search).get('site') ??
    location.pathname.split('/').at(-1) ??
    'features';
  if (!isPublicPage(slug)) return <h1>Unknown public fixture</h1>;
  return (
    <>
      <style>{'main{max-width:none;padding:0;margin:0}'}</style>
      <SiteShell active={slug}>
        <PublicPageContent slug={slug} />
      </SiteShell>
    </>
  );
}
