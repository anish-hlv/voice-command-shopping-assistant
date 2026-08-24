# Live Link
https://voice-command-shopping-assistant-phi.vercel.app/

# Voice Command Shopping Assistant

A mobile-first shopping-list prototype that understands natural-language voice or typed commands, organizes a list, searches a local catalog, and offers explainable suggestions. It is intentionally free, private, and reliable for demonstrations: list data is saved in browser `localStorage`; sale labels come from a **sample local catalog**, never live supermarket data.

## Features

- Web Speech API voice input with listening, processing, success and error feedback; typed commands are an accessible fallback.
- Modular rule-based NLP for ADD, REMOVE, UPDATE, PURCHASE, SEARCH, CLEAR and SHOW commands. It extracts quantity, unit, organic attribute, brand, size and price ranges.
- English, practical Hindi, Bengali and Assamese normalization (rule-based) for common shopping commands.
- Categorized shopping list, purchases/history, running-low controls, product search and substitutes.
- Explainable recommendations: bought-history frequency, user-marked running-low products and month-based seasonal products.
- Responsive accessible React interface and a 60-product INR sample catalog across core categories.

## Tech & architecture

React + Vite + modern CSS provide the single-page frontend. No backend is needed for this demo: persistence is browser-local, avoiding credentials and hosting database limitations.

`Voice → Web Speech Recognition → src/nlp.js → list/search actions → localStorage/catalog → React UI`

The parser normalizes multilingual aliases, detects intent keyword patterns, then extracts entities with small dictionaries and regular expressions. Recommendation scoring is deliberately explainable: running-low is highest priority, then frequency from purchase history, alongside seasonal relevance.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite. Chrome or Edge is recommended for speech recognition; browsers that lack it show a clear typed-command fallback. Grant microphone permission when prompted.

## Tests and production build

```bash
npm test
npm run build
```

Tests cover required English, Hindi, Bengali and Assamese NLP examples plus size/price search parsing. Manual demo: add `2 bottles of water`, add/remove milk, search `organic apples` and `toothpaste under ₹300`, mark an item purchased, then observe history suggestions. The catalog can be expanded in `src/data.js`; intent and normalization rules live in `src/nlp.js`.

## Deployment

This static application deploys on Vercel or Netlify without environment variables:

```bash
npm run build
npx vercel --prod
# or deploy the generated dist/ directory in Netlify
```

For GitHub: `git add . && git commit -m "Build voice shopping assistant" && git push origin main`.

## Limitations

Speech recognition availability and language accuracy depend on the browser/service. Hindi is dictionary/rule based rather than full translation. Product availability, substitutions and deals are local sample data.
