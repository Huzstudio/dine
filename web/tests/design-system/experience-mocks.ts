// Isolated browser fixture: no network or production mutations.
let navigation = 0;
export function usePathname() {
  return location.pathname;
}
export function useRouter() {
  return {
    refresh() {
      document.documentElement.dataset.fixtureRefreshes = String(
        Number(document.documentElement.dataset.fixtureRefreshes ?? 0) + 1,
      );
    },
    async replace(path: string) {
      document.documentElement.dataset.fixtureReplaces = String(
        Number(document.documentElement.dataset.fixtureReplaces ?? 0) + 1,
      );
      const id = ++navigation;
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (id !== navigation) return;
      history.replaceState(null, '', path);
      document.documentElement.dataset.demoNavigation = path;
      window.dispatchEvent(new Event('fixture-navigation'));
    },
    push(path: string) {
      document.documentElement.dataset.demoNavigation = path;
    },
  };
}
export async function saveExperience(_: unknown, form: FormData) {
  document.documentElement.dataset.fixtureExperience = String(form.get('experience'));
  return { success: 'Kaydedildi' };
}
