# House of Ravana: UI Rules

## Scope
- Frontend only: layout, spacing, sizing, typography, colors, components, and responsive behavior.
- Do not change backend logic, API calls, routes, authentication, or database code.
- Do not rename brand text, logos, or existing copy unless a task says so.
- Do not add new AI-themed decoration (sparkles, glowing gradients, robot icons, futuristic fonts) to pages that don't already use them.

## Skills to follow
Before any UI change, read these files in full:
- Frontend design: `.opencode/skills/frontend-design/SKILL.md`
- Web design guidelines: `.opencode/skills/web-design-guidelines/SKILL.md`
- Redesign existing projects: `.opencode/skills/redesign-existing-projects/SKILL.md`

If a path is different on this machine, find the folder with `find . -name SKILL.md` and use the real path. Where these skills conflict with the rules below, these rules win.

## Spacing and sizing
- Use one spacing scale only: 4, 8, 12, 16, 24, 32, 48 px. No other values.
- Section padding: 48 px on desktop, 24 px on mobile.
- Card padding: 24 px. Gap between form fields: 16 px. Label to input: 8 px.
- Reduce large empty gaps between sections. If a section looks sparse, tighten its padding before adding content.

## Layout
- One max content width (e.g. 1200 px) shared by the header, main content, and footer, so their edges line up.
- Header: full width, 56 to 64 px tall, logo and nav vertically centered. No inset or floating bar.
- Footer: full width, same horizontal padding as the header. Always visible at the bottom of the viewport, with no empty band above it.
- Page layout: flex column, `min-height: 100vh`, main area grows to fill space so the footer sits at the bottom.
- Two-column layouts (login): both cards use grid with `align-items: stretch` so they are equal height and their tops and bottoms align.
- Stack two-column layouts below 900 px.

## Forms and buttons
- Inputs, Google/Apple buttons, and the primary button share one height (44 px) and one border radius.
- Tab row, heading, subtitle, and form fields: compact, consistent vertical spacing (8 to 16 px between groups).

## Typography
- Body 15 to 16 px, line-height 1.5. Headings line-height 1.2.
- Keep the existing font families unless a task says otherwise.

## Responsive
- Test widths: 375 px, 768 px, 1280 px, 1920 px.
- No horizontal scrolling at any width.

## Accessibility
- Text contrast at least 4.5:1. Interactive elements at least 44 px tall on mobile.
- Every input has a visible label. Focus states must be visible.

## Working method
1. Read the skill files listed above.
2. Audit each target page and list the specific problems found, before editing.
3. Apply changes using the rules above.
4. Check every change at the four widths listed above.
5. Report: files changed, what changed on each page, and anything uncertain.