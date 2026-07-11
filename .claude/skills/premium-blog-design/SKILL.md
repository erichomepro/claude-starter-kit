---
name: premium-blog-design
description: Magazine-style blog post design standard for all client websites. Ensures every blog post looks premium with rich formatting, animations, and visual hierarchy.
trigger: When writing, creating, or publishing any blog post for any client website
gates:
  - Every blog post MUST follow these design standards before being committed
  - No plain text walls — every post must have visual structure
  - Must match the client site's existing color palette and design system
---

# Premium Blog Design Standard

> **MANDATORY**: Every blog post published to any client website MUST follow these design standards. No exceptions. Plain text blog posts are not acceptable.

## Pre-Writing Requirements (Before Writing a Single Word)

### Keyword Research (MANDATORY)
Before writing any blog post, you MUST:
1. **Identify the client's service area** — city, surrounding towns, county/region
2. **Research target keywords** for their industry + location:
   - Primary keyword: "[service] [city]" (e.g., "furnace cleaning Your City")
   - Secondary keywords: related services, nearby cities, long-tail variations
   - Question keywords: "how much does [service] cost in [city]", "best [service] near me"
3. **Check existing content** — read ALL existing blog posts on the site to avoid topic duplication
4. **Select a topic** that targets an unranked keyword gap for their local area
5. **Document the target keywords** in the blog post metadata (keywords array)

### Image Generation (MANDATORY)
Every blog post MUST include at least one high-quality image:
1. **Hero/featured image** — generated via Gemini or sourced from the business
   - Must be relevant to the article topic
   - Must have descriptive alt text including the primary keyword and location
   - Saved to the site's public images directory (e.g., `/public/images/blog/`)
   - Proper dimensions for web (1200x630 for OG, responsive for content)
2. **Additional in-content images** recommended (diagrams, infographics, before/after)
3. **All images must have**:
   - Descriptive `alt` text (not generic — include keyword + location)
   - `width` and `height` attributes for CLS prevention
   - Lazy loading (`loading="lazy"`) for below-fold images
   - Next.js `<Image>` component or Astro `<Image>` where available

## Core Design Elements (Required)

### 1. Hero Section
- Large title with gradient background or colored overlay matching site theme
- Author info, published date, and estimated reading time
- Decorative elements (blur orbs, grid patterns, accent lines)
- Back-to-blog navigation link
- Pill-shaped metadata badges

### 2. Reading Progress Bar
- Fixed position at top of viewport
- Uses site's accent color with gradient
- Fills as user scrolls through the article
- Implemented as a client component with scroll listener

### 3. Table of Contents
- Desktop: Sticky sidebar navigation
- Mobile: Collapsible `<details>` element or accordion
- Auto-generated from H2 headings
- Smooth scroll to sections on click
- Numbered entries

### 4. Typography & Content Formatting
- **Drop cap** on opening paragraph (large, accent-colored first letter)
- **H2 headings**: Accent-colored left border (4px) or underline bar with scroll-margin for anchor links
- **H3 headings**: Smaller accent treatment
- **Paragraphs**: `text-lg leading-relaxed` or equivalent, max-width prose
- **Bullet lists**: Custom icons (checkmarks, diamonds, or colored dots) — never default browser bullets
- **Numbered lists/steps**: Large numbered circles with gradient backgrounds, optionally connected by vertical lines
- **Blockquotes/callouts**: Gradient background with colored left border and icon (tip/warning/info variants)
- **Links**: Accent color with underline, smooth hover transition

### 5. Tables
- Rounded corners with overflow hidden
- Dark or gradient header row
- Alternating row backgrounds (zebra striping)
- Hover highlight effect on rows
- Mobile: Horizontal scroll or card layout conversion
- Winner/highlight indicators where applicable (checkmarks, badges)

### 6. FAQ Section
- Interactive accordion (not static text)
- Smooth open/close animation (CSS max-height or framework animation)
- Chevron or plus/minus icon that rotates/changes on toggle
- Accent color highlight on active/open question
- Must preserve FAQPage JSON-LD schema markup

### 7. Call-to-Action (CTA) Sections
- Gradient or colored background to stand out from content
- Prominent button with hover effects (scale, lift, shadow, glow)
- Phone number displayed prominently
- Optional: Pulse animation, shine overlay, "Now Booking" badge
- Multiple CTAs throughout the post (not just at the end)

### 8. Author/Company Card
- Appears at bottom of article
- Company logo or avatar with gradient circle
- Company name, description, location
- Phone number as clickable link
- Certifications/trust badges if applicable
- "Get a Quote" or equivalent CTA button

### 9. Scroll Reveal Animations
- Content sections fade in and slide up as they enter viewport
- Use Intersection Observer API
- Staggered delays on list items for cascade effect
- Subtle — enhance readability, don't distract

### 10. Share Bar
- Social sharing buttons (Facebook, LinkedIn, Twitter/X)
- Copy link button with clipboard feedback ("Copied!")
- Optional: Print button with clean print stylesheet

## Visual Variants by Content Type

### Comparison Cards
When content compares options (e.g., Good/Better/Best, materials, pricing tiers):
- Tiered cards with distinct accent colors
- "Most Popular" or "Recommended" ribbon on featured option
- Price or key metric highlighted

### Checklist Items
- Styled checkmark or circle icons (never plain bullets)
- Hover scale effect
- Optional: Numbered week/phase badges
- Card layout with accent left border

### Warning/Tip Boxes
Three distinct callout styles:
- **Tip (green)**: Positive takeaways, pro tips
- **Warning (amber/red)**: Important cautions, safety info
- **Info (blue)**: Facts, statistics, neutral information

### Step-by-Step Guides
- Large numbered circles with gradient
- Vertical connecting line between steps
- Step title + body content
- Progressive reveal on scroll

### Archetype/Category Cards
When content presents distinct types or categories:
- Each card gets a unique accent color
- Numbered or icon-labeled
- Distinct sections within each card (description, belief, example)
- Hover lift animation

## SEO Requirements (Never Compromise)

These visual upgrades must NEVER remove or break:
- `<title>` and meta description
- Canonical URL
- OpenGraph and Twitter card metadata
- JSON-LD structured data (Article, LocalBusiness, FAQPage, etc.)
- Schema.org microdata attributes
- Semantic HTML hierarchy (h1 > h2 > h3)
- Alt text on images
- Internal linking structure

## Tech Stack Adaptation

### Next.js Sites (a client, Accurate, Prista, a client)
- Use Tailwind CSS classes for styling
- Client components for interactive elements (accordion, progress bar, scroll reveal)
- Radix UI primitives if available for accessible accordions
- CSS animations in globals.css for callout boxes, table styles

### Astro Sites (GP Electric)
- Style rendered markdown via CSS targeting `.blog-content` container
- Use `<style>` blocks in the Astro template
- Vanilla JS for scroll-based interactions (progress bar, reveal)
- Target standard HTML elements (h2, table, ul, ol, blockquote)

## Color Matching

Always check the client site's existing design system before styling:
1. Read `tailwind.config.*` for color definitions
2. Read `globals.css` for CSS variables
3. Read existing components for class patterns
4. Use the site's primary accent color for borders, highlights, buttons
5. Use the site's background tones for cards and callouts
6. Never introduce colors that clash with the existing palette

## Quality Checklist

Before committing any blog post, verify:
- [ ] Hero section with gradient, title, meta badges
- [ ] Reading progress bar
- [ ] Table of contents (desktop + mobile)
- [ ] Drop cap on first paragraph
- [ ] Styled H2 headings with accent treatment
- [ ] Custom list markers (no default bullets)
- [ ] At least one styled callout box
- [ ] Interactive FAQ accordion (if FAQ exists)
- [ ] At least 2 CTA sections with prominent buttons
- [ ] Author/company card at bottom
- [ ] Tables styled with alternating rows and hover (if tables exist)
- [ ] Scroll reveal animations on sections
- [ ] Mobile responsive
- [ ] All SEO elements preserved
- [ ] Build compiles with zero errors
- [ ] Matches client site's color palette
