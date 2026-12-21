<div align="center">

<img src="favicon.svg" alt="" width="72">

# CSS Timeline & Roadmap Generator

**Build a responsive timeline or roadmap in the browser and copy the code**

**English** | [Українська](README.uk.md)

[![Open the generator](https://img.shields.io/badge/Open%20the%20generator-bd0078?style=for-the-badge)](https://web-revizor.github.io/css-timeline-generator/)

![No JavaScript](https://img.shields.io/badge/output-no%20JavaScript-a8006a)
![HTML, SCSS, Tailwind, React, PHP](https://img.shields.io/badge/code-HTML%20%7C%20SCSS%20%7C%20Tailwind%20%7C%20React%20%7C%20PHP-353438)
![PNG, SVG, PDF](https://img.shields.io/badge/pictures-PNG%20%7C%20SVG%20%7C%20PDF-353438)

</div>

[![The generator: steps on the left, the roadmap on the right](readme/generator-en.png)](https://web-revizor.github.io/css-timeline-generator/)

## What it does

- Copies HTML + CSS, React, PHP, CSS only, SCSS with the settings as variables or CSS for Tailwind 3 and 4, and saves PNG, SVG or PDF pictures.
- Has separate settings for desktop, tablet and phone. The layout follows the width of its own block, so it also works in a narrow column.
- Offers five layouts of the cards and three ways to connect them, with your own line, corners, icons, dots, sizes and colors. Icons sit by the title or in the middle of a card; steps can carry numbers, and their titles can be links.
- Sets every distance and size: between the steps, from the icon to the card, inside the card and more. Move a slider or type a value in rem or px; the code comes in the unit you choose.
- Reads your `tailwind.config.js` (the “Tailwind” button at the top): choose its colors and sizes, and the Tailwind code takes them from your theme with `theme()`. The file is only read, never run, and stays in your browser.
- Sets the card too: padding, corners, text size, shadow, a plain or gradient border, and colors for the light and the dark theme.
- Takes your own class name, so several roadmaps can stand on one page.
- Undoes and redoes every change.
- Keeps your work in your browser. A link or a file moves a roadmap to another device or person.
- Free, no sign-up, in English and Ukrainian.

![One roadmap on a desktop, a tablet and a phone](readme/sizes.png)

## Styles

Start from one of seven styles, change it and save your own under a name.

![Seven ready-made styles: Rose, Indigo, Minimal, Night, Forest, Coral, Violet](readme/styles.png)

## The code you get

Every step has the same markup, so any loop can print the list. The React and PHP versions come with the loop.

```html
<div class="roadmap">
  <ol role="list">
    <li data-state="done">
      <span class="roadmap-icon" aria-hidden="true">…</span>
      <span class="roadmap-dot" aria-hidden="true"></span>
      <article>
        <span class="roadmap-state">Done</span>
        <small>Q1</small>
        <h3>Research</h3>
        <p>Talk to customers and choose what to build first.</p>
      </article>
    </li>
    <!-- more steps -->
  </ol>
</div>
```

The line is drawn with pseudo-elements. Colors, sizes and spacing are in one commented CSS block. The optional scroll animation is CSS too; where the browser does not support it, the roadmap is shown at once.

Works in current Chrome, Edge, Firefox and Safari. Container queries, subgrid and `light-dark()` need a browser from mid-2024 or newer.

## Use and feedback

The code you generate is yours, commercial projects included, with no credit needed.

This repository holds the built pages. Report a problem or suggest an idea in [Issues](https://github.com/web-revizor/css-timeline-generator/issues).

Made by [Web Revizor](https://www.web-revizor.dev/) together with Claude.
