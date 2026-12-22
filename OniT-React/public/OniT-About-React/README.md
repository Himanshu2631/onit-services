# OniT About Us

Merge public/onit-about and src/OniTAbout into the matching folders in the current Vite project. All paths are new. Uses the existing React 19 and lucide-react packages.

In src/pages/About.jsx import the component with

    import OniTAbout from '../OniTAbout/index.jsx'

Keep the existing Our Story, Verified Snapshot and their three external links. Replace just the old What we do and Who we serve sections with

    <OniTAbout showStory={false} />

If you have no existing story section, use <OniTAbout /> to include the bundled version once. Keep a single h1. Preserve existing header, footer, route, contact links and company data. No testimonials are included.

The four role examples use local sample data. They never change user identity or write bookings. The photographs are AI-generated illustrations. The source URLs were taken from the supplied project. The snapshot wording and figures are from the supplied screenshot. Confirm them with OniT before release.

Run node --test about.test.mjs from this package for the data and asset checks. Run the normal project build after integration.
