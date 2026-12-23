<div align="center">

<img src="favicon.svg" alt="" width="72">

# CSS Timeline & Roadmap Generator

**Build a responsive timeline or roadmap in the browser and copy the code**

**English** | [Українська](README.uk.md)

[![Open the generator](https://img.shields.io/badge/Open%20the%20generator-bd0078?style=for-the-badge)](https://web-revizor.github.io/css-timeline-generator/)

![No JavaScript needed](https://img.shields.io/badge/output-no%20JavaScript%20needed-a8006a)
![HTML, SCSS, Tailwind, React, PHP](https://img.shields.io/badge/code-HTML%20%7C%20SCSS%20%7C%20Tailwind%20%7C%20React%20%7C%20PHP-353438)
![PNG, SVG, PDF](https://img.shields.io/badge/pictures-PNG%20%7C%20SVG%20%7C%20PDF-353438)

</div>

[![The generator: steps on the left, the roadmap on the right](readme/generator-en.png)](https://web-revizor.github.io/css-timeline-generator/)

## Who it is for

A roadmap looks simple until it has to work on a phone: the line must meet every dot, cards differ in height, and a wide row has to become a column. Here you set that up by eye and take the result.

- **Developers** get code to paste into a site, a React app or a PHP template, with no library to add.
- **Designers and site owners** set the look without writing CSS and hand over the code or a link.
- **Product and marketing teams** save the same roadmap as a picture, PDF or video for slides and posts.

## What it does

- **Code:** HTML + CSS, React, PHP, CSS only, SCSS or CSS for Tailwind 3 and 4.
- **Pictures and video:** PNG, SVG, PDF, and a video where the steps come one after another.
- **Every screen:** separate settings for desktop, tablet and phone.
- **Your look:** 19 ready styles, five layouts of the cards, and your own line, corners, icons, dots, sizes and colors.
- **Your work stays with you:** it is kept in your browser, and every change can be undone. A link or a file moves a roadmap to another device or person; drop the file on the page to open it.
- **AI agents:** an agent can write a link that opens a finished roadmap, or use the page's WebMCP tools and get the code. Rules for agents: [llms.txt](https://web-revizor.github.io/css-timeline-generator/llms.txt).
- **Free**, no sign-up, in English and Ukrainian.

![One roadmap on a desktop, a tablet and a phone](readme/sizes.png)

## Styles

Start from one of 19 styles: light, dark, still or moving. Change it and save your own under a name.

![The ready-made styles, each on a small roadmap](readme/styles.png)

## Settings in detail

- **Layout.** Five layouts of the cards and three ways to connect them. The layout follows the width of its own block, so it also works in a narrow column.
- **Steps.** Icons sit by the title or in the middle of a card. Steps can carry numbers, and their titles can be links.
- **Distances and sizes.** Between the steps, from the icon to the card, inside the card and more. Move a slider or type a value in rem or px; the code comes in the unit you choose.
- **Card.** Padding, corners, text size, shadow, a plain or gradient border, and colors for the light and the dark theme.
- **Tailwind.** The “Tailwind” button at the top reads your `tailwind.config.js`: choose its colors and sizes, and the Tailwind code takes them from your theme with `theme()`. The file is only read, never run, and stays in your browser.
- **SCSS and class name.** SCSS comes with the settings as variables. The class name can be your own, so several roadmaps can stand on one page.
- **Video.** Wide, vertical or square, 5 to 20 seconds. It is made in your browser (Chrome, Edge, Safari 26 or desktop Firefox) with [Mediabunny](https://github.com/Vanilagy/mediabunny) (MPL-2.0).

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

The line is drawn with pseudo-elements. Colors, sizes and spacing are in one commented CSS block. Animation on scroll is optional. Steps can appear with CSS alone; a switch adds a small script for older browsers. A point can also go along the line, light up icons and cards and fill the line behind it, also with a small script. There are no libraries, and without these two the code has no JavaScript. Where the animation is not supported or the visitor turned motion off, the roadmap is shown at once.

Works in current Chrome, Edge, Firefox and Safari. Container queries, subgrid and `light-dark()` need a browser from mid-2024 or newer.

## Use and feedback

The code you generate is yours, commercial projects included, with no credit needed.

This repository holds the built pages. Report a problem or suggest an idea in [Issues](https://github.com/web-revizor/css-timeline-generator/issues).

Made by [Web Revizor](https://www.web-revizor.dev/) together with Claude.
