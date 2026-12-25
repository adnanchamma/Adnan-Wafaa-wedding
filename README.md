# Adnan & Wafaa — Katb Kitab invitation website

A mobile-first invitation site for the Katb Kitab of Adnan Chamma and Wafaa El Baba, Saturday 10 July 2027, 7:00 PM, Florya — Jiyeh/Zarout, Lebanon.

The front end is finished and works as a static site, with no build step and no framework. This handoff covers what exists, what still has to be filled in, and what the backend needs to do.

## Project structure

```
index.html            All markup, section by section, in page order
css/styles.css        All styles, in the same order as the sections
js/config.js          Site settings (date, WhatsApp, Whish, RSVP endpoint). Edit this file, not main.js
js/main.js            All behaviour (envelope, music, countdown animation, timeline, RSVP, gift)
assets/images/        WebP artwork, plus og-image.jpg for link previews
assets/audio/         Put music.mp3 here (see "Still to add")
```

## Run it locally

Any static server works, for example:

```
npx serve .
# or
python3 -m http.server 8080
```

Open it on a phone-sized viewport. The site is designed for phones first and also works on desktop.

## Page flow

| # | Section id | What it does |
|---|---|---|
| 0 | `#env` | Full-screen sealed envelope. Tapping the wax seal opens it, unlocks scrolling and starts the music. |
| 1 | `#invitation` | Embossed calla card with the Arabic invitation: verse calligraphy (Qur'an 30:21), fathers' names, couple's names, date, time and venue. Text sits in the gap between the flowers and is sized with container query units (`cqw`), so it scales with the card. |
| 2 | `#venue` | Florya sketch, plus "Get directions" (Google Maps) and "Add to calendar" (Google Calendar) links. |
| 3 | `#program` | "Event schedule": an animated vertical timeline. Steps reveal on scroll, tapping a step opens its description, and on the day itself the current step is highlighted. |
| 4 | `#countdown` | Live countdown plus an animated SVG line sketch. The couple stand closer as the date nears; "Play our story" plays the full sequence (they meet, he lifts her, she raises the bouquet, "Just Married"). It autoplays once when first scrolled into view. |
| 5 | `#rsvp` | RSVP: name, attending or declining, guest count and a message to the couple. |
| 6 | `#gift` | Whish Money details with a copy button. |
| 7 | `#pairs` | Closing verse (Qur'an 78:8) over the embossed bouquet. |

On wide screens, page dots on the right let guests jump between sections.

## Configuration (`js/config.js`)

| Key | Purpose |
|---|---|
| `date`, `time` | Drive the countdown and the "now" marker in the schedule (local Beirut time). |
| `whatsapp` | Number that receives RSVPs when no backend is set: country code, digits only. |
| `whishName`, `whishNumber` | Shown on the gift page. |
| `rsvpEndpoint` | When set, RSVPs are POSTed to this URL instead of opening WhatsApp (see below). |

## Still to add (content)

- `assets/audio/music.mp3`: "First Love" (orchestral version). Use a licensed copy. The music button stays hidden until the file loads.
- WhatsApp number, Whish account holder and Whish number: fill these in `config.js`.
- Exact Google Maps link for Florya. The current link is a search for "Florya Venue Jiyeh Zarout Lebanon"; replace the `href` of "Get directions" in `index.html` with the venue's pin.
- `og:image` needs an absolute URL once the domain exists (e.g. `https://yourdomain.com/assets/images/og-image.jpg`), so WhatsApp and Instagram show the preview card.

## Backend to build

The RSVP button already calls a backend when `rsvpEndpoint` is set (`sendToBackend()` in `main.js`).

**Request:** `POST {rsvpEndpoint}` with header `Content-Type: application/json`

```json
{
  "name": "Guest name",
  "attending": true,
  "guests": 2,
  "message": "Mabrouk!",
  "submittedAt": "2027-05-01T18:22:10.000Z"
}
```

**Response:** any 2xx means success; the page shows a thank-you line and resets the form. Anything else shows "Something went wrong, please try again".

The backend needs to:

1. Store RSVPs, with server-side validation: name required, `guests` between 0 and 10, message length capped.
2. Protect the form from spam with rate limiting per IP, and optionally a honeypot field or Cloudflare Turnstile.
3. Allow CORS from the site's domain only.
4. Give the couple a private admin view: list of replies, totals (attending / declined / guest count), the messages, and CSV export.
5. Optionally, show a public wishes wall that displays approved messages on the page.
6. Optionally, send personal invite links (`?g=<token>`) that prefill the guest's name and cap their guest count.

Any of these setups works for a site this size:

- Static hosting (Cloudflare Pages, Netlify or Vercel) with one serverless function writing to Supabase, Firebase or a Google Sheet.
- A small Node/Express or Laravel API with SQLite or Postgres.

## Domain and launch checklist

- Point the domain at the host, with HTTPS (automatic on Cloudflare, Netlify and Vercel).
- Serve the `.webp` and `.jpg` files with long cache headers.
- Update `og:image` to the absolute URL, then test a link preview in WhatsApp.
- Test on iPhone Safari and Android Chrome: tapping the seal must start the music (browsers only allow audio after a tap).
- Check RTL rendering of the Arabic invitation card on both platforms.

## Notes for edits

- Colours are CSS variables at the top of `styles.css` (`--bg` ecru ground, `--gold`, `--dgold`, `--ink`).
- Fonts come from Google Fonts: Cormorant Garamond, Pinyon Script, Amiri, Aref Ruqaa and IBM Plex Sans Arabic.
- Some layout values are inline `style` attributes in `index.html`; feel free to move them into the stylesheet.
- All motion turns off when the device has "reduce motion" enabled.
- The countdown animation is plain SVG driven by `render(t, p)` in `main.js`. The timeline lengths are `T1` (walking) and `END` (full story).
- Image rights:
  - The envelope, calla card, bouquet and Florya sketch were supplied by the couple.
  - The verse calligraphy was taken from another invitation. Confirm it is fine to reuse, or replace it with your own calligraphy file at `assets/images/verse.webp` (transparent background, about 3.4 : 1).
