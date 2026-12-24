// Isolated account-menu interaction fixture. Never creates or revokes a session.
export async function logout() {
  if (location.search.includes('logout-error')) throw new Error('Unavailable');
  document.documentElement.dataset.demoLogout = 'true';
}
