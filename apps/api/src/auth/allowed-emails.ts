/**
 * Who may use the app at all, from ALLOWED_EMAILS. Google lets in anybody with an account, so this list is the door.
 * It is asked at login and again on every request: who is taken off the list is out at the next click, not when
 * the session ends. An empty list lets in nobody.
 */
export class AllowedEmails {
  constructor(private readonly emails: ReadonlySet<string>) {}

  has(email: string): boolean {
    // Some foreign letters turn into ours when they are made small, so an address with them is never ours.
    if (/[^\x20-\x7e]/.test(email)) return false;
    return this.emails.has(email.trim().toLowerCase());
  }
}
