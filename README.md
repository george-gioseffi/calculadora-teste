# Smart Calculator

A polished vanilla JavaScript calculator built as a portfolio-ready front-end project, with responsive UI, theme persistence, keyboard support, expression history, and clipboard interactions.

## Demo

- Live demo: [george-gioseffi.github.io/calculadora-teste](https://george-gioseffi.github.io/calculadora-teste/)
- Repository: [github.com/george-gioseffi/calculadora-teste](https://github.com/george-gioseffi/calculadora-teste)

![Smart Calculator screenshot](assets/screenshot.png)

## Features

- Dark and light themes with saved preference via `localStorage`
- Responsive calculator layout for desktop and mobile
- Keyboard support for numbers, operators, `Enter`, `Backspace`, `Escape`, `%`, and copy shortcut
- Expression history, live status feedback, and adaptive display sizing
- Clipboard copy action with lightweight visual confirmation
- Friendly edge-case handling for invalid input and division by zero

## Tech Stack

- HTML5
- CSS3
- JavaScript (ES6)
- GitHub Pages for deployment

## Validation

- Calculation logic smoke-tested in Node with assertion-based checks for decimals, operator switching, percentages, repeated equals, and division by zero
- Browser smoke-tested locally for keyboard flow, copy result interaction, theme persistence, and mobile responsiveness
- Final GitHub Pages URL checked after deployment

## Learnings

While building this project, I practiced:

- Structuring a small UI project with clean separation between HTML, CSS, and JavaScript
- Managing interactive state without frameworks
- Improving usability with keyboard shortcuts, feedback states, and accessibility-minded markup
- Shipping a static project end-to-end, including documentation, screenshots, metadata, and GitHub Pages deployment

## Portfolio Summary

Built a responsive calculator in vanilla JavaScript with dark/light theme persistence, keyboard interactions, clipboard support, expression history, and GitHub Pages deployment.

## Future Improvements

- Add unit tests as a dedicated script instead of ad-hoc smoke validation
- Support more advanced operations such as memory keys or parentheses
- Add subtle calculation history persistence between sessions
- Improve internationalization for UI labels and number formatting
- Add a small installable PWA layer for offline usage

## How To Run

1. Clone or download this repository.
2. Open `index.html` in your browser.

If you prefer a local server:

```bash
python -m http.server 4173
```

Then open `http://127.0.0.1:4173`.
