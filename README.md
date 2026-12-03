# ForgePath — independent EdTech concept

An original, responsive React + TypeScript educational website. This implementation replaces captured third-party markup, branding, fonts and images with native components, original CSS illustrations and sample educational content.

## Run locally

Use Node 22.12+ (tested with Node 24).

```bash
npm ci
npm run dev
npm run build
npm run lint
npm test
```

## Features

- Responsive homepage, accessible navigation, program menu and mobile menu
- Three illustrative learning tracks with curricula and project briefs
- Community, events, mentor-role examples, field notes and FAQ
- Course detail pages; resource pages; about, business, contact and demo policies
- Resume draft download and interactive resume/profile checklists
- Application/interest dialog with validated browser-local drafts
- Compatible legacy paths and Vercel SPA rewrite
- Original offline-friendly illustrations; no third-party image requests

## Architecture

`src/components` contains shared layout and application dialog; `src/pages` contains native React pages; `src/data/catalog.ts` holds sample data; `src/utils/route.ts` resolves legacy paths. The site is a browser-rendered frontend.

## Deployment

Vite build output is `dist`. Vercel can use the Vite framework preset, build command `npm run build` and output directory `dist`.

## Demo boundaries

This is not an operational education business. No authentic mentors, employment claims, live enrollment, payments, job listings, SMTP, backend, authentication or CRM are configured. The interest form saves drafts only in the visitor's local storage. Resume drafts are created locally and downloaded without uploading information. Replace illustrative data with approved official content and integrate a secure application backend before commercial launch.

## Motion system and browser checks

The homepage includes an animated studio, infinite skills marquee, scroll reveals, interactive experience tabs, event scroll-snap carousel and rotating example learning journeys. Visitors can pause automatic movement; reduced-motion preferences are respected.

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

Browser tests cover 360, 390, 768, 1280 and 1440 px viewports and reduced motion.

## Pip's 3D message delivery

A sticky, scroll-driven scene lets a small original Three.js robot approach, hold out a note, and deliver it into a readable HTML message. It can be replayed or skipped with a button. Reduced-motion visitors see a static robot and the complete note; an inline SVG fallback appears if WebGL is unavailable.

Edit **`src/data/robotLetter.ts`** to customise the title, greeting, paragraphs, and sign-off. The sample text is intentionally a placeholder. The Three.js scene is loaded lazily near the section and pauses rendering offscreen.

Browser tests exercise the forward and reverse handoff, button controls, and reduced-motion mode.

### Add only Pip to another existing React page

Pip is a standalone component. You do not need to replace your current homepage or its animations. Install the runtime and TypeScript definitions in that project:

```bash
npm install three
npm install -D @types/three
```

Bring over `src/components/robot/`, `src/data/robotLetter.ts` and `src/utils/deliveryMotion.ts`. Import the component and render `<RobotDelivery />` immediately after your existing journeys/testimonials section (use the correct relative import from your page). No changes to the existing sections or animations are needed. The scroll-pinned stage needs a parent whose overflow does not establish a separate scroll container. The standalone component respects the visitor's reduced-motion preference automatically.

### Interactive mentorship profiles

The three practitioner cards transition in place into a split profile (portrait on the left, role and example mentoring information on the right) replacing the original row, not opening a panel below it. A FLIP transform animates the selected card to the profile portrait. The desktop scroll position stays unchanged; Lenis aligns the same section on narrow screens only when needed. The profile switcher changes between practitioners without returning to the cards. On small screens the compact portrait and role heading remain side by side, controls are visible at the top, and longer information flows at full width below. Shorter touch-friendly animations and scoped Lenis alignment avoid delayed scroll jumps. Escape or the close button restores the card view. The images and roles are illustrative, not actual named mentors. Edit `src/components/mentor/mentorData.ts` and replace the images in `public/mentors/` with approved staff portraits when ready.
