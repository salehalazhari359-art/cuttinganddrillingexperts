# Firestore read caching

Public Firebase Admin reads use the Next.js data cache so repeat requests do
not issue the same Firestore queries on every page view:

- Published post lists and individual post lookups are cached for 24 hours.
- Approved reviews are cached for 6 hours and invalidated by the admin review
  revalidation endpoint.
- Published sitemap entries are cached for one hour.
- Public media lookups are cached per media ID for 24 hours in a warm server
  instance and served with one-year CDN caching. Media uploads use unique IDs.
- Public review responses are CDN-cached for six hours and refreshed in the
  background; the authenticated review revalidation endpoint also invalidates
  the response path.
- Redirects to public media storage URLs share the same 30-day CDN cache as
  generated image responses.

Admin dashboard queries and explicit exports remain uncached so administrators
see current Firestore data. The data cache must be persistent and shared by the
hosting platform's instances for these TTLs to reduce reads across requests and
instances.
