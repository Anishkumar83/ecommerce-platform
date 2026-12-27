# Frontend design guide

A working tool for people who run a commerce platform. It should read like a shipping manifest:
ink on cool paper, names first and codes second. Lists and forms stay quiet. Dashboards are where the
colour, the charts and the motion live.

Reference page for lists: `src/app/features/users/user-list/user-list.component.ts`.

## Foundations

- **Tokens** are in `src/styles/_variables.scss`. Never write a hex colour, gradient, glow or raw font in a component. Text on `--color-primary` uses `--on-primary`.
- **Petrol** (`--color-primary`) is for actions, links, selection and focus. **Canary** (`--color-signal`) marks where you are, how much is waiting, and the main action and series on the dark dashboard band. Never use it on a light surface as text. Success, warning and danger colours only carry meaning.
- **Type** is Archivo, 14px base, sentence case everywhere. No all-caps labels, no letter-spaced eyebrows, no text under 12px.
- **Mono** is only for reference IDs and code (`.ref`, `.font-mono`).
- Panels are flat with a 1px border. Floating things have a shadow, and so does a card while the pointer is on it (`--shadow-lift`). Never put a panel inside a panel.
- No emoji.
- **People and organizations always show `app-avatar`** beside their name: first letter of the first name and of the last name. Round for people, `[squared]` for organizations. The colour comes from the name, so it is the same on every page.
- Both themes must work. Check light and dark.

## Page structure

```html
<div class="page">
  <app-page-header title="..." subtitle="..."> <!-- buttons --> </app-page-header>
  <!-- blocks, spaced 24px by .page -->
</div>
```

- The shell already sets page width and margins. Do not add outer padding or max-width.
- Top-level pages have no breadcrumbs. Detail and create pages do: `[{label:'Users',url:'/admin/users'},{label:name}]`.
- One `btn-primary` per page. The rest are `btn-secondary`, `btn-ghost` or `btn-icon`.

## Lists

One surface: `app-data-table` with `app-filter-bar toolbar` projected inside it.

- First column is the human name (`.cell-main`) with the email or reference below (`.cell-sub`, `.ref`). No separate reference ID column.
- Rows open the detail page (`[rowClickable]="true" (rowClick)`), and the name is also a real link. Other actions are `btn-icon` with an `aria-label`, in a last column with no heading.
- At most 6 columns. Status is `app-status-badge`. Categories are `.tag` with the `label` pipe (`PLATFORM_ADMIN` becomes "Platform admin").
- Dates: `date: 'd MMM y, HH:mm'`.

## Forms

One page, not a wizard, unless later fields truly depend on earlier answers.

```html
<form class="panel">
  <section class="form-section">
    <div class="form-section-intro"><h2>Sign-in details</h2><p>Why these are needed.</p></div>
    <div class="form-fields">
      <div class="form-group"> label.form-label, input.form-control, .form-hint or .form-error </div>
      <div class="form-group field-wide">...</div>
    </div>
  </section>
  <div class="form-actions"> cancel, then primary </div>
</form>
```

- Mark required fields with `<span class="required">*</span>` directly after the label text.
- Errors appear under the field after it is touched and say how to fix it. Submit stays enabled and reveals errors, except while saving.
- Choices are `.choice` rows with a real radio or checkbox.

## Dashboards

The main chart on a dashboard shows the thing that area exists to grow or finish. Sign-ins are a safety
check, so on the home page they sit in a side panel. Give each dashboard the layout its content needs,
and do not copy one arrangement to all of them.

A dashboard answers three questions, in this order: how are we doing, what needs me, what just happened.

1. `app-dash-hero`: the title, a sentence that says what today's figures mean, one `btn-signal` action, and the main trend as `app-trend-chart`.
2. `.stat-grid` of `app-stat-card`: four figures, each linked to the list behind it.
3. `.dash-grid`: what is waiting for someone comes first, then breakdowns, then activity. Columns are `span-4` to `span-12`.

- **Every number comes from an API response.** No invented uptime, growth or security claims. Pages without a backend say "Sample data" in the hero.
- Shares of a whole use `app-donut-chart`, rankings use `app-bar-list`, change over time uses `app-trend-chart`. Small daily counts use its `[bars]`, because a curve suggests values that never happened.
- `--chart-1` to `--chart-5` were checked for colour blindness in this order, in both themes. Keep the order, and keep one colour per thing across pages. `--chart-6` is only for "Other". Success, warning and danger colours are only for states.

## Motion

- A page settles in once (`.page > *`). Charts draw themselves and figures count up on load.
- Things answer the pointer: cards lift, rows get a petrol edge, icons and avatars nudge. Use `--transition-spring` for movement and `--transition-fast` for colour.
- Nothing loops, except loading placeholders. Everything stops for people who ask for reduced motion.

## Details

Page header with `[meta]` status, a `.facts` summary, then `app-tabs` if there is more than one group. Side facts go in the `.split` column.

## Shared pieces

`app-icon` (names in `icon.data.ts`), `app-page-header`, `app-data-table`, `app-filter-bar`, `app-search-bar`, `app-avatar`, `app-dash-hero`, `app-stat-card`, `app-trend-chart`, `app-donut-chart`, `app-bar-list`, `app-count-up`, `app-status-badge`, `app-tabs`, `app-modal`, `app-drawer`, `app-confirm-dialog`, `app-empty-state`, `app-skeleton`, `app-info-card`, the `label` pipe.

Global classes: `.page .panel .panel-head .panel-body .panel-foot .row-list .facts .split .stack .tag .notice .meter .segmented .choice .btn* .form-* .cell-main .cell-sub .ref`.

## The shop

`projects/shop` has its own face and shares only token names, form controls and icons with the back office. Its values are in `projects/shop/src/styles.scss`.

- **Colour:** bordeaux acts (buttons, links, focus). Powder blue is the calm second colour and always carries dark text. Deep wine is for the footer, the lookbook and the opening curtain. Everything else is white, so the pictures carry the colour.
- **Size:** a catalogue, not a poster. Text is 13 to 14px, page headings at most 30px, and only a banner headline may reach 40px. Products stand six in a row, five beside the filters, two on a phone. A banner never takes more than half of the screen. Fields and buttons grow where people use fingers.
- **Shape:** sharp corners everywhere. Only round icon buttons (`.round`) are round. Product pictures are 3:4, occasions 8:5, categories square.
- **Type:** Bodoni Moda for headings, totals and the name of the shop. Hanken Grotesk for everything else.
- **Motion:** each movement answers something: a press ripples, a chosen picture travels to the next page, an added product drops into the bag. All of it stops under `prefers-reduced-motion`, and nothing waits for it.
- **Name:** in `core/brand.ts` and `index.html`.
- **Honest:** no invented reviews, discounts, countdowns or "others are looking at this". Stock and prices are real. A struck-out price and a countdown only come from a deal that is set, and is charged, in the back office. "Trending" only means bought.

## Words

Say what the thing does in the user's terms. "Create user", not "Provision identity". No marketing, no "enterprise", "governance", "telemetry" or port numbers. Buttons name the action, and the toast repeats it.

## Quality floor

Works at 390px wide with no sideways page scroll (tables may scroll inside their panel), visible keyboard focus, labels on every input, dialogs that close on Escape.
