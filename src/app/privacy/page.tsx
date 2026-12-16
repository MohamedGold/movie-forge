import Container from '@/components/Container'

export const metadata = { title: 'Privacy Policy - MovieForge' }

export default function Privacy() {
  return (
    <Container className="max-w-3xl space-y-4 py-10 leading-relaxed">
      <h1 className="text-2xl font-semibold">Privacy Policy</h1>
      <p className="opacity-70">Last updated: December 2026</p>

      <h2 className="pt-2 text-lg font-semibold">What we collect</h2>
      <p>
        When you sign in with Google, MovieForge receives your name, email address and profile
        picture. We use your email only to save and load your My List. We don&apos;t ask for any
        other Google data.
      </p>

      <h2 className="pt-2 text-lg font-semibold">What we store</h2>
      <p>
        Your email and the movies and shows you add to My List, stored in a MongoDB database. Your
        name and picture are kept only in your browser&apos;s sign-in cookie.
      </p>

      <h2 className="pt-2 text-lg font-semibold">What we don&apos;t do</h2>
      <p>We don&apos;t sell or share your data, show ads, or track you across other sites.</p>

      <h2 className="pt-2 text-lg font-semibold">Deleting your data</h2>
      <p>
        Use &quot;Clear all&quot; on the My List page to delete your saved titles at any time. Sign
        out to remove the sign-in cookie from your browser.
      </p>

      <h2 className="pt-2 text-lg font-semibold">Movie data</h2>
      <p>
        Movie and TV information and images come from TMDB. This product uses the TMDB API but is
        not endorsed or certified by TMDB.
      </p>
    </Container>
  )
}
