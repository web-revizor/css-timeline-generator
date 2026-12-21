<div align="center">

<img src="favicon.svg" alt="" width="72">

# Генератор roadmap і таймлайнів

**Зберіть адаптивний таймлайн або roadmap у браузері та скопіюйте код**

[English](README.md) | **Українська**

[![Відкрити генератор](https://img.shields.io/badge/%D0%92%D1%96%D0%B4%D0%BA%D1%80%D0%B8%D1%82%D0%B8%20%D0%B3%D0%B5%D0%BD%D0%B5%D1%80%D0%B0%D1%82%D0%BE%D1%80-bd0078?style=for-the-badge)](https://web-revizor.github.io/css-timeline-generator/uk/)

![No JavaScript](https://img.shields.io/badge/%D0%BA%D0%BE%D0%B4-%D0%B1%D0%B5%D0%B7%20JavaScript-a8006a)
![HTML, SCSS, React, PHP](https://img.shields.io/badge/%D0%BA%D0%BE%D0%B4-HTML%20%7C%20SCSS%20%7C%20React%20%7C%20PHP-353438)
![PNG, SVG, PDF](https://img.shields.io/badge/%D0%BA%D0%B0%D1%80%D1%82%D0%B8%D0%BD%D0%BA%D0%B8-PNG%20%7C%20SVG%20%7C%20PDF-353438)

</div>

[![Генератор: кроки ліворуч, roadmap праворуч](readme/generator-uk.png)](https://web-revizor.github.io/css-timeline-generator/uk/)

## Що він уміє

- Копіює HTML + CSS, React, PHP, лише CSS або SCSS з налаштуваннями у змінних і зберігає картинки PNG, SVG та PDF.
- Має окремі налаштування для комп'ютера, планшета й телефона. Розкладка зважає на ширину свого блока, тож працює і у вузькій колонці.
- Пропонує п'ять розкладок карток і три способи їх з'єднати. Лінія, заокруглення, іконки, крапки, розміри й кольори налаштовуються. Іконки стоять біля заголовка або посередині картки, кроки можна пронумерувати.
- Налаштовує і картку: відступи, кути, розмір тексту, тінь, звичайну або градієнтну рамку, кольори для світлої й темної теми.
- Назви кроків можуть бути посиланнями, а клас можна назвати по-своєму, тож кілька roadmap уживуться на одній сторінці.
- Скасовує і повертає кожну зміну.
- Зберігає роботу у вашому браузері. Перенести roadmap на інший пристрій або передати комусь можна посиланням чи файлом.
- Безкоштовний, без реєстрації, українською та англійською.

![Один roadmap на комп'ютері, планшеті й телефоні](readme/sizes.png)

## Стилі

Почніть з одного із семи стилів, змініть його та збережіть свій під власною назвою.

![Сім готових стилів: Рожевий, Індиго, Мінімальний, Ніч, Ліс, Корал, Фіалка](readme/styles.png)

## Який код ви отримаєте

Розмітка кожного кроку однакова, тож список можна вивести будь-яким циклом. У версіях для React і PHP цикл уже є.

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
    <!-- інші кроки -->
  </ol>
</div>
```

Лінія намальована псевдоелементами. Кольори, розміри й відступи зібрані в одному підписаному блоці CSS. Анімація при прокручуванні необов'язкова і теж зроблена на CSS. Де браузер її не підтримує, roadmap видно одразу.

Працює в актуальних Chrome, Edge, Firefox і Safari. Для container queries, subgrid і `light-dark()` потрібен браузер від середини 2024 року або новіший.

## Використання і відгуки

Згенерований код ваш, зокрема для комерційних проєктів. Посилання на генератор не потрібне.

У цьому репозиторії лежать зібрані сторінки. Про проблему чи ідею пишіть в [Issues](https://github.com/web-revizor/css-timeline-generator/issues).

Зробив [Web Revizor](https://www.web-revizor.dev/) разом із Claude.
