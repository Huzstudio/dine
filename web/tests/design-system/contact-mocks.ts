// Isolated UI fixture: never sends contact data or accesses server credentials.
export async function submitContact() {
  return { success: false, message: 'Contact submission is disabled in this fixture.' };
}
