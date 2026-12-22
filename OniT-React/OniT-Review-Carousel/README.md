# OniT public review showcase

Copy the component, CSS and carousel.mjs together into the React project. Uses the existing react and lucide-react packages. Run the included helper tests with `node --test carousel.test.mjs`.

Replace the public testimonials grid and its search, filters and count. Preserve the rating header and existing review action. Normalize the app's published company summaries into this shape before passing them in.

```jsx
import PublishedReviewShowcase from './PublishedReviewShowcase.jsx'

<PublishedReviewShowcase
  reviews={publishedSummaries}
  paused={isReviewDialogOpen}
  attribution={<>Customer feedback summaries published by OniT Services.</>}
/>
```

Each record needs four strings, id (unique and stable), name, service, summary. Adapt these names and the modal state to the actual app. Use only the published company source. Never pass local demo reviews or private feedback. Keep the existing rating source link. The attribution prop can include the existing link if needed.

The six-second timer stops after manual navigation. Play resumes it. Hover, offscreen, hidden tab and an open dialog suspend it. For one or two testimonials a single card is visible. The component expects the parent page to supply its own heading, rating, navigation and review flow.
