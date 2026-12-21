function e(e){let t=document.getElementById(e);if(!t)throw Error(`No element #${e}`);return t}function t(e,t=document){let n=t.querySelector(e);if(!n)throw Error(`No element ${e}`);return n}var n=(e,t=document)=>[...t.querySelectorAll(e)],r=(e,t)=>e.target.closest(t),i=matchMedia(`(prefers-reduced-motion: reduce)`),a=matchMedia(`(max-width: 48rem)`),o=`roadmap`,s=e=>/^[a-z][\w-]{0,39}$/i.test(e),c=(e,t)=>e.replace(/\broadmap\b/g,()=>t),l=String.raw`
  // Where the point should be, as a length of the path; -1 before the first step.
  function place(now) {
    const inside = scroller && scroller !== document.scrollingElement;
    const height = inside ? scroller.clientHeight : innerHeight;
    const top = steps[0].item.getBoundingClientRect().top - (inside ? scroller.getBoundingClientRect().top : 0);
    const first = marks[0].y * scale;
    const end = marks.at(-1).y * scale;
    const scrolled = scroller ? scroller.scrollTop : 0;
    const max = scroller ? scroller.scrollHeight - height : 0;
    let y = height * focus - top;
    if (max < least) {
      // Nothing to scroll: the point goes by itself once the first step is seen.
      if (!since && top + first < height) since = now;
      const part = since ? Math.min(1, (now - since) / (900 * steps.length)) : -1;
      if (part < 1) request();
      y = first + part * (end - first);
      over = part >= 1;
    } else {
      // Close to the top and the end of the page the point hurries, so it passes every step.
      const near = Math.min(max, height * 0.6);
      const early = Math.max(0, y - scrolled - first);
      const late = Math.max(0, end - (y + max - scrolled));
      y += late * Math.max(0, 1 - (max - scrolled) / near) - early * Math.max(0, 1 - scrolled / near);
      over = scrolled > max - least;
    }
    return y < first - 1 ? -1 : lengthAt(y / scale);
  }
`,u=String.raw`
  function place(now) {
    since ||= now;
    const part = Math.min(1, (now - since) / (700 * steps.length));
    if (part < 1) request();
    over = part >= 1;
    return lengthAt(marks[0].y + part * (marks.at(-1).y - marks[0].y));
  }
`,d=e=>String.raw`
  function place(now) {
    since ||= now;
    const at = Math.min(1, (now - since) / ${e}) * marks.at(-1).at;
    request();
    over = at >= marks[last].at;
    return Math.min(at, marks[last].at);
  }
`,f=(e,t,n=``)=>String.raw`// Leads a point along the timeline as the page is scrolled. Returns a function that removes it.
function roadmapPath(root) {
  const focus = 0.6; // height in the window where the point is: 0 is the top, 1 is the bottom
  const lag = ${e.smooth?`110`:`0`}; // how softly the point follows, in ms; 0 is exactly with the scroll
  const tail = 140; // length of the light behind the point, in px
  const least = 80; // a block or a page that scrolls by less counts as one without scroll, in px
  const untilNow = ${String(e.untilNow)}; // stop at the step with data-state="now"

  const draws = ${String(e.draw)}; // the line, icons and dots come only where the point has been

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (calm.matches || root.roadmapPath) return () => {};
  root.roadmapPath = true;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'roadmap-path');
  svg.setAttribute('aria-hidden', 'true');
  const draw = (name, type = 'path') => {
    const part = svg.appendChild(document.createElementNS(svg.namespaceURI, type));
    part.setAttribute('class', 'roadmap-path-' + name);
    return part;
  };
  let base, stubs, branches, done, light, point; // parts of the drawing

  let steps = [];
  const known = new WeakSet();
  let scroller; // what scrolls the steps; null in a window over the page that has no scroll
  let over = false; // there is nearly nothing more to scroll
  let marks = []; // for every step: its height, its length on the path and that of its dot
  let last = 0; // where the point stops
  let home; // box of the first step: all coordinates start there
  let scale = 1; // zoom of the page around
  let shown = null;
  let drawn = 0; // length of the line that is seen; it does not go back
  let frame = 0;
  let before = 0;
  let since = 0;
  let dashes; // [dash, gap] of the whole path one by one, unless the line is solid

  // Takes the steps of the list, at the start and whenever the page adds or removes some.
  function read() {
    const list = root.querySelector('ol');
    const found = [...(list ? list.children : [])].map((item) => ({
      item, icon: item.querySelector('.roadmap-icon'), dot: item.querySelector('.roadmap-dot'), card: item.querySelector('article'),
    })).filter(({ card }) => card);
    if (found.length === steps.length && found.every((step, index) => Object.keys(step).every((name) => step[name] === steps[index][name]))) return;
    steps = found;
    sizes.disconnect();
    marks = [];
    // A copied step or page brings the traces of the one it was made from.
    steps.forEach(({ item }) => { if (!known.has(item)) clean(item); known.add(item); });
    root.querySelectorAll('.roadmap-path').forEach((part) => part.remove());
    if (steps.length < 2) {
      root.classList.remove('roadmap-live');
      return;
    }

    svg.replaceChildren();
    base = draw('base');
    stubs = steps.map(() => draw('stub'));
    branches = steps.map(() => draw('branch'));
    done = draw('done');
    light = draw('light');
    point = draw('point', 'circle');
    point.setAttribute('r', 6);
    // Behind the first card; there it has the colors and sizes of the list.
    steps[0].item.prepend(svg);
    // After a new element Safari mixes up the rows of its step until the whole list is laid out again.
    list.style.display = 'block';
    void list.offsetHeight;
    list.style.display = '';
    [root, ...steps.map(({ card }) => card)].forEach((part) => sizes.observe(part));
    measure();
  }

  function clean(item) {
    item.classList.remove('roadmap-reached', 'roadmap-current', 'roadmap-passed', 'roadmap-seen', 'roadmap-drawn', 'roadmap-joined');
  }

  function findScroller() {
    for (let part = root; part && part !== document.body && part !== document.documentElement; part = part.parentElement) {
      const { overflowY, position } = getComputedStyle(part);
      // A block that only hides what sticks out sideways has auto here too.
      if (/auto|scroll/.test(overflowY) && part.scrollHeight - part.clientHeight >= least) return part;
      if (position === 'fixed') return null;
    }
    return document.scrollingElement;
  }

  function snap(value, side) {
    const start = home[side];
    return (Math.round((start + value * scale) * devicePixelRatio) / devicePixelRatio - start) / scale;
  }

  // The line of a ::before or ::after: its ends from top to bottom, and the corner between them.
  function readLine(part, pseudo, left, top) {
    const style = getComputedStyle(part, pseudo);
    if (style.display === 'none' || !/^["']/.test(style.content)) return null;
    const px = (name) => parseFloat(style[name]) || 0;
    const [l, r, t, b] = ['Left', 'Right', 'Top', 'Bottom'].map((side) => px('border' + side + 'Width'));
    if (!(l || r || t || b) || (!l && !r && !px('width'))) return null;
    // The size of a content box is without its borders.
    left += px('marginLeft'); // a half of the line may stand on it
    const [across, down] = style.boxSizing === 'content-box' ? [l + r, t + b] : [0, 0];
    // On whole pixels, as the browser draws borders.
    const x = snap(left + px('left'), 'left');
    const y = snap(top + px('top'), 'top');
    const width = snap(left + px('left') + px('width') + across, 'left') - x;
    const height = snap(top + px('top') + px('height') + down, 'top') - y;
    const column = l ? x + l / 2 : x + width - r / 2;
    const row = t ? y + t / 2 : y + height - b / 2;
    const far = l ? x + width : x;
    if (!l && !r) return { start: { x, y: row }, end: { x: x + width, y: row } };
    if (!t && !b) return { start: { x: column, y }, end: { x: column, y: y + height } };
    const radius = Math.min(px('border' + (t ? 'Top' : 'Bottom') + (l ? 'Left' : 'Right') + 'Radius'), width, height) - (l || r) / 2;
    const ends = [{ x: far, y: row }, { x: column, y: t ? y + height : y }];
    if (!t) ends.reverse();
    return { start: ends[0], corner: { x: column, y: row }, radius: Math.max(0, radius), end: ends[1] };
  }

  function measure() {
    // Hidden for now: measured when it is shown.
    if (!root.offsetWidth || steps.length < 2) return;
    scroller = findScroller();
    home = steps[0].item.getBoundingClientRect();
    scale = home.width / parseFloat(getComputedStyle(steps[0].item).width) || 1;
    const places = steps.map(({ item, icon, dot, card }) => {
      const box = item.getBoundingClientRect();
      const [left, top] = [(box.left - home.left) / scale, (box.top - home.top) / scale];
      const lines = ['::before', '::after'].map((pseudo) => readLine(item, pseudo, left, top));
      // Lifted cards count from the place where they will stand.
      const at = card.getBoundingClientRect();
      const [dx = 0, dy = 0] = (getComputedStyle(card).translate.match(/-?[\d.]+(?=px)/g) || []).map(Number);
      const from = { x: (at.left - home.left) / scale - dx, y: (at.top - home.top) / scale - dy };
      const centre = (part) => part && part.offsetWidth ? { x: left + part.offsetLeft + part.offsetWidth / 2, y: top + part.offsetTop + part.offsetHeight / 2 } : null;
      return {
        top: from.y, bottom: from.y + at.height / scale, icon: centre(icon), dot: centre(dot),
        out: lines[0], back: lines[1], branch: readLine(card, '::before', from.x + card.clientLeft, from.y + card.clientTop),
      };
    });
    // With centred icons in lists ::after comes to its step, otherwise it goes on from ::before.
    const comes = places[0].back === null;
    const pieces = places.slice(0, -1).map(({ out, back }, index) => [out, comes ? places[index + 1].back : back].filter(Boolean));
    if (pieces.some((lines) => !lines.length)) {
      // Another style took the line away: the usual roadmap is better than none.
      marks = [];
      root.classList.remove('roadmap-live');
      return;
    }
    // ::after starts where ::before ends; Safari tells another height for it in a grid row.
    if (!comes) pieces.forEach(([out, back]) => {
      if (!back) return;
      const off = back.start.y - out.end.y;
      [back.start, back.corner, back.end].forEach((point) => { if (point) point.y -= off; });
    });

    // Halves of neighbouring steps overlap a little, the path goes down only.
    if (comes) pieces.forEach(([out, back]) => { if (back) out.end.y = Math.min(out.end.y, back.start.y); });
    // So do straight lines without icons: they cover the corners at the cards.
    pieces.slice(1).forEach(([next], index) => {
      const line = pieces[index].at(-1);
      if (!line.corner && !next.corner) line.end.y = Math.min(line.end.y, next.start.y);
    });

    // Both halves of the main line stand on one column, whatever the rounding.
    pieces.forEach(([out, back]) => {
      if (!back || !back.corner || Math.abs(back.corner.x - back.start.x) > 1 || Math.abs(back.start.x - out.end.x) > 2) return;
      back.start.x = back.corner.x = out.end.x;
    });
    // The second half goes on from the end of the first one, not a little back: dashes would double there.
    pieces.forEach(([out, back]) => {
      if (!back) return;
      if (back.corner && Math.abs(back.corner.y - back.start.y) < 1) back.corner.y = out.end.y;
      back.start = { ...out.end };
    });

    // A line that goes on from the icon to the card: the path turns at the icon, the rest is a branch.
    const rest = places.map(({ branch }) => (branch ? 'M' + branch.start.x + ' ' + branch.start.y + 'H' + branch.end.x : ''));
    pieces.forEach((lines, index) => lines.forEach((line) => ['start', 'end'].forEach((side) => {
      const step = side === 'start' ? index : index + 1;
      const { icon } = places[step];
      const { corner, [side]: end } = line;
      if (!icon || !corner || Math.abs(end.y - corner.y) > 1 || Math.abs(end.y - icon.y) > 2 || (end.x - icon.x) * (corner.x - icon.x) >= 0) return;
      rest[step] = 'M' + icon.x + ' ' + end.y + 'H' + end.x;
      line[side] = { x: icon.x, y: end.y };
    })));

    const length = (d) => { done.setAttribute('d', d); return done.getTotalLength(); };
    const to = ({ x, y }) => 'L' + x + ' ' + y;
    const from = places[0].icon || pieces[0][0].start;
    let d = 'M' + from.x + ' ' + from.y;
    marks = [{ y: from.y >= places[0].bottom - 1 ? places[0].top : from.y, at: 0 }];
    pieces.forEach((lines, index) => {
      lines.forEach(({ start, corner, radius, end }, half) => {
        d += to(start);
        if (corner && radius) {
          const near = (point) => {
            const away = Math.hypot(point.x - corner.x, point.y - corner.y);
            const part = Math.min(radius, away) / (away || 1);
            return { x: corner.x + (point.x - corner.x) * part, y: corner.y + (point.y - corner.y) * part };
          };
          const turn = (corner.x - start.x) * (end.y - corner.y) - (corner.y - start.y) * (end.x - corner.x) > 0 ? 1 : 0;
          const next = near(end);
          d += to(near(start)) + 'A' + radius + ' ' + radius + ' 0 0 ' + turn + ' ' + next.x + ' ' + next.y;
        } else if (corner) d += to(corner);
        d += to(end);
        const { dot } = places[index];
        if (!half) marks[index].dot = length(d) - (lines.length > 1 || !dot ? 0 : end.y - dot.y);
      });
      const end = places[index + 1].icon || lines.at(-1).end;
      d += to(end);
      marks.push({ y: end.y, at: length(d) });
    });
    done.setAttribute('d', d);
    light.setAttribute('d', d);
    base.setAttribute('d', d);
    [stubs, branches].forEach((parts) => parts.forEach((part, index) => part.setAttribute('d', rest[index] || 'M0 0')));
    // The dashes of the line, the same for its lit part.
    const style = getComputedStyle(steps[0].item, '::before');
    const width = parseFloat(style.borderLeftWidth) || parseFloat(style.borderRightWidth) || 2;
    svg.dataset.stroke = style.borderLeftStyle;
    const [dash, gap] = { dashed: [width * 3, width * 2], dotted: [0, width * 2] }[style.borderLeftStyle] || [];
    [...stubs, ...branches].forEach((part) => { part.style.strokeDasharray = gap ? dash + ' ' + gap : ''; });
    // Every step has the middle of a dash. So the dashes lie on each other where the path comes to an icon and goes back.
    dashes = gap && marks.slice(1).flatMap(({ at }, index) => {
      const way = at - marks[index].at;
      const count = Math.max(1, Math.round(way / (dash + gap)));
      return Array.from({ length: count }, (_, place) => [index || place ? dash : dash / 2, Math.max(0, way / count - dash)]);
    }).concat([[dash, 0]]);
    base.style.strokeDasharray = dashes ? dashes.flat().join(' ') : '';

    const current = steps.findLastIndex(({ item }) => item.dataset.state);
    last = untilNow && current >= 0 ? current : steps.length - 1;
    shown = null;
    root.classList.add('roadmap-live');
    // The lengths are new, the steps already seen stay.
    drawn = Math.max(0, ...marks.map(({ at }, index) => (steps[index].item.classList.contains('roadmap-drawn') ? at : 0)));
    request();
  }

  // Between two steps the point goes evenly, so it is at an icon exactly when the icon is at the height of focus.
  function lengthAt(y) {
    const index = Math.min(steps.length - 2, Math.max(0, marks.findLastIndex((mark) => mark.y <= y)));
    const [a, b] = [marks[index], marks[index + 1]];
    const part = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1)));
    return Math.min(a.at + (b.at - a.at) * part, marks[last].at);
  }
${t}
  function render(now) {
    frame = 0;
    if (!marks.length || !root.offsetWidth) return;
    const wanted = place(now);
    const goal = Math.max(wanted, 0);
    const passed = Math.min(now - before, 50); // in ms; without the point the line goes 1 px in 1 ms
    if (shown === null || !lag) shown = goal;
    else shown += (goal - shown) * (1 - Math.exp(-passed / lag));
    if (Math.abs(goal - shown) < 0.3) shown = goal;
    else request();
    before = now;

    const total = marks.at(-1).at + 1;
    const fill = (part, length) => {
      const whole = [];
      let rest = length;
      for (const [dash, gap] of dashes || []) {
        if (rest < dash + gap) {
          rest = Math.min(rest, dash);
          break;
        }
        whole.push(dash, gap);
        rest -= dash + gap;
      }
      part.style.strokeDasharray = [...whole, rest, total].join(' ');
    };
    fill(done, shown);
    const length = Math.min(tail, shown);
    light.style.strokeDasharray = '0 ' + (shown - length) + ' ' + length + ' ' + total;
    const { x, y } = done.getPointAtLength(shown);
    point.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    svg.classList.toggle('roadmap-on', wanted >= 0);

    const reached = wanted < 0 ? -1 : marks.findLastIndex(({ at }, index) => shown >= at - (steps[index].icon?.offsetWidth || 8) / 2);
    // The steps after the last stop come with the scroll, at its end all of them, and the line goes on to them.
    const onScreen = (index) => index > last && wanted >= 0 && shown >= marks[last].at - 1 && (over || steps[index].item.getBoundingClientRect().top < innerHeight * 0.75);
    if (draws) {
      const aim = marks.reduce((far, { at }, index) => (onScreen(index) ? at : far), 0);
      drawn = Math.max(drawn, shown);
      if (aim > drawn + 0.3) {
        drawn = Math.min(aim, drawn + passed${n});
        request();
      }
      fill(base, drawn);
    }
    steps.forEach(({ item }, index) => {
      const { at, dot } = marks[index];
      const edge = at - (steps[index].icon?.offsetWidth || 8) / 2;
      const half = index ? (at - marks[index - 1].at) / 2 : 0;
      item.classList.toggle('roadmap-reached', index <= reached);
      item.classList.toggle('roadmap-current', index === reached);
      item.classList.toggle('roadmap-passed', wanted >= 0 && shown >= dot);
      branches[index].classList.toggle('roadmap-reached', index <= reached);
      // What has come stays. A card comes together with its icon, or a little earlier when the icon is always there.
      if (draws && wanted >= 0 && drawn >= edge) {
        item.classList.add('roadmap-drawn', 'roadmap-seen');
        stubs[index].classList.add('roadmap-drawn');
      }
      if (draws && drawn > dot) item.classList.add('roadmap-joined');
      if (!draws && (wanted >= 0 && shown >= at - half || onScreen(index))) item.classList.add('roadmap-seen');
    });
  }
  function request() { frame ||= requestAnimationFrame(render); }
  function onScroll({ target }) {
    const part = target === document ? document.scrollingElement : target;
    // A block around got more inside and scrolls now.
    if (part !== scroller && part.contains?.(root)) scroller = findScroller();
    request();
  }

  function stop() {
    removeEventListener('scroll', onScroll, true);
    removeEventListener('resize', request);
    calm.removeEventListener('change', stop);
    changes.disconnect();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    svg.remove();
    root.classList.remove('roadmap-live');
    steps.forEach(({ item }) => clean(item));
    delete root.roadmapPath;
  }
  const sizes = new ResizeObserver(measure);
  const changes = new MutationObserver(read);
  changes.observe(root, { childList: true, subtree: true });
  addEventListener('scroll', onScroll, { capture: true, passive: true });
  addEventListener('resize', request);
  calm.addEventListener('change', stop);
  read();
  return stop;
}`,p=(e,t)=>c(f(e,l),t),m=(e,t)=>`{
${f(e,u)}
window.stopRoadmapPath = roadmapPath(document.querySelector('${t}'));
}`,h=(e,t,n)=>`${f(e,d(n),` * marks.at(-1).at / ${String(n)}`)}
roadmapPath(document.querySelector('.${t}'));`,g=String.raw`// Shows the steps as they come on the screen where CSS alone cannot. Returns a function that removes it.
function roadmapSteps(root) {
  if (CSS.supports('animation-timeline: view()') || !window.IntersectionObserver || root.roadmapSteps) return () => {};
  root.roadmapSteps = true;
  const steps = () => [...(root.querySelector('ol')?.children || [])];
  const watcher = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    target.classList.add('roadmap-seen');
    watcher.unobserve(target);
  }));
  // The page can add steps later.
  const watch = () => steps().forEach((step) => step.classList.contains('roadmap-seen') || watcher.observe(step));
  const changes = new MutationObserver(watch);
  changes.observe(root, { childList: true, subtree: true });
  root.classList.add('roadmap-live');
  watch();
  return () => {
    changes.disconnect();
    watcher.disconnect();
    root.classList.remove('roadmap-live');
    steps().forEach((step) => step.classList.remove('roadmap-seen'));
    delete root.roadmapSteps;
  };
}`,_=e=>c(g,e);function v({path:e,animate:t,animateScript:n,className:r}){return e?{name:`roadmapPath`,file:`path`,code:p(e,r)}:t&&n?{name:`roadmapSteps`,file:`steps`,code:_(r)}:null}function y(e){let t=v(e);return t?`${t.code}
document.querySelectorAll('.${e.className}').forEach((root) => ${t.name}(root));
`:``}var ee=({layout:e})=>e===`tight`||e===`sides`,b={gap:{min:0,max:160,step:4,value:24},"card-space":{min:-96,max:96,step:4,value:0},thickness:{min:1,max:8,step:1,value:1,thin:!0},radius:{min:0,max:64,step:1,value:14},"icon-size":{min:24,max:96,step:4,value:40},"dot-size":{min:4,max:24,step:1,value:5},"card-radius":{min:0,max:48,step:1,value:12},"card-padding":{min:0,max:64,step:2,value:18},"text-size":{min:10,max:24,step:1,value:16},shadow:{min:0,max:64,step:4,value:0},"border-width":{min:0,max:8,step:1,value:1,thin:!0},"stripe-size":{min:2,max:24,step:1,value:6,thin:!0},"ground-radius":{min:0,max:48,step:1,value:16},"ground-space":{min:0,max:96,step:4,value:24},"icon-border":{min:0,max:8,step:.5,value:1.5,thin:!0},"icon-corner":{min:0,max:48,step:1,value:12},"number-size":{min:12,max:64,step:2,value:28},"date-space":{min:0,max:48,step:1,value:4},"text-space":{min:0,max:48,step:1,value:4},"icon-space":{min:0,max:96,step:2,value:e=>e.layout===`cards`?Math.max(0,Number(e[`card-padding`])-2):e.line===`flow`?24:ee(e)?12:4},"card-padding-x":{min:0,max:96,step:2,value:e=>Number(e[`card-padding`])+2},"title-size":{min:10,max:48,step:1,value:e=>Number(e[`text-size`])*1.125},"date-size":{min:8,max:32,step:1,value:e=>Number(e[`text-size`])*.875},"shadow-y":{min:0,max:48,step:1,value:e=>Number(e.shadow)/3},"glyph-size":{min:8,max:72,step:1,value:e=>Number(e[`icon-size`])*.55}},te=Object.keys(b),x=e=>e in b,ne=e=>x(e)&&typeof b[e].value==`function`,re=(e,t)=>Number(e.toFixed(t)),S=e=>`${re(e/16,4)}rem`;function ie(e,t){let{value:n}=b[t];return typeof n==`number`?n:re(n(e),4)}var ae=(e,t)=>Number(e[t])!==ie(e,t),oe=e=>e.replace(/(?<![\w.])(\d*\.?\d+)rem\b/g,(e,t)=>`${re(Number(t)*16,3)}px`),se=(e,t)=>b[e].thin?`px`:t;function ce(e,t,n){let r=Number(t);return`${e===`card-space`&&r>0?`+`:``}${se(e,n)===`rem`?S(r):`${re(r,3)}px`}`}function le(e,t,n){let r=/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(rem|px)?$/i.exec(t.trim().replace(`,`,`.`).replace(`−`,`-`));if(!r)return null;let i=r[2]?r[2].toLowerCase():se(e,n),a=Number(r[1])*(i===`rem`?16:1);return String(re(Math.min(b[e].max,Math.max(b[e].min,a)),4))}var ue=(e,t)=>(typeof t==`string`||typeof t==`number`)&&/^-?\d{1,3}(\.\d{1,4})?$/.test(String(t))&&Number(t)>=b[e].min&&Number(t)<=b[e].max,C=[`desktop`,`tablet`,`phone`],de=[`layout`,`line`,`branch`,`stroke`,`show-icon`,`shape`,`align`,`show-dot`,...te],fe=e=>e<600?`phone`:e<960?`tablet`:`desktop`,pe=e=>e===`tight`||e===`sides`,me=e=>e.align===`center`&&e[`show-icon`]&&e.layout!==`cards`;function he(e,t){let n=C.slice(0,C.indexOf(t)+1).map(t=>e[t]),r=Object.assign({},...n);return t===`phone`&&pe(r.layout)&&(r.layout=`left`),r.line===`flow`&&!r[`show-icon`]&&(r.line=`side`),r.line===`spine`&&r[`show-icon`]&&!pe(r.layout)&&(r.line=`flow`),me(r)||(r.align=`top`),function(e){let t={...e};te.forEach(n=>{e[n]=String(t[n]??ie(e,n))})}(r),r[`card-space`]=String(Math.max(_e(r),Number(r[`card-space`]))),r}var ge=({layout:e,line:t})=>e===`cards`||t===`spine`?`straight`:t===`side`?`side`:pe(e)?`flow`:`straight`;function _e(e){if(!e[`show-icon`])return-16;let t=pe(e.layout);return ge(e)===`straight`?-(Number(e[`icon-size`])/2+(t?36:0)):t&&e.line===`side`?-20:t?-8:-12}var et={"desktop tablet":[`Desktop and tablet`,`(width >= 37.5rem)`],desktop:[`Desktop`,`(width >= 60rem)`],"desktop phone":[`Desktop and phone`,`(width >= 60rem) or (width < 37.5rem)`],tablet:[`Tablet`,`(37.5rem <= width < 60rem)`],"tablet phone":[`Tablet and phone`,`(width < 60rem)`],phone:[`Phone`,`(width < 37.5rem)`]},tt=C.join(` `);function nt(e){let t=new Map;e.forEach((e,n)=>{e.forEach(e=>{let r=JSON.stringify(e),i=t.get(r)??{item:e,devices:[]};i.devices.push(C[n]),t.set(r,i)})});let n={};return t.forEach(({item:e,devices:t})=>{(n[t.join(` `)]??=[]).push(e)}),n}var rt=({appear:e,animate:t,path:n})=>e===`sides`&&(t||n?.appear===!0),it=({appear:e},t)=>({below:`0 ${t}`,above:`0 -${t}`,sides:`calc(var(--side) * var(--way) * ${t})`,still:``})[e],at=e=>[`odd`,`even`].map(t=>{let n=e===`left`?1:e===`right`||t===`odd`?-1:1;return[`.roadmap li:nth-child(${t})`,[`--side: ${n}`]]}),ot=e=>`/* Cards come from their sides */${e?``:`
@media screen {
  .roadmap {
    contain: layout;
  }
}`}
.roadmap ol {
  --way: 1;${e?`
  overflow-x: clip;`:``}
}
.roadmap ol:dir(rtl) {
  --way: -1;
}`,st=(e,t)=>{let n=[e.icon&&`.roadmap .roadmap-icon`,e.dot&&`.roadmap .roadmap-dot`].filter(Boolean),r=it(e,`3rem`),i=[` article`,...n.map(e=>String(e).slice(8)),`::before`,t&&`::after`].filter(Boolean).map(String);return`/* Reveal on scroll; static on paper and where the browser does not support it */
@media screen and (prefers-reduced-motion: no-preference) {${e.icon?`
  .roadmap [data-state="now"] .roadmap-icon::after {
    content: "";
    position: absolute;
    inset: -1.5px;
    border-radius: inherit;
    animation: roadmap-pulse 2s ease-out infinite;
  }`:``}
  @supports (animation-timeline: view()) {
    .roadmap li {
      view-timeline: --roadmap-step;
    }
    ${[`.roadmap article`,...n,`.roadmap li::before`,t&&`.roadmap li::after`].filter(Boolean).join(`,
    `)} {
      animation: roadmap-line linear both;
      animation-timeline: --roadmap-step;
      animation-range: entry 50% entry 100%;
    }
    .roadmap article {
      animation-name: roadmap-card;
      animation-range: entry 0% entry 90%;
    }${n.length?`
    ${n.join(`,
    `)} {
      animation-name: roadmap-pop;
      animation-range: entry 20% entry 80%;
    }`:``}
  }${e.animateScript?`
  /* Other browsers: the script adds the classes roadmap-live and roadmap-seen */
  @supports not (animation-timeline: view()) {
    ${i.map(e=>`.roadmap.roadmap-live li:not(.roadmap-seen)${e}`).join(`,
    `)} {
      opacity: 0;
    }
    ${i.map(e=>`.roadmap.roadmap-live .roadmap-seen${e}`).join(`,
    `)} {
      animation: roadmap-line .6s ease-out both;
    }
    .roadmap.roadmap-live .roadmap-seen article {
      animation-name: roadmap-card;
    }${n.length?`
    ${n.map(e=>`.roadmap.roadmap-live .roadmap-seen ${String(e).slice(9)}`).join(`,
    `)} {
      animation-name: roadmap-pop;
    }`:``}
  }`:``}
}
@keyframes roadmap-card {
  from { opacity: 0;${r&&` translate: ${r};`} }
}
@keyframes roadmap-line {
  from { clip-path: inset(0 0 100%); }
  to { clip-path: inset(0); }
}${n.length?`
@keyframes roadmap-pop {
  from { transform: scale(0); }
}`:``}${e.icon?`
@keyframes roadmap-pulse {
  from { box-shadow: 0 0 0 0 var(--accent); }
  to { box-shadow: 0 0 0 .75rem transparent; }
}`:``}`};function ct({card:e,accentIcons:t,numbers:n}){return[e.date===`pill`&&{part:`small`,planned:[`background: var(--line-color)`,`color: var(--text)`],started:[`background: var(--accent)`,`color: var(--card-bg)`]},e.stripe!==`none`&&!t&&{part:`article::after`,planned:[`border-color: var(--line-color)`],started:[`border-color: var(--accent)`]},n===`card`&&!t&&{part:`.roadmap-number`,planned:[`color: color-mix(in srgb, var(--accent) 45%, var(--card-bg))`],started:[`color: var(--accent)`]},e.mark===`glow`&&{part:`h3`,planned:[`color: inherit`],started:[`color: var(--accent)`]}].filter(e=>e!==!1)}var w=(e,t)=>`${e} {
${t.map(e=>`  ${e};
`).join(``)}}`,lt=`:is([data-state="done"], [data-state="now"])`,ut=e=>[...ct(e).flatMap(({part:e,planned:t,started:n})=>[w(`.roadmap ${e}`,t),w(`.roadmap ${lt} ${e}`,n)]),e.card.mark===`glow`&&w(`.roadmap ${lt} article`,[`border-color: var(--accent)`,`filter: drop-shadow(0 0 1rem color-mix(in srgb, var(--accent) 30%, transparent))`]),e.card.mark===`title`&&w(`.roadmap [data-state="now"] h3`,[`color: var(--accent)`]),e.icon&&e.card[`icon-fill`]===`started`&&w(`.roadmap ${lt} .roadmap-icon`,[`background: var(--accent)`,`color: var(--card-bg)`]),e.icon&&e.card[`icon-fill`]===`all`&&w(`.roadmap li .roadmap-icon`,[`border-color: var(--accent)`,`background: var(--accent)`,`color: var(--card-bg)`])].filter(Boolean).join(`
`),dt=e=>[...ct(e).flatMap(({part:e,planned:t,started:n})=>[w(`.roadmap.roadmap-live li ${e}`,[...t,`transition: background .3s, color .3s, border-color .3s`]),w(`.roadmap.roadmap-live li.roadmap-reached ${e}`,n)]),e.card.mark===`title`&&`${w(`.roadmap.roadmap-live li h3`,[`color: inherit`,`transition: color .3s`])}
${w(`.roadmap.roadmap-live li.roadmap-current h3`,[`color: var(--accent)`])}`].filter(Boolean).join(`
`);function ft(e,t,{halves:n,branch:r}){let i=it(e,`2rem`),a=e=>`color-mix(in srgb, var(--accent) ${e}, transparent)`,o=e.card.palette===`turns`?`var(--passed)`:`var(--accent)`,s=e.card[`icon-fill`]!==`none`,c=e.card.mark===`glow`,[l,...u]=[`/* Path led by the scroll: its script adds the classes roadmap-live, roadmap-reached, roadmap-current, roadmap-passed, roadmap-seen, roadmap-drawn and roadmap-joined */`,`.roadmap-path {
  position: absolute;
  z-index: -1;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  overflow: visible;
  pointer-events: none;
}
.roadmap-path path {
  fill: none;
  stroke: var(--line-color);
  stroke-width: var(--line);
}
.roadmap-path[data-stroke="dotted"] path {
  stroke-linecap: round;
}
.roadmap-path .roadmap-path-done,
.roadmap-path .roadmap-path-branch,
.roadmap-path .roadmap-path-light,
.roadmap-path .roadmap-path-point {
  opacity: 0;
}
${[`li::before`,n&&`li::after`,r&&`article::before`].filter(Boolean).map(e=>`.roadmap.roadmap-live ${String(e)}`).join(`,
`)} {
  visibility: hidden;
}`,t.line&&`.roadmap-path .roadmap-path-done,
.roadmap-path .roadmap-path-branch {
  stroke: ${o};
}
.roadmap-path .roadmap-path-branch {
  transition: opacity .3s;
}
.roadmap-path.roadmap-on .roadmap-path-done,
.roadmap-path .roadmap-path-branch.roadmap-reached {
  opacity: 1;
}`,t.point&&`.roadmap-path.roadmap-on .roadmap-path-point {
  opacity: 1;
  fill: ${o};
  filter: drop-shadow(0 0 4px ${o}) drop-shadow(0 0 12px ${o});
}
.roadmap-path.roadmap-on .roadmap-path-light {
  opacity: .55;
  stroke: ${o};
  stroke-width: calc(var(--line) + 4px);
  stroke-linecap: butt;
  filter: blur(4px);
}`,e.dot&&`.roadmap.roadmap-live li .roadmap-dot {
  border-color: var(--line-color);
  background: var(--card-bg);
  transition: border-color .25s, background .25s, opacity .3s;
}
.roadmap.roadmap-live li.roadmap-passed .roadmap-dot {
  border-color: var(--accent);
  background: var(--accent);
}`,(t.icons||s||t.draw)&&e.icon&&`.roadmap.roadmap-live li .roadmap-icon {
  transition: border-color .3s, color .3s, background .4s, box-shadow .4s, opacity .3s, scale .4s cubic-bezier(.2, .7, .3, 1);
}`,(t.icons||s)&&e.icon&&`.roadmap.roadmap-live li .roadmap-icon {
  border-color: var(--line-color);${s?`
  background: var(--card-bg);`:``}
  color: var(--muted);
}
.roadmap.roadmap-live li.roadmap-reached .roadmap-icon {
  border-color: var(--accent);${s?`
  background: var(--accent);`:``}
  color: var(${s?`--card-bg`:`--accent`});
}`,t.icons&&e.icon&&`.roadmap.roadmap-live li.${t.iconsStay?`roadmap-reached`:`roadmap-current`} .roadmap-icon {${s?``:`
  background: color-mix(in srgb, var(--accent) 18%, var(--card-bg));`}
  box-shadow: 0 0 0 .3rem ${a(`18%`)}, 0 0 1.5rem ${a(`55%`)};
}`,t.draw&&`.roadmap-path-stub {
  opacity: 0;
  transition: opacity .3s;
}
.roadmap-path-stub.roadmap-drawn {
  opacity: 1;
}`,t.draw&&e.icon&&`.roadmap.roadmap-live li:not(.roadmap-drawn) .roadmap-icon {
  opacity: 0;
  scale: .6;
  transition: none;
}`,t.draw&&e.dot&&`.roadmap.roadmap-live li:not(.roadmap-joined) .roadmap-dot {
  opacity: 0;
  transition: none;
}`,(t.cards||c||t.appear)&&`.roadmap.roadmap-live article {
  transition: border-color .4s, filter .4s, opacity .6s, translate .6s cubic-bezier(.2, .7, .3, 1);
}`,(t.cards||c)&&`.roadmap.roadmap-live li article {
  border-color: var(--card-border);${c?`
  filter: none;`:``}
}
.roadmap.roadmap-live li.${t.cardsStay||c?`roadmap-reached`:`roadmap-current`} article {
  border-color: var(--accent);
  filter: drop-shadow(0 0 1rem color-mix(in srgb, var(--accent) 30%, transparent));
}`,dt(e),t.appear&&`.roadmap.roadmap-live li:not(.roadmap-seen) article {
  opacity: 0;${i&&`
  translate: ${i};`}
  transition: none;
}`].filter(Boolean);return`${l}
@media screen {
${u.join(`
`).replace(/^(?=.)/gm,`  `)}
}
@media print {
  .roadmap-path {
    display: none;
  }
}`}var pt=12;function mt(e,t){let{layout:n}=e,r=e[`show-icon`],i=ge(e),a=pe(n),o=n===`cards`,s=n===`tight`,c=!o&&i!==`side`&&(e.branch||!r),l=i!==`straight`,u=t.devices.some(e=>ae(e,`border-width`)),d=u?`calc(100% + max(var(--border) - 2px, 0px))`:`100%`,f=e.align===`center`,p=f&&!o&&!s,m=e.stroke!==`solid`&&!t.path,h=e=>m?` + ${1+e} * var(--line)`:``,g=e=>h(e).replace(`+`,`-`),_=[],v=(e,...t)=>{let n=t.filter(e=>e!==!1);n.length&&_.push([e,n])},y=e=>e===`start`?`end`:`start`;if(v(`.roadmap ol`,s&&`grid-template-columns: repeat(2, minmax(0, 1fr))`,s&&`grid-auto-rows: ${f?`1fr`:`minmax(5rem, auto)`}`,o&&r&&`padding-top: calc(var(--icon) / 2${t.card.ground===`none`?``:` + var(--ground-space)`})`),v(`.roadmap li`,s&&`grid-row: span 2`,s&&`grid-template-rows: subgrid`,n===`sides`&&`width: 50%`,`--middle: ${o?`calc(100% + var(--gap) / 2${r?` - var(--icon) / 4`:``})`:p?`calc(100% + var(--gap) / 2)`:f?`calc(75% + var(--gap) / 4)`:`calc(50% + var(--gap) / 2 + var(--icon-y))`}`,i===`side`&&r&&`--bend: min(var(--radius), var(--to-icon) - var(--icon) / 2)`),o&&r&&v(`.roadmap article`,`padding-top: calc(var(--icon) / 2 + ${S(Number(e[`icon-space`]))})`),o)v(`.roadmap li::before`,`top: 100%`,`inset-inline-start: calc(50% - var(--line) / 2)`,`height: var(--gap)`,`border-inline-start-width: var(--line)`);else if(p&&i===`straight`)v(`.roadmap li::before`,`top: var(--icon-y)`,`height: calc(100% - var(--icon-y) + (var(--gap) + var(--line)) / 2)`,`border-inline-start-width: var(--line)`),v(`.roadmap li::after`,`top: calc(var(--gap) / -2${h(.5)})`,`height: calc(var(--icon-y) + var(--gap) / 2${g(.5)})`,`border-inline-start-width: var(--line)`);else if(i===`straight`){let[e,t]=r?[`var(--icon-y)`,``]:[`calc(var(--icon-y) - var(--line) / 2)`,` + var(--line)`];v(`.roadmap li::before`,`top: ${e}`,`height: ${f?`calc(50% + var(--gap) / 2${t})`:`calc(100% + var(--gap)${t})`}`,`border-inline-start-width: var(--line)`)}else if(v(`.roadmap li::before, .roadmap li::after`,`box-sizing: content-box`),i===`flow`)v(`.roadmap li::before`,`top: calc(var(--icon-y) + var(--icon) / 2)`,`height: ${p?`calc(100% - var(--icon-y) + (var(--gap) - var(--icon) - var(--line)) / 2)`:f?`calc(25% + var(--gap) / 4 - (var(--icon) + var(--line)) / 2)`:`calc(50% + (var(--gap) - var(--icon) - var(--line)) / 2)`}`,`border-bottom-width: var(--line)`),v(`.roadmap li::after`,`top: ${p?`calc((var(--gap) + var(--line)) / -2)`:`calc(var(--middle) - var(--line) / 2)`}`,`bottom: ${p?`calc(100% - var(--icon-y) + var(--icon) / 2)`:f?`calc((var(--icon) - var(--gap)) / 2)`:`calc(var(--icon) / 2 - var(--gap) - var(--icon-y))`}`,`border-top-width: var(--line)`);else{v(`.roadmap li::before`,`top: calc(var(--icon-y) - var(--line) / 2)`,`bottom: ${p?`calc((var(--gap) + var(--line)) / -2)`:`calc(100% - var(--middle))`}`,`border-top-width: var(--line)`);let e=p?`var(--icon-y) + (var(--gap) - var(--line)) / 2`:f?`25% + var(--gap) / 4 - var(--line) / 2`:`50% + (var(--gap) - var(--line)) / 2`;v(`.roadmap li::after`,`top: ${p?`calc(var(--gap) / -2${h(.5)})`:m?`calc(var(--middle)${h(0)})`:`var(--middle)`}`,`height: calc(${e}${g(p?.5:0)})`,`border-bottom-width: var(--line)`)}let ee=`var(${e.branch||!r?`--to-card`:`--to-icon`})`,b=i===`side`&&r?`var(--bend)`:`var(--radius)`,te=(e,n)=>{let{stripe:r}=t.card;r!==`none`&&v(`${e} article::after`,`border-inline-${r===`near`?n:y(n)}-width: var(--stripe)`)};if(a)[[`odd`,`end`],[`even`,`start`]].forEach(([t,n],a)=>{let o=y(n),u=`.roadmap li:nth-child(${t})`;if(v(u,s&&`grid-column: ${a+1}`,!s&&t===`even`&&`justify-self: end`,`padding-inline-${n}: var(--to-card)`),i===`straight`)v(`${u}::before${p?`, ${u}::after`:``}`,`inset-inline-start: calc(${n===`end`?`100% - var(--line) / 2`:`var(--line) / -2`})`);else if(i===`flow`){let e=[`inset-inline-${n}: calc(var(--line) / -2)`,`inset-inline-${o}: calc(100% - var(--to-icon) - var(--line) / 2)`,`border-inline-${o}-width: var(--line)`],t=[`inset-inline-${o}: calc(100% ${m?`+ 1.5 * var(--line)`:`- var(--line) / 2`})`,`inset-inline-${n}: calc(0px - var(--to-icon) - var(--line) / 2)`,`border-inline-${n}-width: var(--line)`];v(`${u}::before`,...e,`border-end-${o}-radius: ${b}`),v(`${u}::after`,...p?[m?`inset-inline-${n}: calc(1.5 * var(--line))`:e[0],...e.slice(1)]:t,`border-start-${p?o:n}-radius: ${b}`)}else{let e=[`margin-inline-start: calc(var(--line) / 2 - ${ee})`,`width: calc(${ee} - var(--line) / 2)`],t=n===`end`?[`inset-inline-start: calc(100% - var(--line) / 2)`,...e]:[`inset-inline-start: calc(var(--line) / -2)`,`inset-inline-end: calc(100% - ${ee})`],r=n===`end`?[`inset-inline-start: calc(100% - var(--line) / 2)`,`inset-inline-end: calc(0px - ${ee})`]:[`inset-inline-start: calc(var(--line) / -2)`,...e],i=p?n:o;v(`${u}::before`,...t,`border-inline-${n}-width: var(--line)`,`border-start-${n}-radius: ${b}`),v(`${u}::after`,...p?t:r,`border-inline-${i}-width: var(--line)`,`border-end-${i}-radius: ${b}`)}r&&v(`${u} .roadmap-icon`,`inset-inline-${n}: calc(${l?`var(--to-icon) - var(--icon) / 2`:`var(--icon) / -2`})`),e[`show-dot`]&&v(`${u} .roadmap-dot`,`inset-inline-${n}: calc(var(--dot) / -2)`),c&&v(`${u} article::before`,`inset-inline-${o}: ${d}`),te(u,n)});else if(o)r&&v(`.roadmap .roadmap-icon`,`inset-inline-start: calc(50% - var(--icon) / 2)`),e[`show-dot`]&&v(`.roadmap .roadmap-dot`,`inset-inline-start: calc(50% - var(--dot) / 2)`),te(`.roadmap`,`start`);else{let t=n===`left`?`start`:`end`,i=r&&!l?`--icon`:`--dot`,a=e=>e===i?`0`:`calc((var(${i}) - var(${e})) / 2)`;v(`.roadmap li`,`padding-inline-${t}: calc(var(${i}) / 2 + var(--to-card))`),v(l||p?`.roadmap li::before, .roadmap li::after`:`.roadmap li::before`,`inset-inline-${t}: ${a(`--line`)}`,l&&`inset-inline-${y(t)}: calc(100% - var(${i}) / 2 - ${ee})`,l&&`border-inline-${t}-width: var(--line)`),l&&(v(`.roadmap li::before`,`border-start-${t}-radius: ${b}`),v(`.roadmap li::after`,`border-end-${t}-radius: ${b}`)),r&&v(`.roadmap .roadmap-icon`,`inset-inline-${t}: ${l?`calc(var(--dot) / 2 + var(--to-icon) - var(--icon) / 2)`:`0`}`),e[`show-dot`]&&v(`.roadmap .roadmap-dot`,`inset-inline-${t}: ${a(`--dot`)}`),c&&v(`.roadmap article::before`,`inset-inline-${y(t)}: ${d}`),te(`.roadmap`,t)}let x=[`var(--to-card)`,l&&`- var(--to-icon)`,!r&&!(m&&l)&&`+ var(--line) / 2`,u?`+ min(var(--border), 2px)`:!r&&!(m&&l)&&`+ 1px`].filter(Boolean);if(c&&v(`.roadmap article::before`,`width: ${x.length>1?`calc(${x.join(` `)})`:x.join()}`),m&&i===`side`&&!o&&v(`.roadmap ol li:not(:first-child)::before`,`top: calc(var(--icon-y) + 1.5 * var(--line) - ${b} / 2)`,`border-top-width: 0`,`border-radius: 0`),s){!f&&t.card.ground!==`none`&&v(`.roadmap li:last-child`,`grid-row: span 1`),v(`.roadmap li:nth-child(1)`,`grid-row: 1 / span 2`),v(`.roadmap li:nth-child(2)`,`grid-row: 2 / span 2`);let n=pt-Number(e.gap);v(`.roadmap article`,`grid-row: 1 / -1`,!f&&`align-self: start`,!f&&n>0&&`margin-bottom: ${S(n)}`),f||v(`.roadmap li::before, .roadmap li::after${t.dot?`, .roadmap .roadmap-dot`:``}`,`grid-row: 1 / 2`)}let ne=[`top: 0`,`bottom: auto`,`height: 0`,`border-style: none`];l&&!p&&v(`.roadmap li:last-child::after`,...ne),p&&v(`.roadmap li:first-child::after`,...ne),!r&&t.icon&&v(`.roadmap .roadmap-icon`,`display: none`),!e[`show-dot`]&&t.dot&&v(`.roadmap .roadmap-dot`,`display: none`),rt(t)&&_.push(...at(n));let re=new Map;return _.forEach(([e,t])=>re.set(e,[...re.get(e)??[],...t])),[...re]}var ht={border:`plain`,"bg-light":`#ffffff`,"bg-dark":`#1c1c1c`,"text-light":`#171717`,"text-dark":`#f5f5f5`,"edge-light":`#e0e0e0`,"edge-dark":`#303030`,"line-light":`#b8b8b8`,"line-dark":`#707070`,"from-light":`#db2777`,"from-dark":`#ffb0d0`,"to-light":`#7c3aed`,"to-dark":`#8b7cf6`,ground:`none`,"ground-light":`#eef2ff`,"ground-dark":`#18182b`,"ground2-light":`#dbe4ff`,"ground2-dark":`#2e2450`,font:`inherit`,"text-align":`start`,"title-weight":`700`,"title-case":`none`,date:`plain`,mark:`border`,stripe:`none`,"shadow-kind":`soft`,"icon-fill":`none`,palette:`one`,"turn-2":`#60a5fa`,"turn-3":`#c084fc`,"turn-4":`#f472b6`},gt=Object.keys(ht),_t=e=>Object.fromEntries(gt.map(t=>[t,e[t]])),en=e=>Math.max(Number(e[`card-padding`])+Number(e[`border-width`])-1+Math.max(Number(e[`text-size`]),Number(e[`date-size`]))*10/16,Number(e[`icon-size`])/2),tn=e=>e.replace(/^#(.)\1(.)\2(.)\3$/,`#$1$2$3`);function nn(e,t){let n=tn(e[`${t}-light`]),r=tn(e[`${t}-dark`]);return n===r?n:`light-dark(${n}, ${r})`}var rn={"--ground":`background of the whole roadmap`,"--ground-2":``,"--ground-radius":``,"--ground-space":`from its edge to the steps`,"--accent":`icons, dots and finished steps`,"--line-color":``,"--passed":`finished part of the line`,"--text":``,"--muted":`date, icons of planned steps`,"--card-bg":``,"--card-border":``,"--border-from":`gradient border`,"--border-to":``,"--card-radius":``,"--card-padding":``,"--border":`thickness of the card border`,"--card-shadow":``,"--stripe":`stripe on the card`,"--text-size":``,"--title-size":``,"--date-size":``,"--title-space":`above and below the title`,"--number-size":`step numbers`,"--line":`line thickness`,"--stroke":`solid, dashed or dotted`,"--radius":`corners of the line`,"--dot":`dot size`,"--icon":`icon size`,"--icon-radius":`50% for a circle`,"--icon-border":``,"--glyph":`drawing in the icon`,"--icon-y":`height of the icon centre on the card`,"--gap":`space between steps`,"--to-card":`from the main line to the card`,"--to-icon":`from the main line to the icon centre`};function an(e){let t=[`bg-light`,`bg-dark`,`text-light`,`text-dark`].some(t=>e[t]!==ht[t]);return{"--ground":nn(e,`ground`),"--ground-2":nn(e,`ground2`),"--line-color":nn(e,`line`),"--text":nn(e,`text`),"--muted":t?`color-mix(in srgb, var(--text) 65%, var(--card-bg))`:`light-dark(#666, #a3a3a3)`,"--card-bg":nn(e,`bg`),"--card-border":[`plain`,`dashed`].includes(e.border)?nn(e,`edge`):`transparent`,"--border-from":nn(e,`from`),"--border-to":nn(e,`to`),"--passed":e.palette===`turns`&&`color-mix(in srgb, var(--text) 80%, var(--card-bg))`}}function on(e,t){let{layout:n}=e,r=e[`show-icon`],i=ge(e),a=pe(n),o=n===`cards`,s=Number(e[`icon-size`]),c=Number(e[`icon-space`]),l=b[`icon-space`].value,u=r&&!o&&i!==`straight`&&typeof l==`function`?c-l(e):0,d=Number(e[`card-space`])+u,f=(e,t,n)=>`clamp(${S(e+d)}, ${d?`${t} ${d<0?`-`:`+`} ${S(Math.abs(d))}`:t}, ${S(n+d)})`,p={zigzag:r?f(s+36,`10cqi`,s+72):f(32,`5cqi`,64),side:S((r?s+20:32)+d),straight:S((r?s:24)+d),flow:``}[a?`zigzag`:i],m=Number(e.shadow);return{"--card-radius":S(Number(e[`card-radius`])),"--card-padding":`${S(Number(e[`card-padding`]))} ${S(Number(e[`card-padding-x`]))}`,"--card-shadow":m?t[`shadow-kind`]===`hard`?`${S(m)} ${S(m)} 0 var(--text)`:`0 ${S(Number(e[`shadow-y`]))} ${S(m)} rgb(0 0 0 / .25)`:`none`,"--stripe":`${e[`stripe-size`]}px`,"--ground-radius":S(Number(e[`ground-radius`])),"--ground-space":S(Number(e[`ground-space`])),"--text-size":S(Number(e[`text-size`])),"--title-size":S(Number(e[`title-size`])),"--date-size":S(Number(e[`date-size`])),"--title-space":`${S(Number(e[`date-space`]))} 0 ${S(Number(e[`text-space`]))}`,"--number-size":S(Number(e[`number-size`])),"--border":`${e[`border-width`]}px`,"--icon-border":`${e[`icon-border`]}px`,"--glyph":S(Number(e[`glyph-size`])),"--line":`${e.thickness}px`,"--stroke":e.stroke,"--radius":i!==`straight`&&S(Number(e.radius)),"--dot":S(Number(e[`dot-size`])),"--icon":r&&S(s),"--icon-radius":r&&(e.shape===`50%`?`50%`:S(Number(e[`icon-corner`]))),"--icon-y":o?`0px`:e.align===`center`?`50%`:S(en(e)),"--gap":S(Number(e.gap)+(o?Math.max(48,s+8):0)),"--to-card":!o&&p,"--to-icon":r&&i!==`straight`&&`calc(var(--to-card) - var(--icon) / 2 - ${S(c)})`}}function sn(e,t,n){let r={"--accent":e.accent,...an(e.card),...t},i=e=>n.includes(`var(${e})`)||Object.values(t).some(t=>t&&t.includes(`var(${e})`));return Object.entries(rn).flatMap(([e,t])=>{let n=r[e];return n&&i(e)?[[e,n,t]]:[]})}function cn(e,t){let n=Math.max(...e.filter(([,e])=>e).map(([e])=>e.length).filter(e=>e<40))+2;return e.map(([e,r])=>r?`${e.padEnd(n)} ${t(r)}`:e).join(`
`)}var ln=([e,t],n=``)=>`${n}${e.replaceAll(`, `,`,
${n}`)} {
${t.map(e=>`${n}  ${e};
`).join(``)}${n}}`,un={none:``,plain:` var(--ground)`,gradient:` linear-gradient(160deg, var(--ground), var(--ground-2))`,grid:`
    linear-gradient(var(--ground-2) 1px, transparent 1px) 0 0 / 1.5rem 1.5rem,
    linear-gradient(90deg, var(--ground-2) 1px, transparent 1px) 0 0 / 1.5rem 1.5rem,
    var(--ground)`},dn={inherit:``,serif:`Georgia, "Times New Roman", serif`,mono:`ui-monospace, Consolas, monospace`},fn=[`turn-2`,`turn-3`,`turn-4`];function pn(e){let t=nt(e.devices.map(t=>{let n=new Map(mt(t,e));return mt(t,{...e,path:null}).map(([e,t])=>[e,t.filter(t=>!n.get(e)?.includes(t))]).filter(([,e])=>e.length)})),n=Object.entries({[tt]:[``,``],...et}).filter(([e])=>e in t).map(([e,[,n]])=>e===tt?t[e].map(e=>ln(e,`  `)).join(`
`):`  @container ${n} {
${t[e].map(e=>ln(e,`    `)).join(`
`)}
  }`);return n.length?`/* The still line: its dashes stand apart */
@media print, (prefers-reduced-motion: reduce), (scripting: none) {
${n.join(`
`)}
}`:``}function mn(e){let{devices:t,card:n}=e,r=n.ground!==`none`,i=n.palette===`turns`,a=(...e)=>t.some(t=>e.some(e=>ae(t,e))),o=a(`text-size`),s=o?`em`:`rem`,c=t.map(e=>on(e,n));[[`--title-size`,a(`title-size`)],[`--date-size`,a(`date-size`)],[`--title-space`,a(`date-space`,`text-space`)],[`--number-size`,a(`number-size`)&&e.numbers===`card`],[`--border`,a(`border-width`)],[`--icon-border`,a(`icon-border`)],[`--glyph`,a(`glyph-size`)],[`--stripe`,n.stripe!==`none`],[`--ground-radius`,r],[`--ground-space`,r]].filter(([,e])=>!e).forEach(([e])=>{c.forEach(t=>{t[e]=!1})});let l=nt(t.map(t=>mt(t,e))),u=t.some(t=>mt(t,e).some(([e])=>e.includes(`article::before`))),d=t.some(e=>e.align===`center`&&![`cards`,`tight`].includes(e.layout)),f=d||t.some(e=>ge(e)!==`straight`),p=`:is([data-state="done"], [data-state="now"])`,m=[`[data-state="done"]::before`,f&&`[data-state="done"]::after`,d&&`[data-state="done"] + li::after`,u&&`${p} article::before`],h=[...i?[]:m,e.icon&&`${p} .roadmap-icon`,e.dot&&`[data-state="done"] .roadmap-dot`,n.mark===`border`&&`[data-state="now"] article`],g=(e,t=`--accent`)=>e.some(Boolean)?`${e.filter(Boolean).map(e=>`.roadmap ${String(e)}`).join(`,
`)} {
  border-color: var(${t});
}`:``,_=nt(c.map((e,t)=>t===0?[]:Object.entries(e).filter(([e,t])=>t&&t!==c[0][e]).map(([e,t])=>`${e}: ${t}`))),v=[`/* Cards */
.roadmap {
  container-type: inline-size;${dn[n.font]&&`
  font-family: ${dn[n.font]};`}
}
.roadmap *, .roadmap ::before, .roadmap ::after {
  box-sizing: border-box;
}
.roadmap ol {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--gap) 0;
  margin: 0;
  padding: ${r?`var(--ground-space)`:`0`};
  list-style: none;
  isolation: isolate;${r?`
  border-radius: var(--ground-radius);
  background:${un[n.ground]};`:``}
}
.roadmap li {
  position: relative;${t.some(({layout:e})=>e===`tight`)?`
  display: grid;`:``}
  margin: 0;
}
.roadmap article {
  position: relative;
  z-index: 1;
  padding: var(--card-padding);
  border: ${a(`border-width`)?`var(--border)`:`1px`} ${n.border===`dashed`?`dashed`:`solid`} var(--card-border);
  border-radius: var(--card-radius);
  background:${n.border===`gradient`?`
    linear-gradient(var(--card-bg), var(--card-bg)) padding-box,
    linear-gradient(135deg, var(--border-from), var(--border-to)) border-box`:` var(--card-bg)`};${a(`shadow`)?`
  box-shadow: var(--card-shadow);`:``}
  color: var(--text);${o?`
  font-size: var(--text-size);`:``}
  overflow-wrap: anywhere;${n[`text-align`]===`center`?`
  text-align: center;`:``}
}
.roadmap small {${n.date===`pill`?`
  display: inline-block;
  padding: .2em .8em;
  border-radius: 1em;
  font-weight: 600;`:n.date===`italic`?`
  font-style: italic;`:``}
  color: var(--muted);
  font-size: ${a(`date-size`)?`var(--date-size)`:`.875${s}`};
}
.roadmap h3 {
  margin: ${a(`date-space`,`text-space`)?`var(--title-space)`:`.25rem 0`};
  font-size: ${a(`title-size`)?`var(--title-size)`:`1.125${s}`};
  font-weight: ${n[`title-weight`]===`700`?`bold`:n[`title-weight`]};${dn[n.font]&&`
  font-family: inherit;`}${n[`title-case`]===`upper`?`
  text-transform: uppercase;
  letter-spacing: .05em;`:``}
  line-height: 1.3;
}
.roadmap p {
  margin: 0;
  line-height: 1.5;
}${n.stripe===`none`?``:`
/* Stripe on the card */
.roadmap article::after {
  content: "";
  position: absolute;
  inset: ${a(`border-width`)?`calc(var(--border) * -1)`:`-1px`};
  border: 0 solid var(--accent);
  border-radius: inherit;
  pointer-events: none;
}`}
/* Said by screen readers, not shown */
.roadmap-state {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}`,e.links&&`/* Links */
.roadmap h3 a {
  color: inherit;
  text-decoration-line: underline;
  text-decoration-color: var(--accent);
  text-underline-offset: .2em;
}`,e.icon&&`/* Icons */
.roadmap-icon {
  position: absolute;
  z-index: 2;
  top: calc(var(--icon-y) - var(--icon) / 2);
  display: grid;
  place-items: center;
  width: var(--icon);
  height: var(--icon);
  border: ${a(`icon-border`)?`var(--icon-border)`:`1.5px`} solid var(${e.accentIcons?`--accent`:`--line-color`});
  border-radius: var(--icon-radius);
  background: var(--card-bg);
  color: var(${e.accentIcons?`--accent`:`--muted`});
  font-size: calc(${a(`glyph-size`)?`var(--glyph) / 1.1`:`var(--icon) / 2`});
  line-height: 1;
}
.roadmap-icon svg {
  width: 1.1em;
  height: 1.1em;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}`,e.icon&&e.numbers===`icon`&&`/* Step numbers in the icons */
.roadmap-icon {
  font-size: calc(${a(`glyph-size`)?`var(--glyph) / 1.375`:`var(--icon) / 2.5`});
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}`,e.numbers===`card`&&`/* Step numbers */
.roadmap-number {
  float: inline-end;
  margin-inline-start: 1rem;
  color: var(--accent);
  font-size: ${a(`number-size`)?`var(--number-size)`:`1.75rem`};
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}`,e.dot&&`/* Dots, halfway to the next step */
.roadmap-dot {
  position: absolute;
  z-index: 2;
  top: calc(var(--middle) - var(--dot) / 2);
  width: var(--dot);
  height: var(--dot);
  border: ${a(`icon-border`)?`var(--icon-border)`:`1.5px`} solid var(${e.accentIcons?`--accent`:`--line-color`});
  border-radius: 50%;
  background: var(${e.accentIcons?`--accent`:`--card-bg`});
}`,`/* Line to the next step${f?`: ::before is its first half, ::after the second${d?` (with centred icons, the half that comes to the step)`:``}`:``} */
.roadmap li::before${f?`,
.roadmap li::after`:``} {
  content: "";
  position: absolute;
  border: 0 var(--stroke) var(--line-color);
}
.roadmap li:last-child::before${e.dot?`,
.roadmap li:last-child .roadmap-dot`:``} {
  display: none;
}${u?`
/* Line from the card to the icon */
.roadmap article::before {
  content: "";
  position: absolute;
  top: calc(var(--icon-y) - var(--line) / 2 - ${a(`border-width`)?`var(--border)`:`1px`});
  border-top: var(--line) var(--stroke) var(--line-color);
}`:``}`,i&&`/* Each step has its own color */
${fn.map((e,t)=>`.roadmap li:nth-child(4n + ${t+2}) {
  --accent: ${n[e]};
}`).join(`
`)}`,`/* Step states: <li data-state="done"> and <li data-state="now"> */
${g(h)}${i?`
${g(m,`--passed`)}`:``}${e.icon&&!e.accentIcons&&n[`icon-fill`]===`none`?`
.roadmap :is([data-state="done"], [data-state="now"]) .roadmap-icon {
  color: var(--accent);
}`:``}${e.dot&&!e.accentIcons?`
.roadmap [data-state="done"] .roadmap-dot {
  background: var(--accent);
}`:``}${f||!e.icon?`
.roadmap [data-state="done"]::before${f?`,
.roadmap [data-state="done"]::after`:``}${d?`,
.roadmap [data-state="done"] + li::after`:``} {
  z-index: 1;
}`:``}`,ut(e),tt in l&&`/* Layout */
${l[tt].map(e=>ln(e)).join(`
`)}`,...Object.entries(et).map(([e,[t,n]])=>{let r=e in _?[[`.roadmap ol`,_[e]]]:[];return(l[e]??[]).forEach(([e,t])=>{let n=r.find(([t])=>t===e);n?n[1]=[...n[1],...t]:r.push([e,t])}),r.length&&`/* ${t} */
@container ${n} {
${r.map(e=>ln(e,`  `)).join(`
`)}
}`}),rt(e)&&ot(r),e.animate&&st(e,f),e.path&&pn(e),e.path&&ft(e,e.path,{halves:f,branch:u})].filter(Boolean).join(`

`),y=sn(e,c[0],v);return e.unit===`rem`?{body:v,rows:y}:{body:oe(v),rows:y.map(([e,t,n])=>[e,oe(t),n])}}function hn(e,t=(e,t)=>t){let{body:n,rows:r}=mn(e),i=r.map(([e,n,r])=>[e,t(e,n),r]),a=c(n,e.className).replace(/^( +)(--[\w-]+): ([^;]+);/gm,(e,n,r,i)=>`${n}${r}: ${t(r,i)};`);return`/* Roadmap. The settings below are for the desktop; blocks at the end repeat only what differs on other sizes
   of the container. Every step has the same markup, so any loop can print the list. */
${function(e,t){let n=cn(t.map(([e,t,n])=>[`  ${e}: ${t};`,n]),e=>`/* ${e} */`);return`.${e.className} ol {
  color-scheme: ${e.theme};
${n}
}`}(e,i)}

${a}`}function gn(e){let t=0,n=()=>{let r=[];for(;t<e.length;){for(;/\s/.test(e[t]??``);)t+=1;if(t>=e.length)break;if(e[t]===`}`){t+=1;break}if(e.startsWith(`/*`,t)){let n=e.indexOf(`*/`,t);r.push({comment:e.slice(t+2,n).trim()}),t=n+2;continue}let i=t;for(let t=0,n=``;i<e.length;i+=1){let r=e[i];if(n)n=r===n?``:n;else if(r===`"`||r===`'`)n=r;else if(r===`(`)t+=1;else if(r===`)`)--t;else if(!t&&`{;}`.includes(r))break}let a=e.slice(t,i).trim();t=e[i]===`}`?i:i+1,r.push(e[i]===`{`?{head:a,children:n()}:{decl:a})}return r};return n()}function _n(e){let t=[],n=0,r=0;for(let i=0;i<e.length;i+=1){let a=e[i];`([`.includes(a)?n+=1:`)]`.includes(a)?--n:a===`,`&&!n&&(t.push(e.slice(r,i).trim()),r=i+1)}return[...t,e.slice(r).trim()]}var er=e=>e.replace(/^\.roadmap(?:-| |\.|$)/,e=>e===`.roadmap `?``:e.replace(`.roadmap`,`&`)),tr=(e,t=``)=>`$${e.slice(2)}${t&&`-${t.replaceAll(` `,`-`)}`}`,nr=(e,t)=>e.split(`
`).map(e=>`${t}// ${e.trim()}`).join(`
`);function rr(e){let{body:t,rows:n}=mn(e),r=Object.fromEntries(Object.entries(et).map(([e,[,t]])=>[`@container ${t}`,e])),i=[],a=[],o={},s=e=>`decl`in e?e.decl:``,l=(e,t,n=``)=>e.map((e,i)=>{if(`comment`in e)return`${i?`
`:``}${nr(e.comment,t)}`;if(`decl`in e)return`${t}${e.decl};`;if(e.head.startsWith(`@`))return`${t}${e.head} {
${l(e.children,`${t}  `,r[e.head]??n).join(`
`)}
${t}}`;let a=_n(e.head).map(er),c=e.children.map(s).map(e=>{let t=/^(--[\w-]+):\s*(.+)$/s.exec(e);if(!n||!t||a.join()!==`ol`)return e;let[,r,i]=t;return(o[n]??=[]).push(`${tr(r,n)}: ${i};`),`${r}: #{${tr(r,n)}}`});return`${t}${a.join(`,
${t}`)} {
${c.map(e=>`${t}  ${e};
`).join(``)}${t}}`}),u=l(gn(t).filter(e=>{if(!(`head`in e))return!0;if(e.head.startsWith(`@keyframes`))a.push(e);else if(e.head===`.roadmap`)i.push(...e.children.map(e=>`  ${s(e)};`));else return!0;return!1}),`  `).join(`
`);return c(`// Roadmap. Settings come first: desktop values, then only what differs on other sizes of the container.
// Every step has the same markup, so any loop can print the list.
${cn(n.map(([e,t,n])=>[`${tr(e)}: ${t};`,n]),e=>`// ${e}`)}
${Object.entries(et).filter(([e])=>e in o).map(([e,[t]])=>`
// ${t}
${o[e].join(`
`)}`).join(`
`)}

.roadmap {
${i.join(`
`)}${i.length?`

`:``}  ol {
    color-scheme: ${e.theme};
${n.map(([e])=>`    ${e}: #{${tr(e)}};`).join(`
`)}
  }

${u}
}
${a.length?`
${l(a,``).join(`
`)}
`:``}`,e.className)}var ir=`50 100 200 300 400 500 600 700 800 900 950`.split(` `),ar={black:`#000`,white:`#fff`,...Object.fromEntries(Object.entries({slate:`f8fafc f1f5f9 e2e8f0 cbd5e1 94a3b8 64748b 475569 334155 1e293b 0f172a 020617`,gray:`f9fafb f3f4f6 e5e7eb d1d5db 9ca3af 6b7280 4b5563 374151 1f2937 111827 030712`,zinc:`fafafa f4f4f5 e4e4e7 d4d4d8 a1a1aa 71717a 52525b 3f3f46 27272a 18181b 09090b`,neutral:`fafafa f5f5f5 e5e5e5 d4d4d4 a3a3a3 737373 525252 404040 262626 171717 0a0a0a`,stone:`fafaf9 f5f5f4 e7e5e4 d6d3d1 a8a29e 78716c 57534e 44403c 292524 1c1917 0c0a09`,red:`fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 dc2626 b91c1c 991b1b 7f1d1d 450a0a`,orange:`fff7ed ffedd5 fed7aa fdba74 fb923c f97316 ea580c c2410c 9a3412 7c2d12 431407`,amber:`fffbeb fef3c7 fde68a fcd34d fbbf24 f59e0b d97706 b45309 92400e 78350f 451a03`,yellow:`fefce8 fef9c3 fef08a fde047 facc15 eab308 ca8a04 a16207 854d0e 713f12 422006`,lime:`f7fee7 ecfccb d9f99d bef264 a3e635 84cc16 65a30d 4d7c0f 3f6212 365314 1a2e05`,green:`f0fdf4 dcfce7 bbf7d0 86efac 4ade80 22c55e 16a34a 15803d 166534 14532d 052e16`,emerald:`ecfdf5 d1fae5 a7f3d0 6ee7b7 34d399 10b981 059669 047857 065f46 064e3b 022c22`,teal:`f0fdfa ccfbf1 99f6e4 5eead4 2dd4bf 14b8a6 0d9488 0f766e 115e59 134e4a 042f2e`,cyan:`ecfeff cffafe a5f3fc 67e8f9 22d3ee 06b6d4 0891b2 0e7490 155e75 164e63 083344`,sky:`f0f9ff e0f2fe bae6fd 7dd3fc 38bdf8 0ea5e9 0284c7 0369a1 075985 0c4a6e 082f49`,blue:`eff6ff dbeafe bfdbfe 93c5fd 60a5fa 3b82f6 2563eb 1d4ed8 1e40af 1e3a8a 172554`,indigo:`eef2ff e0e7ff c7d2fe a5b4fc 818cf8 6366f1 4f46e5 4338ca 3730a3 312e81 1e1b4b`,violet:`f5f3ff ede9fe ddd6fe c4b5fd a78bfa 8b5cf6 7c3aed 6d28d9 5b21b6 4c1d95 2e1065`,purple:`faf5ff f3e8ff e9d5ff d8b4fe c084fc a855f7 9333ea 7e22ce 6b21a8 581c87 3b0764`,fuchsia:`fdf4ff fae8ff f5d0fe f0abfc e879f9 d946ef c026d3 a21caf 86198f 701a75 4a044e`,pink:`fdf2f8 fce7f3 fbcfe8 f9a8d4 f472b6 ec4899 db2777 be185d 9d174d 831843 500724`,rose:`fff1f2 ffe4e6 fecdd3 fda4af fb7185 f43f5e e11d48 be123c 9f1239 881337 4c0519`}).map(([e,t])=>[e,Object.fromEntries(t.split(` `).map((e,t)=>[ir[t],`#${e}`]))]))},or={spacing:Object.fromEntries([.5,1,1.5,2,2.5,3,3.5,4,5,6,7,8,9,10,11,12,14,16,20,24,28,32,36,40].map(e=>[String(e),`${e/4}rem`])),borderRadius:{md:`0.375rem`,lg:`0.5rem`,xl:`0.75rem`,"2xl":`1rem`,"3xl":`1.5rem`},fontSize:{xs:`0.75rem`,sm:`0.875rem`,base:`1rem`,lg:`1.125rem`,xl:`1.25rem`,"2xl":`1.5rem`,"3xl":`1.875rem`,"4xl":`2.25rem`,"5xl":`3rem`}},T=Symbol(`unknown`),sr=/(\s+|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|((?:\d[\d_]*\.?\d*|\.\d+)(?:e[+-]?\d+)?)|([\p{ID_Start}$_][\p{ID_Continue}$]*)|(=>|\.\.\.|\?\.|[^\s])/iuy,cr=/\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/y,lr={'"':/(?:\\[\s\S]|[^"\\\n])*/y,"'":/(?:\\[\s\S]|[^'\\\n])*/y,"`":/(?:\\[\s\S]|[^`\\])*/y};function ur(e){let t=[],n=!0,r={};for(let i=0;i<e.length;){let a=t.at(-1);cr.lastIndex=i;let o=(!a||a.kind===`sign`&&!/[)\]}]/.test(a.value))&&!(i<r[`/`])&&/^\/[^/*]/.test(e.slice(i,i+2)),s=o?cr.exec(e):null;if(o&&!s&&(r[`/`]=(e.indexOf(`
`,i)+1||e.length+1)-1),i<r[e[i]]&&e[i]!==`/`){t.push({kind:`sign`,value:e[i],first:n}),n=!1,i+=1;continue}sr.lastIndex=i;let c=s??sr.exec(e);if(!c)return t;let l=c[2]||s?void 0:lr[e[i]];if(l&&(l.lastIndex=i+1,l.exec(e),r[e[i]]=l.lastIndex),i+=c[0].length,s)t.push({kind:`other`,value:``,first:n});else if(c[1]){n||=c[1].includes(`
`);continue}else if(c[2]){let e=c[2].startsWith("`")&&/(?<!\\)\$\{/.test(c[2]);t.push({kind:e?`other`:`text`,value:c[2].slice(1,-1).replace(/\\([\s\S])/g,`$1`),first:n})}else t.push({kind:c[3]?`number`:c[4]?`name`:`sign`,value:c[0],first:n});n=!1}return t}var dr=e=>new Map(Object.entries(e).map(([e,t])=>[e,typeof t==`object`?dr(t):t]));function fr(e){return/^tailwindcss\/colors(\.js)?$/.test(e)?dr(ar):/^tailwindcss\/defaultTheme(\.js)?$/.test(e)?dr({...or,colors:ar}):T}var pr=60,mr=1e5,hr=1e7,gr=class{at=0;depth=0;copies=0;looks=0;known=new Map;tokens;constructor(e){this.tokens=ur(e)}peek(e=0){if(this.looks+=1,this.looks>hr)throw Error(`Too long`);return this.tokens.at(this.at+e)}is(e,t=0){let n=this.peek(t);return n?.value===e&&(n.kind===`sign`||n.kind===`name`)}take(e){return this.is(e)?(this.at+=1,!0):!1}opens(){return this.is(`{`)||this.is(`[`)||this.is(`(`)}skipBrackets(){let e=0;do{let t=this.peek();t?.kind===`sign`&&(`([{`.includes(t.value)?e+=1:`)]}`.includes(t.value)&&--e),this.at+=1}while(e>0&&this.peek())}ends(e){let t=this.peek();return!t||t.kind===`sign`&&/^[,;)\]}]$/.test(t.value)||e&&t.first&&t.kind===`name`}skipRest(e){for(;!this.ends(e);)this.opens()?this.skipBrackets():this.at+=1}value(e=!1){if(this.depth+=1,this.depth>pr)throw Error(`Too deep`);let t=this.members(this.primary());return this.ends(e)||(!this.is(`as`)&&!this.is(`satisfies`)&&(t=T),this.skipRest(e)),--this.depth,t}primary(){let e=this.peek();if(!e||this.ends(!1))return T;if(this.is(`{`))return this.object();if(this.is(`[`))return this.list();if(this.is(`(`)){let e=this.at;if(this.skipBrackets(),this.is(`=>`))return T;this.at=e+1;let t=this.value();return this.at=e,this.skipBrackets(),t}if(this.at+=1,e.kind===`text`)return e.value;if(e.kind===`number`)return Number(e.value.replaceAll(`_`,``));if(e.kind!==`name`)return T;if(e.value===`true`||e.value===`false`)return e.value===`true`;if(e.value===`null`)return null;if(e.value===`require`&&this.is(`(`)){let e=this.peek(1);return this.skipBrackets(),e?.kind===`text`?fr(e.value):T}return this.known.get(e.value)??T}members(e){let t=e,n=e=>{t=t instanceof Map&&e!==void 0?t.get(e)??T:T};for(;;)if(this.take(`.`)||this.take(`?.`))n(this.peek()?.value),this.at+=1;else if(this.is(`[`)&&!this.peek()?.first)n(this.key());else return t}key(){let e=this.at;this.at+=1;let t=this.value();return this.at=e,this.skipBrackets(),typeof t==`string`||typeof t==`number`?String(t):void 0}object(){let e=new Map;for(this.at+=1;this.peek()&&!this.is(`}`);){let t=this.at;if(this.take(`...`)){let t=this.value();if(t instanceof Map){if(this.copies+=t.size,this.copies>mr)throw Error(`Too many copies`);t.forEach((t,n)=>{e.set(n,t)})}else e.set(`...`,T)}else{let t=this.peek()?.value??``;this.is(`[`)?t=this.key()??`...`:this.at+=1,this.take(`:`)?e.set(t,this.value()):(e.set(t,this.ends(!1)?this.known.get(t)??T:T),this.skipRest(!1))}!this.take(`,`)&&!this.is(`}`)&&(this.at=Math.max(this.at,t)+1)}return this.at+=1,e}list(){let e=[];for(this.at+=1;this.peek()&&!this.is(`]`);){let t=this.at;this.take(`...`),e.push(this.value()),!this.take(`,`)&&!this.is(`]`)&&(this.at=Math.max(this.at,t)+1)}return this.at+=1,e}config(){if(this.depth+=1,this.depth>pr)throw Error(`Too deep`);let e=this.at,t=T;if(this.peek()?.kind===`name`&&!this.is(`require`)){let n=1;for(;this.is(`.`,n)&&this.peek(n+1)?.kind===`name`;)n+=2;if(this.is(`(`,n)){for(this.at+=n+1;this.peek()&&!this.is(`)`);){let e=this.config();if(e instanceof Map&&(t=e),!this.take(`,`))break}this.at=e}}let n=this.value(!0);return--this.depth,t===T?n:t}constant(){let e=[],t=this.peek()?.kind===`name`;if(t)e.push(this.peek()?.value??``);else if(this.is(`{`))for(let t=1;this.peek(t)&&!this.is(`}`,t);t+=1)this.peek(t)?.kind===`name`&&e.push(this.peek(t)?.value??``);for(;this.peek()&&!this.is(`=`)&&!this.is(`;`);)this.opens()?this.skipBrackets():this.at+=1;if(!this.take(`=`))return;let n=this.config();e.forEach(e=>this.known.set(e,t?n:n instanceof Map?n.get(e)??T:T))}read(){let e=T;for(;this.peek();)this.take(`const`)||this.take(`let`)||this.take(`var`)?this.constant():this.is(`import`)&&this.peek(1)?.kind===`name`&&this.is(`from`,2)?(this.known.set(this.peek(1)?.value??``,fr(this.peek(3)?.value??``)),this.at+=4):this.is(`export`)&&this.is(`default`,1)?(this.at+=2,e=this.config()):this.is(`module`)&&this.is(`exports`,2)&&this.is(`=`,3)?(this.at+=4,e=this.config()):this.opens()?this.skipBrackets():this.at+=1;return e}},_r=[`colors`,`spacing`,`borderRadius`,`fontSize`],ei={tokens:{colors:[],spacing:[],borderRadius:[],fontSize:[]},taken:[],skipped:[]},ti=60,ni=3e4,ri=e=>e.length<=ti&&/^[\w.%/-]+$/.test(e),ii=(e,t)=>[e,...t.map(e=>e.length>ti?`${e.slice(0,ti)}…`:e)].join(`.`),ai=({path:e})=>(e.length>1&&e.at(-1)===`DEFAULT`?e.slice(0,-1):e).join(`-`);function oi(e){let t=Array.isArray(e)?e[0]:e,n=(typeof t==`string`||typeof t==`number`)&&String(t).length<40?/^(\d*\.?\d+)(rem|px|)$/.exec(String(t)):null;return!n||!n[2]&&Number(n[1])!==0?null:String(Number((Number(n[1])*(n[2]===`rem`?16:1)).toFixed(4)))}function si(e,t){let n=function(e){try{return new gr(e).read()}catch{return T}}(e),r=n instanceof Map?n.get(`theme`):void 0;if(!(r instanceof Map))return null;let i=r.get(`extend`),a=structuredClone(ei),o=0;return _r.forEach(e=>{let n=new Map,s=(r,i)=>{let c=ii(e,i);if((o+=c.length)>ni)return;if(r instanceof Map){i.length<6&&r.forEach((e,t)=>{s(e,[...i,t])});return}if(e===`colors`&&typeof r==`string`&&/^(transparent|inherit|currentcolor)$/i.test(r))return;let l=null;r!==T&&i.length&&i.every(ri)&&(l=e===`colors`?typeof r==`string`&&r.length<200?t(r):null:oi(r)),n.delete(c),a.taken.push(c),l===null?a.skipped.push(c):n.set(c,{path:i,value:l})};r.has(e)&&a.taken.push(e),[r,i].forEach(t=>{let n=t instanceof Map?t.get(e):void 0;n!==void 0&&s(n,[])}),o>ni&&(r.has(e)||i instanceof Map&&i.has(e))&&a.taken.push(e),a.tokens[e]=[...n.values()]}),o>ni&&a.skipped.push(`…`),i!==void 0&&!(i instanceof Map)&&a.skipped.push(`extend`),_r.some(e=>a.tokens[e].length)?a:null}function ci(e){let t=e;if(typeof t!=`object`||!t||typeof t.tokens!=`object`||t.tokens===null)return ei;let n=e=>Array.isArray(e)?e.filter(e=>typeof e==`string`):[],r=t.tokens,i=e=>(Array.isArray(r[e])?r[e]:[]).flatMap(t=>{let r=n(t?.path),i=t?.value;return r.length>0&&r.every(ri)&&typeof i==`string`&&(e===`colors`?/^#[0-9a-f]{6}$/:/^\d+(\.\d{1,4})?$/).test(i)?[{path:r,value:i}]:[]});return{tokens:{colors:i(`colors`),spacing:i(`spacing`),borderRadius:i(`borderRadius`),fontSize:i(`fontSize`)},taken:n(t.taken),skipped:n(t.skipped)}}var li=(e,t)=>`theme('${t.reduce((e,t)=>e+(/^[\w-]+$/.test(t)?`.${t}`:`[${t}]`),e)}')`;function ui(e,t,n){let r=e=>t===`colors`?e===n:Math.abs(Number(e)-Number(n))<.01,i=e.tokens[t].find(e=>r(e.value));if(i)return li(t,i.path);if(t===`colors`||e.taken.includes(t))return null;let a=Object.entries(or[t]).find(([n,i])=>r(String(parseFloat(i)*16))&&!e.taken.includes(ii(t,[n])));return a?li(t,[a[0]]):null}var di={"--accent":`colors`,"--line-color":`colors`,"--ground":`colors`,"--ground-2":`colors`,"--text":`colors`,"--card-bg":`colors`,"--card-border":`colors`,"--border-from":`colors`,"--border-to":`colors`,"--gap":`spacing`,"--ground-space":`spacing`,"--card-padding":`spacing`,"--title-space":`spacing`,"--number-size":`spacing`,"--icon":`spacing`,"--glyph":`spacing`,"--dot":`spacing`,"--to-icon":`spacing`,"--card-radius":`borderRadius`,"--ground-radius":`borderRadius`,"--icon-radius":`borderRadius`,"--radius":`borderRadius`,"--text-size":`fontSize`,"--title-size":`fontSize`,"--date-size":`fontSize`};function fi(e){let t=(t,n)=>ui(e.tailwind,t,n);return`/* For Tailwind 3 and 4: import this file from the CSS where Tailwind is. theme() takes values from your theme. */
${hn(e,(e,n)=>{let r=di[e];return r?r===`colors`?n.replace(/#(?:[\da-f]{6}|[\da-f]{3})\b/gi,e=>t(r,(e.length===4?e.replace(/[\da-f]/gi,`$&$&`):e).toLowerCase())??e):n.replace(/(?<![\w.])(\d*\.?\d+)(rem|px)\b/g,(e,n,i)=>(Number(n)?t(r,String(Number(n)*(i===`rem`?16:1))):null)??e):n})}`}var pi={search:`M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM14.5 14.5L21 21`,edit:`M4 20l1.2-5.2 9.3-9.3 4 4-9.3 9.3zM12 8l4 4M13 20.5h7`,bulb:`M9 17a7 7 0 1 1 6 0v1H9zM10 21h4`,users:`M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20v-1a6.5 5 0 0 1 13 0v1M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5a5 5 0 0 1 3.5 4.5v1`,code:`M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15`,layers:`M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5`,sliders:`M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z`,calendar:`M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4`,shield:`M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-4.5`,rocket:`M12 2.5c3.5 2.5 5 6 5 9.5l-2 5H9l-2-5c0-3.5 1.5-7 5-9.5zM7 12l-3 4v3l5-2M17 12l3 4v3l-5-2M12 20v1.5M12 7.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5z`,flag:`M5 21V4M5 4h13l-3 4.5 3 4.5H5`,trend:`M3 18.5l5.5-7.5 5 3.5L20.5 5M14.5 4.5l6 .5.5 6`,star:`M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z`,heart:`M12 20.5l-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6z`,message:`M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8M8 12.5h5`,globe:`M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18`,link:`M6.5 8.5h5a3.5 3.5 0 0 1 0 7h-5a3.5 3.5 0 0 1 0-7zM12.5 8.5h5a3.5 3.5 0 0 1 0 7h-5a3.5 3.5 0 0 1 0-7z`,bolt:`M13 2L4 14h7l-1 8 9-12h-7z`,check:`M4 12.5l5 5L20 6.5`},mi=e=>/^M[\d\s.,+\-MLHVCSQTAZ]{8,1000}$/i.test(e),hi=e=>Object.hasOwn(pi,e)?pi[e]:mi(e)?e.replace(/\s+/g,` `):``;function gi(e){let t={},n=new Set(e.map(e=>e.icon)),r=new Map,i=0;return n.forEach(e=>{if(mi(e)){do i+=1;while(n.has(`icon${i}`));r.set(e,`icon${i}`)}}),{steps:e.map(e=>{let n=r.get(e.icon)??e.icon;return hi(e.icon)&&(t[n]=hi(e.icon)),{...e,icon:n}}),icons:Object.entries(t)}}var _i=[`http`,`https`,`mailto`,`tel`],ea=String.raw`(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+(?:\p{L}{2,}|xn--[a-z\d-]+)`,ta=new RegExp(String.raw`^${ea}(?::\d{1,5})?(?=[/?#]|$)`,`iu`),na=new RegExp(String.raw`^[^\s@/?#:]+@${ea}$`,`iu`),ra=/^[^/?#]*\.(?:x?html?|shtml|php\d?|aspx?|jsp|cgi|js|css|json|xml|csv|txt|md|pdf|rtf|docx?|xlsx?|pptx?|odt|ods|epub|ics|odp|key|pages|numbers|rst|log|ya?ml|toml|sql|zip|rar|7z|tar|t?gz|bz2|xz|exe|msi|apk|ipa|dmg|pkg|deb|rpm|iso|jar|png|jpe?g|gif|svg|webp|avif|bmp|tiff?|ico|heic|psd|eps|mp[34]|webm|mov|avi|mkv|m4[av]|og[agv]|wav|flac|aac|opus|vtt|srt|woff2?|ttf|otf)(?=[/?#]|$)/i;function ia(e){let t=e.replace(/[\u0000-\u001f\u007f]/g,``).trim().replaceAll(` `,`%20`);if(ta.test(t)&&(/^www\./i.test(t)||!ra.test(t)))return`https://${t}`;if(na.test(t))return`mailto:${t}`;let n=/^([^/?#]*?):/.exec(t.replaceAll(`%20`,``))?.[1].toLowerCase();return n===void 0||_i.includes(n)?t:``}var aa=(...e)=>e.flat(2).filter(Boolean).join(`
`),oa={"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`},E=e=>e.replace(/[&<>"]/g,e=>oa[e]),sa=e=>e.replace(/[\v\f]/g,` `).replace(/[\u0000-\u0008\u000e-\u001f\ufffe\uffff]|\p{Surrogate}/gu,``),ca=[`icon`,`date`,`title`,`text`,`state`,`link`],la=e=>ca.filter(t=>t!==`link`||e.links),ua=e=>String(e+1).padStart(2,`0`),da=(e,t)=>aa(`<div class="${t.className}">`,`  <ol role="list">`,e.map((e,n)=>aa(`    <li${e.state&&` data-state="${e.state}"`}${e.state===`now`?` aria-current="step"`:``}>`,t.icon&&t.numbers===`icon`&&`      <span class="${t.className}-icon" aria-hidden="true">${ua(n)}</span>`,t.icon&&t.numbers!==`icon`&&e.icon&&`      <span class="${t.className}-icon" aria-hidden="true">${hi(e.icon)?`<svg viewBox="0 0 24 24"><path d="${hi(e.icon)}"/></svg>`:E(e.icon)}</span>`,t.dot&&`      <span class="${t.className}-dot" aria-hidden="true"></span>`,`      <article>`,e.state===`done`&&`        <span class="${t.className}-state">${E(t.doneText)}</span>`,t.numbers===`card`&&`        <span class="${t.className}-number">${ua(n)}</span>`,e.date&&`        <small>${E(e.date)}</small>`,e.title&&`        <h3>${ia(e.link)?`<a href="${E(ia(e.link))}">${E(e.title)}</a>`:E(e.title)}</h3>`,e.text&&`        <p>${E(e.text)}</p>`,`      </article>`,`    </li>`)),`  </ol>`,`</div>`),fa=`<?= sprintf('%02d', $i + 1) ?>`;function pa(e,t){let{steps:n,icons:r}=gi(e),{className:i}=t,a=la(t),o=e=>`'${e.replace(/[\\']/g,`\\$&`)}'`,s=(e,t)=>`        <?php if ($step['${e}'] !== '') : ?><${t}><?= htmlspecialchars($step['${e}']) ?></${t}><?php endif; ?>`;return aa(`<?php`,`$steps = [`,n.map(e=>`  [${a.map(t=>`'${t}' => ${o(t===`link`?ia(e.link):e[t])}`).join(`, `)}],`),`];`,t.icon&&t.numbers!==`icon`&&[`$icons = [`,...r.map(([e,t])=>`  '${e}' => '${t}',`),`];`],`?>`,`<div class="${i}">`,`  <ol role="list">`,`    <?php foreach ($steps as ${t.numbers?`$i => `:``}$step) : ?>`,`    <li data-state="<?= htmlspecialchars($step['state']) ?>"<?= $step['state'] === 'now' ? ' aria-current="step"' : '' ?>>`,t.icon&&t.numbers===`icon`&&`      <span class="${i}-icon" aria-hidden="true">${fa}</span>`,t.icon&&t.numbers!==`icon`&&[`      <?php if ($step['icon'] !== '') : ?>`,`      <span class="${i}-icon" aria-hidden="true">`,`        <?php if (isset($icons[$step['icon']])) : ?>`,`        <svg viewBox="0 0 24 24"><path d="<?= $icons[$step['icon']] ?>"/></svg>`,`        <?php else : ?>`,`        <?= htmlspecialchars($step['icon']) ?>`,`        <?php endif; ?>`,`      </span>`,`      <?php endif; ?>`],t.dot&&`      <span class="${i}-dot" aria-hidden="true"></span>`,`      <article>`,`        <?php if ($step['state'] === 'done') : ?><span class="${i}-state">${E(t.doneText)}</span><?php endif; ?>`,t.numbers===`card`&&`        <span class="${i}-number">${fa}</span>`,s(`date`,`small`),t.links?[`        <?php if ($step['title'] !== '' && $step['link'] !== '') : ?>`,`        <h3><a href="<?= htmlspecialchars($step['link']) ?>"><?= htmlspecialchars($step['title']) ?></a></h3>`,`        <?php elseif ($step['title'] !== '') : ?>`,`        <h3><?= htmlspecialchars($step['title']) ?></h3>`,`        <?php endif; ?>`]:s(`title`,`h3`),s(`text`,`p`),`      </article>`,`    </li>`,`    <?php endforeach; ?>`,`  </ol>`,`</div>
`)}var ma=`String(index + 1).padStart(2, '0')`,ha=e=>{let t=y(e);return t&&`
<script>
${t}<\/script>
`},ga={css:(e,t)=>hn(t),scss:(e,t)=>rr(t),tailwind:(e,t)=>fi(t),markup:da,html:(e,t)=>`<style>
${hn(t)}
</style>

${da(e,t)}
${ha(t)}`,js:(e,t)=>y(t),react:function(e,t){let{steps:n,icons:r}=gi(e),{className:i}=t,a=v(t),o=la(t),s=/[{}<>&]/.test(t.doneText)?`{${JSON.stringify(t.doneText)}}`:t.doneText;return aa(a!==null&&[`'use client';`,`import { useEffect, useRef } from 'react';`,`// @ts-ignore: plain JavaScript, its code is at the end`,`import { ${a.name} } from './${i}-${a.file}.js';`],`import './${i}.css';`,t.icon&&t.numbers!==`icon`&&r.length&&[`
const icons = new Map([`,...r.map(([e,t])=>`  ['${e}', '${t}'],`),`]);`],`
const steps = [`,n.map(e=>`  { ${o.map(t=>`${t}: ${JSON.stringify(t===`link`?ia(e.link):e[t])}`).join(`, `)} },`),`];`,`
export function Roadmap() {`,a!==null&&[`  const block = useRef(null);`,`  useEffect(() => ${a.name}(block.current), []);`],`  return (`,`    <div className="${i}"${a?` ref={block}`:``}>`,`      <ol role="list">`,`        {steps.map((step, index) => (`,`          <li key={index} data-state={step.state || undefined} aria-current={step.state === 'now' ? 'step' : undefined}>`,t.icon&&t.numbers===`icon`&&`            <span className="${i}-icon" aria-hidden="true">{${ma}}</span>`,t.icon&&t.numbers!==`icon`&&[`            {step.icon && (`,`              <span className="${i}-icon" aria-hidden="true">`,r.length?`                {icons.has(step.icon) ? <svg viewBox="0 0 24 24"><path d={icons.get(step.icon)} /></svg> : step.icon}`:`                {step.icon}`,`              </span>`,`            )}`],t.dot&&`            <span className="${i}-dot" aria-hidden="true" />`,`            <article>`,`              {step.state === 'done' && <span className="${i}-state">${s}</span>}`,t.numbers===`card`&&`              <span className="${i}-number">{${ma}}</span>`,`              {step.date && <small>{step.date}</small>}`,t.links?`              {step.title && <h3>{step.link ? <a href={step.link}>{step.title}</a> : step.title}</h3>}`:`              {step.title && <h3>{step.title}</h3>}`,`              {step.text && <p>{step.text}</p>}`,`            </article>`,`          </li>`,`        ))}`,`      </ol>`,`    </div>`,`  );`,`}
`,a!==null&&`
// ${i}-${a.file}.js: put everything below into a file with this name

${a.code.replace(`function ${a.name}`,`export function ${a.name}`)}
`)},php:(e,t)=>pa(e,t)+ha(t)};function _a(e,t){let n=document.createElement(`a`);n.href=URL.createObjectURL(e),n.download=t,n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href)},6e4)}async function eo(e){let t=new Image;t.src=URL.createObjectURL(new Blob([e],{type:`image/svg+xml`})),await t.decode();let n=Math.min(2,16e3/t.height,Math.sqrt(6e7/(t.width*t.height))),r=document.createElement(`canvas`);return r.width=Math.floor(t.width*n),r.height=Math.floor(t.height*n),r.getContext(`2d`)?.drawImage(t,0,0,r.width,r.height),URL.revokeObjectURL(t.src),new Promise((e,t)=>{r.toBlob(n=>{n?e(n):t(Error(`The picture is too large`))},`image/png`)})}function to(e){let t=document.createElement(`div`);t.id=`sheet`,t.innerHTML=e;let{width:n,height:r}=t.firstElementChild.viewBox.baseVal,i=document.createElement(`style`);i.textContent=`@page { size: ${n}px ${r+1}px; margin: 0; }`;let{title:a}=document;document.title=`roadmap`,document.head.append(i),document.body.append(t),addEventListener(`afterprint`,()=>{t.remove(),i.remove(),document.title=a},{once:!0}),print()}var no=e=>e.replaceAll(`.roadmap ::`,`.roadmap x-`).replace(/::(before|after)/g,` > x-$1`),ro=e=>e.card.ground===`none`?24:0;function io(t,n,r,i){let a={...n,className:o,animate:!1,path:null},s=document.createElement(`style`);s.textContent=`${no(hn(a))}
#render { position: absolute; inset: 0 auto auto 0; box-sizing: border-box; padding: ${ro(a)}px; background: light-dark(#fafafa, #111); font-size: 16px; visibility: hidden; }
#render *, #render ::before, #render ::after { animation: none !important; }`;let c=document.createElement(`div`);c.id=`render`,c.style.width=`${r+2*ro(a)}px`,c.style.colorScheme=a.theme,c.innerHTML=da(t,a),c.querySelectorAll(`li`).forEach(e=>{e.append(document.createElement(`x-before`),document.createElement(`x-after`))}),c.querySelectorAll(`article`).forEach(e=>{e.append(document.createElement(`x-before`),document.createElement(`x-after`))}),document.head.append(s),e(`app`).append(c);let{sheet:l}=document.getElementById(`roadmap-css`);l&&(l.disabled=!0);try{return i(c)}finally{c.remove(),s.remove(),l&&(l.disabled=!1)}}var D=e=>Math.round(e*100)/100,O=(e,t,n=``)=>`<${e}${Object.entries(t).filter(([,e])=>e!==``).map(([e,t])=>` ${e}="${E(String(typeof t==`number`?D(t):t))}"`).join(``)}${n?`>${n}</${e}>`:`/>`}`,ao=document.createElement(`canvas`).getContext(`2d`,{willReadFrequently:!0}),oo=new Map;function so(e){let t=oo.get(e);if(t)return t;ao.clearRect(0,0,1,1),ao.fillStyle=e,ao.fillRect(0,0,1,1);let n=[...ao.getImageData(0,0,1,1).data];return oo.set(e,n),n}var k=e=>`#${so(e).slice(0,3).map(e=>e.toString(16).padStart(2,`0`)).join(``)}`,co=e=>so(e)[3]===0;function lo(e,t){let n=getComputedStyle(e);if(n.display===`none`||n.position!==`absolute`)return``;let r=t(e),i=e=>parseFloat(n[`border${e}Width`]),a=Math.max(i(`Top`),i(`Right`),i(`Bottom`),i(`Left`));if(!a)return``;let o=r.left+a/2,s=r.right-a/2,c=r.top+a/2,l=r.bottom-a/2,u=i(`Top`)?`Top`:i(`Bottom`)?`Bottom`:``,d=i(`Left`)?`Left`:i(`Right`)?`Right`:``,f=d===`Left`?o:s,p=u===`Top`?c:l,m;if(!u)m=`M${D(f)} ${D(r.top)}V${D(r.bottom)}`;else if(!d)m=`M${D(r.left)} ${D(p)}H${D(r.right)}`;else{let e=parseFloat(n[`border${u}${d}Radius`]),t=Math.max(0,Math.min(e,r.right-r.left,r.bottom-r.top)-a/2),i=d===`Left`?r.right:r.left,o=u===`Top`?r.bottom:r.top,s=f+Math.sign(i-f)*t,c=p+Math.sign(o-p)*t;if(m=`M${D(i)} ${D(p)}H${D(s)}Q${D(f)} ${D(p)} ${D(f)} ${D(c)}V${D(o)}`,t){let e=d===`Left`==(u===`Top`)?0:1;m=`M${D(i)} ${D(p)}H${D(s)}A${D(t)} ${D(t)} 0 0 ${e} ${D(f)} ${D(c)}V${D(o)}`}}let h=u||d||`Top`,g=n[`border${h}Style`];return O(`path`,{d:m,fill:`none`,stroke:k(n[`border${h}Color`]),"stroke-width":a,"stroke-dasharray":g===`dashed`?`${a*3} ${a*2}`:g===`dotted`?`0 ${a*2}`:``,"stroke-linecap":g===`dotted`?`round`:``})}function uo(e,t,n){let r=getComputedStyle(e),i=t(e),a=parseFloat(r.borderTopWidth),o=i.right-i.left,s=r.borderTopLeftRadius.endsWith(`%`)?o*parseFloat(r.borderTopLeftRadius)/100:parseFloat(r.borderTopLeftRadius),c=co(r.borderTopColor)?n?.gradient&&`url(#${n.gradient(i)})`:k(r.borderTopColor);return O(`rect`,{x:i.left+a/2,y:i.top+a/2,width:o-a,height:i.bottom-i.top-a,rx:Math.max(0,Math.min(s,o/2)-a/2),fill:n?.fill??k(r.backgroundColor),stroke:c||``,"stroke-width":c?a:``,"stroke-dasharray":c&&r.borderTopStyle===`dashed`?`${a*3} ${a*2}`:``,filter:n?.filter(r)??``})}function fo(e,t){let n=getComputedStyle(e),{left:r,top:i,right:a,bottom:o}=t(e),s=parseFloat(n.borderLeftWidth),c=s||parseFloat(n.borderRightWidth);if(!c)return``;let l=Math.min(parseFloat(n.borderTopLeftRadius)||0,(a-r)/2,(o-i)/2),[u,d]=s?[r,1]:[a,-1],[f,p]=[D(u+d*l),D(u+d*c)],m=Math.max(0,l-c),h=(e,t,n,r)=>`A${D(e)} ${D(l)} 0 0 ${Number(t)} ${D(n)} ${D(r)}`,g=m?`${h(m,s>0,p,o-l)}V${D(i+l)}${h(m,s>0,f,i)}`:`H${p}V${D(i)}H${f}`;return O(`path`,{d:`M${f} ${D(i)}${h(l,s===0,u,i+l)}V${D(o-l)}${h(l,s===0,f,o)}${g}Z`,fill:k(n[s?`borderLeftColor`:`borderRightColor`])})}var po=new Intl.Segmenter(void 0,{granularity:`grapheme`}),mo=({left:e,top:t,right:n,bottom:r})=>({x:(e+n)/2,y:(t+r)/2}),ho=new WeakMap;function go(e,t,n){let{x:r,y:i}=mo(n(e)),a=e.ownerDocument.createRange(),o=[];for(let{segment:e,index:r}of po.segment(t.data)){a.setStart(t,r),a.setEnd(t,r+e.length);let i=n(a),s=o.at(-1);(i.right!==i.left||e.trim())&&(!s||i.top>s.top+(s.bottom-s.top)/2?o.push({...i,text:e}):(s.text+=e,e.trim()&&(s.left=Math.min(s.left,i.left))))}return o.map(e=>({text:e.text,left:e.left-r,right:e.right-r,top:e.top-i,bottom:e.bottom-i}))}function _o(e,t){let n=e.firstChild;if(n?.nodeType!==Node.TEXT_NODE)return``;let r=getComputedStyle(e),i=ho.get(e)??go(e,n,t);ho.set(e,i);let{x:a,y:o}=mo(t(e)),s=e=>{let t=sa(e).replace(/\s+/g,` `).trimEnd();return r.textTransform===`uppercase`?t.toLocaleUpperCase(document.documentElement.lang):t};ao.font=`${r.fontWeight} ${r.fontSize} ${r.fontFamily}`;let{fontBoundingBoxAscent:c,fontBoundingBoxDescent:l}=ao.measureText(`x`);return i.map(e=>({left:a+e.left,top:o+e.top,bottom:o+e.bottom,text:s(e.text)})).filter(({text:e})=>e).map(e=>O(`text`,{x:e.left,y:(e.top+e.bottom+c-l)/2,"font-family":r.fontFamily.replaceAll(`"`,`'`),"font-size":parseFloat(r.fontSize),"font-weight":r.fontWeight===`400`?``:r.fontWeight,"font-style":r.fontStyle===`normal`?``:r.fontStyle,"letter-spacing":r.letterSpacing===`normal`?``:parseFloat(r.letterSpacing),"text-decoration":r.textDecorationLine===`none`?``:r.textDecorationLine,fill:k(r.color)},E(e.text))).join(``)}function es(e,t){let n=e.querySelector(`svg`);if(!n)return _o(e,t);let r=getComputedStyle(n),i=t(n);return O(`path`,{d:n.firstElementChild?.getAttribute(`d`)??``,transform:`translate(${D(i.left)} ${D(i.top)}) scale(${D((i.right-i.left)/24*100)/100})`,fill:`none`,stroke:k(r.stroke),"stroke-width":parseFloat(r.strokeWidth),"stroke-linecap":`round`,"stroke-linejoin":`round`})}function ts(e,[t,n],r,i){let a={width:r,height:i};if(e===`gradient`){let e=160*Math.PI/180,[o,s]=[Math.sin(e),-Math.cos(e)],c=(r*Math.abs(o)+i*Math.abs(s))/2;return O(`linearGradient`,{id:`roadmap-ground`,gradientUnits:`userSpaceOnUse`,x1:r/2-o*c,y1:i/2-s*c,x2:r/2+o*c,y2:i/2+s*c},O(`stop`,{offset:0,"stop-color":t})+O(`stop`,{offset:1,"stop-color":n}))+O(`rect`,{...a,fill:`url(#roadmap-ground)`})}let o=e=>Array.from({length:Math.ceil(e/24)},(e,t)=>t*24+.5),s=e===`grid`&&O(`path`,{d:`${o(i).map(e=>`M0 ${e}H${r}`).join(``)}${o(r).map(e=>`M${e} 0V${i}`).join(``)}`,stroke:n,"stroke-width":1});return O(`rect`,{...a,fill:t})+(s||``)}function ns(e,t,n){let r=e.querySelector(`ol`),i=e.getBoundingClientRect(),a=e=>{let t=e.getBoundingClientRect();return{left:t.left-i.left,top:t.top-i.top,right:t.right-i.left,bottom:t.bottom-i.top}},o=[],s=r.appendChild(r.ownerDocument.createElement(`i`)),c=e=>(s.style.color=`var(${e})`,k(getComputedStyle(s).color)),[l,u,d]=[`--border-from`,`--border-to`,`--card-bg`].map(c),{ground:f}=t.card,p=f===`none`?[k(getComputedStyle(e).backgroundColor),``]:[c(`--ground`),c(`--ground-2`)];s.remove();let m=({left:e,top:t,right:n,bottom:r})=>{let i=(n-e+r-t)/4,a=(e+n)/2,s=(t+r)/2,c=`roadmap-border-${o.length+1}`;return o.push(O(`linearGradient`,{id:c,gradientUnits:`userSpaceOnUse`,x1:a-i,y1:s-i,x2:a+i,y2:s+i},O(`stop`,{offset:0,"stop-color":l})+O(`stop`,{offset:1,"stop-color":u}))),c},h=new Map,g=(e,t=n)=>{if(!h.has(e)){let n=`roadmap-shadow${h.size?`-${h.size+1}`:``}`;o.push(O(`filter`,{id:n,filterUnits:`userSpaceOnUse`,"color-interpolation-filters":`sRGB`,...t},e)),h.set(e,`url(#${n})`)}return h.get(e)??``},_=(e,t)=>{let[n,r,i]=[...e.matchAll(/(-?[\d.]+)px/g)].map(e=>Number(e[1])),a=e.replace(/\s*-?[\d.]+px/g,``).trim();return O(`feDropShadow`,{dx:n,dy:r,stdDeviation:i*t,"flood-color":k(a),"flood-opacity":so(a)[3]/255})},v=e=>[...e.matchAll(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g)].map(([,e])=>_(e,1)).join(``),y={fill:d,gradient:t.card.border===`gradient`?m:void 0,filter:({boxShadow:e,filter:t})=>{let n=(e===`none`?``:_(e,.5))+v(t);return n&&g(n)}};return{at:a,defs:o,filterOf:g,lights:v,text:e=>_o(e.querySelector(`a`)??e,a),ground:(e,t)=>f===`none`?O(`rect`,{width:`100%`,height:`100%`,fill:p[0]}):ts(f,p,e,t),card:e=>uo(e,a,y),box:e=>uo(e,a),line:e=>lo(e,a),stripe:e=>fo(e,a),icon:e=>uo(e,a)+es(e,a),date:e=>co(getComputedStyle(e).backgroundColor)?``:uo(e,a)}}var rs=e=>e.getClientRects().length>0;function is(e,t){let n=e.getBoundingClientRect().top,r=[...e.querySelectorAll(`article`)].filter(rs),i=e.querySelector(`ol`);return Math.ceil(Math.max(0,...r.map(e=>e.getBoundingClientRect().bottom-n))+(ro(t)||parseFloat(getComputedStyle(i).paddingBottom)))}function as(e,t,n){return io(e,t,n,e=>{let r=ns(e,t,{x:0,y:0,width:`100%`,height:`100%`}),i=(t,n)=>(typeof t==`string`?[...e.querySelectorAll(t)].filter(rs):t).map(n),a=[...e.querySelectorAll(`li > x-before, li > x-after`)].filter(rs),o=e=>e.parentElement?.dataset.state===`done`,s=is(e,t),c=n+2*ro(t),l=r.ground(c,s),u=i(`article`,r.card);return[`<svg xmlns="http://www.w3.org/2000/svg" width="${c}" height="${s}" viewBox="0 0 ${c} ${s}">`,l,r.defs.length&&`<defs>${r.defs.join(``)}</defs>`,...i(a.filter(e=>!o(e)),r.line),...i(a.filter(o),r.line),...i(`article > x-before`,r.line),...u,...i(`article > x-after`,r.stripe),...i(`small`,r.date),...i(`.roadmap-number, small, h3, p`,r.text),...i(`.roadmap-icon`,r.icon),...i(`.roadmap-dot`,r.box),`</svg>
`].filter(Boolean).join(`
`)})}var os={png:async(...e)=>{_a(await eo(as(...e)),`roadmap.png`)},svg:(...e)=>{_a(new Blob([as(...e)],{type:`image/svg+xml`}),`roadmap.svg`)},pdf:(...e)=>{to(as(...e))}},A=t=>e(`form`).elements.namedItem(t),ss=e=>Array.from(e),cs=e=>e instanceof HTMLInputElement&&e.type===`checkbox`;function ls(e){let t=A(e);return cs(t)?t.checked:t.value}function us(e,t){let n=A(e);n instanceof RadioNodeList?ss(n).forEach(e=>{e.checked=e.value===t}):n.type===`checkbox`?n.checked=t===!0:n.value=String(t)}function ds(e,t){if(x(e))return ue(e,t);let n=A(e);return cs(n)?typeof t==`boolean`:n instanceof HTMLInputElement&&n.getAttribute(`type`)===`color`?typeof t==`string`&&/^#[0-9a-f]{6}$/.test(t):n instanceof HTMLInputElement?t===``||typeof t==`string`&&s(t):typeof t==`string`&&ss(n).some(e=>e.value===t)}var{texts:j,build:fs}=JSON.parse(e(`page-data`).textContent),ps=e=>j[e]??``,ms=(()=>{try{return window.top!==window&&window.top?.location.href===void 0}catch{return!0}})(),hs=()=>localStorage,M=()=>sessionStorage;function N(e,t=hs){try{return t().getItem(e)}catch{return null}}function P(e,t,n=hs){if(ms)return!1;try{return t===null?n().removeItem(e):n().setItem(e,t),!0}catch{return!1}}var gs=`roadmap-generator-tailwind`;function _s(){try{return ci(JSON.parse(N(`roadmap-generator-tailwind`)??`null`))}catch{return ei}}var ec=_s(),tc=()=>ec,nc=()=>{ec=_s()};function rc(e){return ec=e,P(gs,e===ei?null:JSON.stringify(e))}var ic=[`path-line`,`path-point`,`path-icons`,`path-icons-stay`,`path-cards`,`path-cards-stay`,`path-draw`,`path-appear`,`path-smooth`,`path-now`],ac=[`theme`,`accent`,`accented`,`motion`,`appear`,`steps-script`,...ic,`numbers`,`unit`,`className`,...gt],F={desktop:Object.fromEntries(de.filter(e=>!ne(e)).map(e=>[e,ls(e)])),tablet:{},phone:{}},oc=`desktop`,I=()=>oc,sc=e=>{oc=e},cc=e=>he(F,e),lc=()=>ds(`className`,A(`className`).value)?A(`className`).value:``,uc=()=>A(`unit`).value,dc=()=>Object.fromEntries(gt.map(e=>[e,A(e).value])),fc=()=>A(`motion`).value,pc=()=>A(`appear`).value,mc=()=>Object.fromEntries(ic.map(e=>[e,ls(e)===!0]));function L(){let t=C.map(cc);return{className:lc()||`roadmap`,devices:t,icon:t.some(e=>e[`show-icon`]),dot:t.some(e=>e[`show-dot`]),theme:A(`theme`).value,card:dc(),accent:A(`accent`).value,accentIcons:A(`accented`).value===`icons`,animate:fc()===`steps`,animateScript:ls(`steps-script`)===!0,appear:pc(),path:fc()===`path`?function(){let e=mc();return{line:e[`path-line`],point:e[`path-point`],icons:e[`path-icons`],iconsStay:e[`path-icons-stay`],cards:e[`path-cards`],cardsStay:e[`path-cards-stay`],draw:e[`path-draw`],appear:e[`path-appear`],smooth:e[`path-smooth`],untilNow:e[`path-now`]}}():null,numbers:A(`numbers`).value,unit:uc(),tailwind:tc(),links:[...e(`steps`).querySelectorAll(`[name="link"]`)].some(e=>ia(e.value)!==``),doneText:j.done}}var R={branch:!0,stroke:`solid`,"show-icon":!0,shape:`50%`,"show-dot":!1},hc={...R,shape:`.75rem`,"icon-corner":`0`},gc={rose:{theme:`dark`,accent:`#ffb0d0`,accented:`icons`,desktop:{layout:`tight`,line:`side`,branch:!0,stroke:`solid`,thickness:`2`,radius:`24`,"show-icon":!0,shape:`50%`,"show-dot":!0,"dot-size":`10`}},indigo:{theme:`light`,accent:`#4f46e5`,accented:`icons`,desktop:{layout:`tight`,line:`side`,branch:!0,stroke:`solid`,thickness:`2`,radius:`24`,"show-icon":!0,shape:`50%`,"show-dot":!0,"dot-size":`10`}},minimal:{theme:`light`,accent:`#18181b`,accented:`icons`,desktop:{layout:`left`,line:`spine`,branch:!0,stroke:`solid`,thickness:`2`,radius:`14`,"show-icon":!1,shape:`50%`,"show-dot":!0,"dot-size":`12`}},night:{theme:`dark`,accent:`#60a5fa`,accented:`icons`,desktop:{layout:`sides`,line:`flow`,branch:!0,stroke:`dashed`,thickness:`2`,radius:`28`,"show-icon":!0,shape:`50%`,"show-dot":!0,"dot-size":`8`}},forest:{theme:`light`,accent:`#15803d`,accented:`icons`,desktop:{layout:`tight`,line:`spine`,branch:!0,stroke:`solid`,thickness:`3`,radius:`14`,"show-icon":!0,shape:`.75rem`,"show-dot":!0,"dot-size":`12`}},coral:{theme:`light`,accent:`#e11d48`,accented:`icons`,desktop:{layout:`tight`,line:`flow`,branch:!1,stroke:`dotted`,thickness:`3`,radius:`40`,"show-icon":!0,shape:`50%`,"show-dot":!1,"dot-size":`8`}},violet:{theme:`dark`,accent:`#c084fc`,accented:`icons`,desktop:{layout:`cards`,line:`flow`,branch:!0,stroke:`solid`,thickness:`2`,radius:`14`,"show-icon":!0,shape:`50%`,"show-dot":!0,"dot-size":`8`}},gradient:{theme:`dark`,accent:`#f0abfc`,accented:``,desktop:{...R,layout:`sides`,line:`flow`,align:`center`,thickness:`6`,radius:`48`,"icon-size":`72`,"icon-border":`0`,"card-radius":`34`,"card-padding":`24`,"card-padding-x":`30`,"border-width":`3`,"title-size":`24`,"date-space":`12`,gap:`8`},tablet:{"icon-size":`60`,"title-size":`20`},phone:{"icon-size":`44`,"card-padding":`18`,"card-padding-x":`20`,gap:`16`,"ground-space":`16`},card:{ground:`gradient`,"ground-dark":`#2a1040`,"ground2-dark":`#0f0a1f`,border:`gradient`,"bg-dark":`#1b1026`,"from-dark":`#fb7185`,"to-dark":`#8b5cf6`,"line-dark":`#6b3f8f`,"icon-fill":`started`,date:`pill`}},business:{theme:`light`,accent:`#1e40af`,accented:``,numbers:`card`,desktop:{...R,"show-icon":!1,layout:`left`,line:`spine`,thickness:`4`,radius:`0`,"card-radius":`0`,"card-padding":`16`,"card-padding-x":`24`,"number-size":`48`,"text-size":`15`,"title-size":`19`,gap:`8`,"stripe-size":`8`},phone:{"number-size":`32`,"card-padding-x":`20`},card:{border:`none`,"bg-light":`#e8eef8`,"line-light":`#b4c3e6`,"text-light":`#0f172a`,stripe:`near`}},blueprint:{theme:`dark`,accent:`#7dd3fc`,accented:``,desktop:{...hc,layout:`right`,line:`side`,align:`center`,stroke:`dashed`,thickness:`2`,radius:`0`,"icon-size":`44`,"card-radius":`0`,"card-padding":`16`,"text-size":`14`,"date-size":`12`,gap:`24`,"card-space":`32`,"ground-radius":`0`},phone:{"card-space":`0`,"icon-size":`36`,"ground-space":`16`},card:{ground:`grid`,"ground-dark":`#0b2a4a`,"ground2-dark":`#1c3957`,border:`dashed`,"bg-dark":`#0b2a4a`,"edge-dark":`#3f7ba6`,"line-dark":`#3f7ba6`,"text-dark":`#e0f2fe`,font:`mono`,"title-case":`upper`}},paper:{theme:`light`,accent:`#b45309`,accented:``,desktop:{...R,layout:`tight`,line:`flow`,branch:!1,stroke:`dotted`,thickness:`6`,radius:`40`,"show-dot":!0,"dot-size":`14`,"icon-size":`56`,"icon-border":`0`,"glyph-size":`36`,"card-radius":`2`,"card-padding":`28`,shadow:`20`,"shadow-y":`10`,"title-size":`28`,"text-size":`17`,"border-width":`0`},tablet:{"title-size":`22`,"card-padding":`20`},phone:{"icon-size":`44`,"ground-space":`16`},card:{ground:`plain`,"ground-light":`#efe3cb`,border:`none`,"bg-light":`#fffaf0`,"line-light":`#d6a55c`,"text-light":`#3b2d18`,font:`serif`,date:`italic`}},soft:{theme:`light`,accent:`#0f766e`,accented:``,desktop:{...R,layout:`cards`,line:`spine`,thickness:`8`,"icon-size":`68`,"icon-border":`0`,"card-radius":`40`,"card-padding":`22`,"card-padding-x":`40`,"title-size":`24`,shadow:`28`,"shadow-y":`10`,gap:`0`,"ground-radius":`40`},phone:{"icon-size":`56`,"card-padding-x":`20`,"card-radius":`28`,"ground-radius":`28`,"ground-space":`16`},card:{ground:`plain`,"ground-light":`#e9fbf7`,border:`none`,"line-light":`#a7e3d7`,"text-light":`#134e4a`,"text-align":`center`,"icon-fill":`started`}},contrast:{theme:`light`,accent:`#0a0a0a`,accented:``,numbers:`icon`,desktop:{...hc,layout:`sides`,line:`spine`,align:`center`,thickness:`8`,radius:`0`,"icon-size":`68`,"icon-border":`0`,"card-radius":`0`,"border-width":`3`,"title-size":`28`,"card-padding":`20`,gap:`0`,shadow:`8`,"ground-radius":`0`},tablet:{"icon-size":`52`,"title-size":`22`},phone:{"icon-size":`40`,gap:`24`,"ground-space":`16`},card:{ground:`plain`,"ground-light":`#facc15`,"edge-light":`#0a0a0a`,"line-light":`#b8930a`,"text-light":`#0a0a0a`,"shadow-kind":`hard`,"title-weight":`900`,"icon-fill":`started`}},beam:{theme:`dark`,accent:`#22d3ee`,accented:``,motion:`path`,appear:`sides`,desktop:{...R,layout:`tight`,line:`side`,align:`center`,thickness:`1`,radius:`40`,"icon-size":`28`,"icon-border":`1`,"show-dot":!0,"dot-size":`5`,"card-radius":`48`,"card-padding":`20`,"card-padding-x":`36`,"card-space":`40`,gap:`16`},phone:{"card-space":`0`,"card-padding-x":`24`,"card-radius":`28`,"ground-space":`16`},card:{ground:`gradient`,"ground-dark":`#0b3040`,"ground2-dark":`#061016`,"bg-dark":`#0a1c24`,"edge-dark":`#1f4a5a`,"line-dark":`#35606f`}},neon:{theme:`dark`,accent:`#a3e635`,accented:``,motion:`path`,appear:`still`,path:{"path-cards-stay":!0},desktop:{...R,"show-icon":!1,layout:`sides`,line:`spine`,thickness:`4`,"show-dot":!0,"dot-size":`20`,"card-radius":`4`,"border-width":`2`,"card-space":`24`,"title-size":`22`,gap:`0`},phone:{gap:`24`,"card-space":`0`,"ground-space":`16`},card:{ground:`plain`,"ground-dark":`#000000`,"bg-dark":`#050803`,"edge-dark":`#2f3d1f`,"line-dark":`#33421f`,font:`mono`,"title-case":`upper`,mark:`glow`}},aurora:{theme:`dark`,accent:`#2dd4bf`,accented:`icons`,motion:`path`,appear:`sides`,path:{"path-cards":!1,"path-icons-stay":!0},desktop:{...R,layout:`left`,line:`side`,align:`center`,thickness:`3`,radius:`48`,"icon-size":`64`,"icon-border":`2`,"card-radius":`16`,"card-padding":`20`,"card-space":`16`,gap:`20`},phone:{"icon-size":`44`,"card-space":`0`,"ground-space":`16`},card:{ground:`gradient`,"ground-dark":`#0b3b3b`,"ground2-dark":`#231039`,border:`none`,"bg-dark":`#111827`,"line-dark":`#4b5a7a`,palette:`turns`,stripe:`far`,"icon-fill":`started`}},calm:{theme:`light`,accent:`#4d7c5a`,accented:``,motion:`path`,path:{"path-point":!1,"path-cards":!1,"path-draw":!1,"path-appear":!1},desktop:{...R,layout:`tight`,line:`spine`,branch:!1,thickness:`2`,"icon-size":`24`,"icon-border":`2`,"glyph-size":`12`,"card-padding":`0`,"card-padding-x":`0`,"card-radius":`0`,"title-size":`30`,"date-size":`14`,"card-space":`-24`,gap:`24`},phone:{"card-space":`0`,"title-size":`26`,"ground-space":`16`},card:{ground:`plain`,"ground-light":`#f6f3ec`,border:`none`,"bg-light":`#f6f3ec`,"line-light":`#cfd8c8`,"text-light":`#26332a`,font:`serif`,"title-weight":`400`,mark:`title`}},tide:{theme:`light`,accent:`#3b5bdb`,accented:``,motion:`path`,appear:`sides`,path:{"path-point":!1,"path-cards":!1,"path-draw":!1},desktop:{...R,layout:`tight`,line:`spine`,branch:!1,thickness:`3`,"icon-size":`32`,"icon-border":`3`,"glyph-size":`16`,"card-padding":`0`,"card-padding-x":`0`,"card-radius":`0`,"title-size":`30`,"date-size":`14`,"card-space":`-16`,gap:`24`},phone:{"card-space":`0`,"title-size":`26`,"ground-space":`16`},card:{ground:`plain`,"ground-light":`#edf1fb`,border:`none`,"bg-light":`#edf1fb`,"line-light":`#c3cdec`,"text-light":`#1b2440`,"title-weight":`900`,mark:`title`}},thread:{theme:`light`,accent:`#c2410c`,accented:``,motion:`path`,appear:`sides`,path:{"path-cards":!1,"path-icons":!1},desktop:{...R,layout:`sides`,line:`spine`,align:`center`,thickness:`2`,"icon-size":`36`,"icon-border":`2`,"card-radius":`14`,"card-padding":`20`,"title-size":`20`,gap:`0`},phone:{gap:`20`,"ground-space":`16`},card:{ground:`plain`,"ground-light":`#ffffff`,border:`none`,"bg-light":`#fdf3ee`,"line-light":`#f0d3c4`,"text-light":`#3b1d10`}}};fs.gold&&(gc.gold=fs.gold);var _c=[],el=(...e)=>{_c.push(...e)};function z(){_c.forEach(e=>{e()})}var B=(e,n)=>t(`[name="${n}"]`,e),tl=()=>[...e(`steps`).children],nl=(e,t)=>`<button type="button" data-icon="${e}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24"><path d="${hi(e)}"/></svg></button>`,rl=e(`row`).content;t(`.icon-grid`,rl).insertAdjacentHTML(`afterbegin`,`<button type="button" data-icon="" aria-label="${j.noIcon}" title="${j.noIcon}">–</button>`+Object.keys(pi).map(e=>nl(e,ps(`icon_${e}`))).join(``));function il(n={}){let r=t(`li`,rl).cloneNode(!0);return ca.forEach(e=>{B(r,e).value=n[e]??``}),n.icon&&mi(n.icon)?B(r,`symbol`).insertAdjacentHTML(`beforebegin`,nl(n.icon,j.ownIcon)):n.icon&&!hi(n.icon)&&(B(r,`icon`).value=`custom`,B(r,`symbol`).value=n.icon),e(`steps`).append(r),r}var V=()=>tl().map(e=>{let t=t=>sa(B(e,t).value).trim(),n=t(`icon`);return{icon:n===`custom`?t(`symbol`):n,date:t(`date`),title:t(`title`),text:t(`text`),state:t(`state`),link:ia(t(`link`))}}),al={done:j.done,now:j.now};function H(){return{v:1,steps:V(),devices:structuredClone(F),theme:A(`theme`).value,accent:A(`accent`).value,accented:A(`accented`).value,motion:fc(),appear:pc(),"steps-script":ls(`steps-script`)===!0,...mc(),numbers:A(`numbers`).value,unit:uc(),className:lc(),...dc()}}function U(n){let r=tl().findIndex(e=>t(`details`,e).open);e(`steps`).replaceChildren(),n.steps.forEach((e,n)=>{let i=il(e);n===r&&(t(`details`,i).open=!0)}),C.forEach(e=>{F[e]={...n.devices[e]}}),ac.forEach(e=>{us(e,n[e])}),z()}var ol=e=>{let{theme:t,accent:n,accented:r,motion:i,appear:a,numbers:o,devices:s}=e,c=Object.fromEntries(ic.map(t=>[t,e[t]]));return{theme:t,accent:n,accented:r,motion:i,appear:a,"steps-script":e[`steps-script`],...c,numbers:o,devices:s,..._t(e)}},sl={"path-line":!0,"path-point":!0,"path-icons":!0,"path-icons-stay":!1,"path-cards":!0,"path-cards-stay":!1,"path-draw":!0,"path-appear":!0,"path-smooth":!0,"path-now":!1};function cl(e){let{theme:t,accent:n,accented:r,desktop:i,tablet:a,phone:o,card:s,numbers:c=``,motion:l=``,appear:u=`below`,path:d}=gc[e];return{theme:t,accent:n,accented:r,numbers:c,motion:l,appear:u,"steps-script":!1,...sl,...d,...ht,...s,devices:{desktop:{...i},tablet:{...a},phone:{...o}}}}var ll=()=>({v:1,steps:fs.steps.map(e=>({...e,link:``})),unit:`rem`,className:``,...cl(fs.start)}),ul=0,dl=null;function fl(){dl=null,e(`toast`).classList.remove(`on`)}function pl(e){dl===e&&fl()}function W(t,n=null){dl=n,e(`toast-text`).textContent=t,e(`undo`).hidden=!n,e(`toast`).classList.add(`on`),clearTimeout(ul),ul=window.setTimeout(fl,n?8e3:4e3)}e(`undo`).addEventListener(`click`,()=>{let e=dl;fl(),e?.()});var ml=100,G=[],hl=[],K=``,gl=0,_l=!1,eu=()=>void 0;function tu(){e(`step-back`).disabled=G.length===0,e(`step-forward`).disabled=hl.length===0}function nu(){clearTimeout(gl),G=[],hl=[],_l=!1,K=JSON.stringify(H()),tu()}function ru(){clearTimeout(gl);let e=JSON.stringify(H());e!==K&&(G.push(K),G.length>ml&&G.shift(),K=e,hl=[],_l=!1,tu())}function iu(e){ru();let t=_l,n=K;e(),ru(),K!==n&&(t&&G.pop(),_l=!0,tu())}var au=()=>void 0,ou=e=>{au=e};function su(e){ru();let[t,n]=e===`back`?[G,hl]:[hl,G],r=t.pop();if(r===void 0)return;let i=JSON.parse(K),a=JSON.parse(r);n.push(K),_l=!1,K=r,U(a),function(e,t){let n=C.filter(n=>JSON.stringify(e.devices[n])!==JSON.stringify(t.devices[n]));n.length&&!n.includes(`desktop`)&&!n.includes(I())&&au(n[0])}(i,a),tu()}function cu(){su(`back`)}function lu(){su(`forward`)}e(`step-back`).addEventListener(`click`,cu),e(`step-forward`).addEventListener(`click`,lu),addEventListener(`keydown`,e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.matches(`textarea, input:not([type="radio"], [type="checkbox"], [type="range"], [type="color"])`))return;let t=e.code;(t===`KeyZ`||t===`KeyY`)&&(e.preventDefault(),t===`KeyY`||e.shiftKey?lu():cu())});function uu(e,t){ru(),e(),ru(),W(t,cu)}function du(e,t){eu=t,W(e,t)}var fu={tight:`<path class="f" d="M2 2h20v13H2zM34 9h20v13H34zM2 18h20v13H2zM34 25h20v13H34z"/><path d="M28 4v32"/>`,sides:`<path class="f" d="M2 2h20v7H2zM34 11h20v8H34zM2 21h20v7H2zM34 30h20v8H34z"/><path d="M28 4v32"/>`,left:`<path class="f" d="M12 2h42v10H12zM12 15h42v10H12zM12 28h42v10H12z"/><path d="M5 6v27"/>`,right:`<path class="f" d="M2 2h42v10H2zM2 15h42v10H2zM2 28h42v10H2z"/><path d="M51 6v27"/>`,cards:`<path class="f" d="M9 1h38v9H9zM9 15.500h38v9H9zM9 30h38v9H9z"/><path d="M28 10v5.500M28 24.500v5.500"/>`,flow:`<rect x="13" y="2" width="10" height="10" rx="2"/><rect x="33" y="28" width="10" height="10" rx="2"/><path d="M18 12v4q0 4 4 4h12q4 0 4 4v4M2 7h11M43 33h11"/>`,side:`<rect x="8" y="2" width="10" height="10" rx="2"/><rect x="38" y="28" width="10" height="10" rx="2"/><path d="M2 7h6M18 7h6q4 0 4 4v18q0 4 4 4h6M48 33h6"/>`,spine:`<rect x="23" y="2" width="10" height="10" rx="2"/><rect x="23" y="28" width="10" height="10" rx="2"/><path d="M28 12v16M2 7h21M33 33h21"/>`},pu=(e=``)=>`<svg viewBox="0 0 56 40" aria-hidden="true">${fu[e]}</svg>`,mu={desktop:[`${j.desktop}.`,j.desktopText],tablet:[`${j.tablet}.`,j.tabletText],phone:[`${j.phone}.`,j.phoneText]},hu={desktop:null,tablet:{one:j.asDesktop,all:j.allAsDesktop},phone:{one:j.asTablet,all:j.allAsTablet}},gu=e=>de.includes(e);n(`[data-field]`).forEach(e=>{e.insertAdjacentHTML(`beforeend`,`<div class="unfold"><div class="changed"><span></span><button type="button" data-reset="${e.dataset.field}"></button></div></div>`)}),n(`[data-pic]`).forEach(e=>{e.insertAdjacentHTML(`afterbegin`,pu(e.dataset.pic))});var _u=[[`#f2c14e`,j.yellow],[`#fb7185`,j.pink],[`#60a5fa`,j.blue],[`#4ade80`,j.green],[`#c084fc`,j.purple]];e(`swatches`).insertAdjacentHTML(`afterbegin`,_u.map(([e,t])=>`<button type="button" data-color="${e}" style="--c: ${e}" aria-label="${t}" title="${t}"></button>`).join(``));function ed(r,i){let a=pe(i.layout),o=i.layout===`cards`,s=i[`show-icon`],c={line:!o,branch:s&&!o,radius:!o&&(i.line===`side`||i.line===`flow`&&a),shape:s,"icon-size":s,"card-space":!o,"icon-space":s&&(o||ge(i)!==`straight`),"shadow-y":i.shadow!==`0`&&A(`shadow-kind`).value===`soft`,"number-size":A(`numbers`).value===`card`,"stripe-size":A(`stripe`).value!==`none`,"ground-space":A(`ground`).value!==`none`,"ground-radius":A(`ground`).value!==`none`,"glyph-size":s,"icon-corner":s&&i.shape!==`50%`,"icon-border":s||i[`show-dot`],align:s&&!o,"dot-size":i[`show-dot`]};n(`[data-field]`).forEach(e=>{e.hidden=c[e.dataset.field??``]===!1}),e(`more-icons`).hidden=!s&&!i[`show-dot`],t(`[for="icon-space"]`).textContent=o?j.iconToText:j.iconToCard,e(`card-space`).min=String(Math.max(b[`card-space`].min,Math.ceil(_e(i)/4)*4));let l=(e,t)=>`[name="${e}"][value="${t}"]`,u=(e,n,r)=>{t(`label:has(> ${l(e,n)})`).hidden=r};u(`layout`,`tight`,r===`phone`),u(`layout`,`sides`,r===`phone`),u(`line`,`spine`,s&&!a),t(l(`line`,`flow`)).disabled=!s,e(`flow-note`).hidden=s||o,e(`layout-note`).hidden=r!==`phone`,e(`align-note`).hidden=!(s&&i.layout===`tight`)}function td(){let r=I(),i=cc(r);ed(r,i),de.forEach(e=>{us(e,i[e])});let a=uc();te.forEach(e=>{t(`[data-size="${e}"]`).value=ce(e,i[e],a)});let o=F[r],s=hu[r];n(`[data-field]`).forEach(e=>{let n=t(`.unfold`,e),r=e.dataset.field??``;n.classList.toggle(`on`,r in o&&(s!==null||ne(r))),t(`span`,n).textContent=s?j.changedHere:j.ownValue,t(`button`,n).textContent=`↺ ${s?s.one:j.asAuto}`}),[e(`scope-name`).textContent,e(`scope-text`).textContent]=mu[r],s&&(t(`button`,e(`scope-reset`)).textContent=`↺ ${s.all}`),e(`scope-reset`).classList.toggle(`on`,s!==null&&Object.keys(o).length>0),n(`[name="device"]`).forEach(e=>{let n=e.dataset.device,i=n!==`desktop`&&Object.keys(F[n]).length>0,a=t(`label:has(> [data-device="${n}"])`);e.checked=n===r,a.classList.toggle(`own`,i),a.title=i?j.ownSettings:``});let c=A(`border`).value;n(`[data-border]`).forEach(e=>{e.classList.toggle(`on`,e.dataset.border?.split(` `).includes(c)===!0)});let l=A(`ground`).value,u={shadow:i.shadow!==`0`,ground:l!==`none`,ground2:l===`gradient`||l===`grid`,turns:A(`palette`).value===`turns`};n(`[data-when]`).forEach(e=>{e.classList.toggle(`on`,u[e.dataset.when??``])});let d=A(`accent`).value;n(`[data-color]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.color===d))})}e(`form`).addEventListener(`input`,e=>{let{name:t}=e.target;gu(t)&&Object.assign(F[I()],{[t]:ls(t)}),z()});function nd(t,n){let r=t.dataset.size??``;if(!x(r))return;let i=le(r,n,uc());i===null?W(j.sizeWrong):Number(i)!==Number(cc(I())[r])&&Object.assign(F[I()],{[r]:i}),e(`form`).dispatchEvent(new Event(`input`,{bubbles:!0}))}n(`[data-size]`).forEach(e=>{e.addEventListener(`input`,e=>{e.stopPropagation()}),e.addEventListener(`focus`,()=>{e.select()}),e.addEventListener(`change`,()=>{nd(e,e.value)}),e.addEventListener(`keydown`,({key:t})=>{t===`Enter`&&nd(e,e.value)}),e.addEventListener(`keydown`,t=>{let n=e.dataset.size??``,r={ArrowUp:1,ArrowDown:-1}[t.key];r&&x(n)&&(t.preventDefault(),nd(e,`${Number(cc(I())[n])+r*b[n].step}px`))})}),e(`form`).addEventListener(`submit`,e=>{e.preventDefault()}),e(`pane-look`).addEventListener(`click`,e=>{let t=e.target.dataset.reset,n=I();t&&(n!==`desktop`||ne(t))&&uu(()=>{F[n]=t===`all`?{}:Object.fromEntries(Object.entries(F[n]).filter(([e])=>e!==t)),z()},j.ownRemoved)}),e(`swatches`).addEventListener(`click`,e=>{let{color:t}=e.target.dataset;t&&(us(`accent`,t),z())});var rd=()=>Number(e(`width`).value);function id(){let t=getComputedStyle(e(`stage`)),n=e(`stage`).clientWidth-parseFloat(t.paddingLeft)-parseFloat(t.paddingRight),r=rd(),i=getComputedStyle(e(`preview`)),a=r+parseFloat(i.paddingLeft)+parseFloat(i.paddingRight);e(`preview`).style.width=`${a}px`,n>0&&(e(`preview`).style.zoom=String(Math.min(1,n/a))),e(`width-value`).value=`${r} px`,e(`picture-width`).value=`${r} px`,function(e){e!==I()&&(sc(e),td())}(fe(r))}function ad(t){e(`width`).value=t,id()}new ResizeObserver(()=>requestAnimationFrame(id)).observe(e(`stage`)),e(`width`).addEventListener(`input`,id),e(`preview`).addEventListener(`click`,e=>{r(e,`a`)&&e.preventDefault()}),n(`[name="tab"]`).forEach(e=>{e.addEventListener(`change`,id)}),n(`[name="device"]`).forEach(e=>{e.addEventListener(`change`,()=>{ad(e.value)})});var od=(function(){let e=typeof document<`u`&&document.createElement(`link`).relList;return e&&e.supports&&e.supports(`modulepreload`)?`modulepreload`:`preload`})(),sd=function(e,t){return new URL(e,t).href},cd={},ld={},ud=function(e){return e.pathname.endsWith(`.css`)},dd=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},fd=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=sd(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=ud(i);return dd(cd,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?ld[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:od,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete ld[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(ld[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},pd=e(`video-view`),md=()=>fd(()=>import(`./video-DE0bEPZm.js`),[],import.meta.url),hd=e=>t(`[name="${e}"]:checked`).value,gd=()=>hd(`video-size`),_d=()=>Number(hd(`video-length`))*1e3,ef=new AbortController;function tf(){return ef.abort(),(ef=new AbortController).signal}function nf(t){e(`video-making`).classList.toggle(`on`,t),e(`video-choice`).inert=t,e(`video-progress`).value=0}function rf(){ef.abort(),nf(!1)}var af=()=>new Promise(e=>{requestAnimationFrame(e)});async function of(t=!1){let n=tf(),{FORMATS:r,findEncoder:i,openScene:a,paint:o}=await md();if(n.aborted)return;let{width:s,height:c}=r[gd()],l=Math.min(1,1280/Math.max(s,c));Object.assign(pd,{width:Math.round(s*l),height:Math.round(c*l)});let u=await a(V(),L(),gd(),_d());try{let r=await i(s,c);if(e(`video-none`).classList.toggle(`on`,!r),e(`make-video`).disabled=!r,t){await o(pd,sf(u,_d()));return}let a=performance.now();for(let e=0;e<_d();e=await af()-a)n.throwIfAborted(),await o(pd,u.draw(Math.max(0,e)));await o(pd,u.draw(_d()))}catch(e){if(e!==n.reason)throw e}finally{u.close()}}function sf(e,t){for(let n=0;n<t;n+=40)e.draw(n);return e.draw(t)}async function cf(){let t=tf(),n;nf(!0);try{let{encode:r,openScene:i}=await md();n=await i(V(),L(),gd(),_d());let{file:a,type:o}=await r(n,_d(),t=>{e(`video-progress`).value=t,e(`video-part`).value=`${String(Math.floor(t*100))}%`},t);_a(a,`roadmap.${o}`)}catch{t.aborted||W(j.videoFailed)}finally{n?.close(),t.aborted||nf(!1)}}var lf=e=>{of(e).catch(()=>{W(j.videoFailed)})},uf=()=>{lf(i.matches)};e(`video-choice`).addEventListener(`change`,uf),e(`play-video`).addEventListener(`click`,()=>{lf(!1)}),e(`make-video`).addEventListener(`click`,()=>{cf()}),e(`stop-video`).addEventListener(`click`,rf);var df=e(`code`),ff=e(`export`),pf=e=>t(`[name="${e}"]:checked`).value;function mf(){let n=v(L());e(`format-js`).hidden=!n,!n&&t(`[name="format"][value="js"]`).checked&&(t(`[name="format"][value="html"]`).checked=!0),df.value=ga[pf(`format`)](V(),L())}e(`formats`).addEventListener(`input`,mf),A(`className`).addEventListener(`input`,z);async function hf(){try{await navigator.clipboard.writeText(df.value)}catch{df.select(),W(j.copyFailed);return}e(`copy`).textContent=j.copied,setTimeout(()=>{e(`copy`).textContent=j.copy},1500)}e(`copy`).addEventListener(`click`,()=>{hf()});var gf=e(`picture-view`);function _f(){let t=pf(`picture`)===`pdf`;e(`save-picture`).textContent=t?j.savePdf:j.savePicture.replace(`{type}`,pf(`picture`).toUpperCase()),e(`pdf-note`).classList.toggle(`on`,t)}async function ep(){try{await os[pf(`picture`)](V(),L(),rd())}catch{W(j.pictureFailed)}}e(`picture-formats`).addEventListener(`change`,_f),e(`save-picture`).addEventListener(`click`,()=>{ep()});function tp(){let e=pf(`export`);n(`[data-export]`,ff).forEach(t=>{t.hidden=t.dataset.export!==e}),rf(),e===`picture`&&(URL.revokeObjectURL(gf.src),gf.src=URL.createObjectURL(new Blob([as(V(),L(),rd())],{type:`image/svg+xml`}))),e===`video`&&uf()}e(`export-parts`).addEventListener(`change`,tp),e(`open-code`).addEventListener(`click`,()=>{ff.showModal(),ff.append(e(`toast`)),_f(),tp()}),e(`close-code`).addEventListener(`click`,()=>{ff.close()}),ff.addEventListener(`click`,e=>{e.target===ff&&ff.close()}),ff.addEventListener(`close`,()=>{rf(),e(`app`).append(e(`toast`))});var np=e=>typeof e==`object`&&e?e:{};function rp(e,t){let n=np(t);return Object.fromEntries(e.filter(e=>ds(e,n[e])).map(e=>[e,n[e]]))}var ip={box:`layers`,key:`shield`,phone:`message`,play:`rocket`,chart:`trend`};function ap(e){let t=np(e),n=(e,n)=>{let r=t[e];return typeof r==`string`?sa(r.slice(0,n)):``},r=n(`icon`,16),i=n(`state`,4);return{icon:typeof t.icon==`string`&&mi(t.icon)?t.icon:Object.hasOwn(ip,r)?ip[r]:r,date:n(`date`,60),title:n(`title`,200),text:n(`text`,1e3),state:[`now`,`done`].includes(i)?i:``,link:ia(n(`link`,1500))}}function op(e){let t=np(e);if(t.v!==1||!Array.isArray(t.steps))return null;let n=ll(),r=np(t.devices),i=rp(de,r.desktop);return{...n,...t.animate===!0?{motion:`steps`}:{},...rp(ac,t),steps:t.steps.map(ap),devices:{desktop:Object.fromEntries(Object.entries({...n.devices.desktop,...i}).filter(([e])=>e in i||!x(e))),tablet:rp(de,r.tablet),phone:rp(de,r.phone)}}}function sp(e){try{return op(JSON.parse(e??`null`))}catch{return null}}var cp=fs.steps.slice(0,4).map((e,t)=>({...e,state:[`done`,`done`,`now`,``][t],link:``}));function lp(e,t){let n=C.map(t=>he(e.devices,t));return{className:t,devices:n,icon:n.some(e=>e[`show-icon`]),dot:n.some(e=>e[`show-dot`]),theme:e.theme,card:_t(e),accent:e.accent,accentIcons:e.accented===`icons`,numbers:e.numbers,animate:!1,animateScript:!1,appear:e.appear,path:null,unit:`rem`,tailwind:ei,links:!1,doneText:``}}var up=(e,t)=>`tile-${e}-${t}`;function dp(e,t){let n=`tiles-${e}`,r=document.getElementById(n)??document.head.appendChild(Object.assign(document.createElement(`style`),{id:n}));r.textContent=t.map((t,n)=>hn(lp(t,up(e,n)))).join(`
`)}var fp=({theme:e,motion:t})=>[e===`inherit`?`dark light`:e,t&&`motion`].filter(Boolean).join(` `);function pp(e,t,n,r,i){let a=da(cp,lp(n,up(e,t)));return`<button type="button" ${r}><span class="tile-look${n.ground===`none`?``:` has-ground`}" style="color-scheme: ${n.theme===`inherit`?`light dark`:n.theme}" inert aria-hidden="true"><span class="tile-roadmap">${a}</span>${n.motion&&`<span class="tile-motion">▶</span>`}</span><span class="tile-name">${i}</span></button>`}var mp=fs.presets.map(cl);dp(`preset`,mp),e(`presets`).innerHTML=fs.presets.map((e,t)=>pp(`preset`,t,mp[t],`data-preset="${e}" data-kinds="${fp(mp[t])}"`,E(ps(`preset_${e}`)))).join(``),e(`presets`).addEventListener(`click`,e=>{let t=r(e,`[data-preset]`)?.dataset.preset;t&&uu(()=>{U({...H(),...cl(t)})},j.styleApplied)});var hp=`roadmap-generator-styles`,gp=100;function _p(e){if(typeof e!=`object`||!e||!(`name`in e)||typeof e.name!=`string`)return[];let t=e.name.trim().slice(0,40),n=op({...e,v:1,steps:[]});return t&&n?[{name:t,...ol(n)}]:[]}var em=e=>Array.isArray(e)?e.flatMap(_p).slice(0,gp):[];function tm(){try{return em(JSON.parse(N(hp)??`[]`))}catch{return[]}}function nm(e){return e.length>gp||!P(hp,e.length?JSON.stringify(e):null)?(W(j.styleFailed),!1):(rm(),!0)}function rm(){let t=tm();e(`own-styles`).hidden=!t.length,dp(`own`,t),e(`own-styles`).innerHTML=t.map((e,t)=>{let n=E(e.name);return`<div class="own-style" data-kinds="${fp(e)}">${pp(`own`,t,e,`data-style="${n}"`,n)}<button type="button" class="style-remove" data-remove-style="${n}" aria-label="${E(j.styleRemove)}: ${n}" title="${E(j.styleRemove)}">×</button></div>`}).join(``)}var im=e(`style-name`);function am(){let t=im.value.trim();if(!t){im.focus();return}let n=tm(),r={name:t,...ol(H())},a=n.find(e=>e.name===t),o=a?n.map(e=>e.name===t?r:e):[...n,r];if(!nm(o))return;im.value=``,W(a?j.styleUpdated:j.styleSaved,()=>{let e=JSON.stringify(em([r]));nm(tm().flatMap(t=>JSON.stringify([t])===e?a?[a]:[]:[t]))});let s=e(`own-styles`).children[o.indexOf(r)];i.matches||s.animate([{opacity:0,scale:.9},{opacity:1,scale:1}],{duration:200,easing:`ease-out`})}function om(e){let t=tm(),n=t.findIndex(t=>t.name===e);n!==-1&&nm(t.toSpliced(n,1))&&W(j.styleRemoved,()=>{let r=tm();r.some(t=>t.name===e)||nm(r.toSpliced(n,0,t[n]))})}e(`style-save`).addEventListener(`click`,am),im.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),am())}),e(`own-styles`).addEventListener(`click`,e=>{let{style:t,removeStyle:n}=r(e,`button`)?.dataset??{},i=tm().find(e=>e.name===t);i&&uu(()=>{U({...H(),...ol(i)})},j.styleApplied),n&&om(n)}),addEventListener(`storage`,e=>{e.key===hp&&rm()});function sm(e,t){let n=[...e],r=(e,t)=>JSON.stringify(ol(e))===JSON.stringify(ol(t));return t.forEach(e=>{let{name:t}=e,i=()=>n.some(n=>n.name===t&&!r(n,e));for(let n=2;i();n+=1)t=`${e.name.slice(0,34)} (${n})`;n.some(e=>e.name===t)||n.push({...e,name:t})}),n}var cm=2e6;async function lm(e){if(e.size>cm)return null;try{return JSON.parse(await e.text())}catch{return null}}async function um(e){let t=await lm(e),n=op(t?.roadmap);if(!n){W(j.fileBroken);return}if(n.steps.length>100){W(j.tooManySteps);return}let r=tm(),i=sm(r,em(t?.styles));uu(()=>{U(n)},i.length===r.length||nm(i)?i.length>r.length?j.fileOpenedStyles:j.fileOpened:j.fileOpenedNoStyles)}function dm(){let e={app:`css-timeline-generator`,v:1,roadmap:H(),styles:tm()};_a(new Blob([JSON.stringify(e,null,2)],{type:`application/json`}),`roadmap.json`),e.roadmap.steps.length>100&&W(j.tooManySteps)}e(`save-file`).addEventListener(`click`,dm);var fm=e(`file`);e(`open-file`).addEventListener(`click`,()=>{fm.click()}),fm.addEventListener(`change`,()=>{let e=fm.files?.[0];e&&um(e).finally(()=>{fm.value=``})});var pm=CSS.supports(`animation-timeline: view()`),mm=()=>!i.matches&&(fc()===`path`||pm||L().animateScript),hm=0;function gm(){clearTimeout(hm),e(`preview`).classList.remove(`playing`),z();let{path:t}=L();if(!mm())return;if(e(`stage`).scrollTo({top:0}),t){let n=document.createElement(`script`);n.textContent=m(t,`#preview .${o}`),e(`preview`).append(n);return}e(`preview`).classList.add(`playing`),z();let r=n(`li`,e(`preview`));pm||(r[0]?.closest(`.${o}`)?.classList.add(`roadmap-live`),r.forEach(e=>{e.classList.add(`roadmap-seen`)})),r.forEach((e,t)=>{e.style.setProperty(`--step`,String(t))}),hm=window.setTimeout(()=>{e(`preview`).classList.remove(`playing`)},r.length*350+900)}e(`play`).addEventListener(`click`,gm),e(`form`).addEventListener(`change`,e=>{let{name:t}=e.target;(t===`motion`||t===`appear`||t===`steps-script`||t.startsWith(`path-`))&&fc()&&gm()}),e(`try`).addEventListener(`click`,()=>{let e=L(),t=e.theme===`inherit`?`light dark`:e.theme,n=URL.createObjectURL(new Blob([`<!DOCTYPE html>
<html lang="${document.documentElement.lang}" style="color-scheme: ${t}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${E(j.tryScroll)}</title>
<style>body { max-width: ${rd()}px; margin: auto; padding: 75vh 1.25rem 60vh; font: 16px/1.5 system-ui, sans-serif; }</style>
${ga.html(V(),e)}
</html>`],{type:`text/html`}));window.open(n,`_blank`,`noopener`)});var _m=`#r=`,eh=5e4,th=e=>e.startsWith(_m);function nh(e){if(e.steps.length>100)return null;let t=new TextEncoder().encode(JSON.stringify(e)),n=Array.from(t,e=>String.fromCharCode(e)).join(``),r=_m+btoa(n).replaceAll(`+`,`-`).replaceAll(`/`,`_`).replaceAll(`=`,``);return r.length>eh?null:r}function rh(e){if(e.length>eh)return null;try{let t=atob(e.slice(3).replaceAll(`-`,`+`).replaceAll(`_`,`/`));return sp(new TextDecoder().decode(Uint8Array.from(t,e=>e.charCodeAt(0))))}catch{return null}}var ih=null;n(`button`,e(`notice`)).forEach((e,t)=>{e.addEventListener(`click`,()=>{ih?.actions.at(t)?.[1]()})});var ah=[[{opened:`link`,changed:!1},`rest`],[{opened:`link`,fits:!0},`to address`],[{opened:`link`},`to tab`],[{changed:!1,saved:`seen`},`rest`],[{changed:!1,saved:`newer`},`follow`],[{changed:!1,saved:`unread`},`tell`],[{changed:!0,saved:`seen`},`write`],[{changed:!0,saved:`newer`},`ask`],[{changed:!0,saved:`unread`},`set aside`]];function oh(e){let t=ah.find(([t])=>Object.entries(t).every(([t,n])=>e[t]===n));if(!t)throw Error(`No rule`);return t[1]}var sh=e=>JSON.stringify(e,(e,t)=>typeof t==`object`&&t&&!Array.isArray(t)?Object.fromEntries(Object.entries(t).sort(([e],[t])=>e<t?-1:1)):t),q=`roadmap-generator`,J={own:`${q}-draft`,links:`${q}-draft-links`},Y=``,ch=!1,X=``,Z=null,lh=null,uh=()=>sh(H());function dh(e){let t=ll();if(e===null)return{kind:`none`,state:t};let n=sp(e);return n?JSON.parse(e).start===!0||sh(n)===sh(t)?{kind:`none`,state:t}:{kind:`own`,state:n}:{kind:`unread`,state:t}}var fh={tabs:{text:j.tabChanged,actions:[[j.tabThis,function(){let e=N(q);mh()?(Q(null),du(j.tabKept,()=>{ig(e)})):Q(`failed`)}],[j.tabOther,()=>{ig(N(q))}]]},failed:{text:j.saveFailed,actions:[[j.saveToFile,dm]]},long:{text:j.linkGrown,actions:[[j.saveToFile,dm]]},unread:{text:j.savedUnread,actions:[[j.saveToFile,()=>{lh!==null&&_a(new Blob([lh],{type:`application/json`}),`roadmap-old.json`)}],[j.close,()=>{lh=null,Q(null)}]]}},Q=t=>{{let r=t?fh[t]:lh===null?null:fh.unread;ih=r,e(`notice`).classList.toggle(`on`,r!==null),r&&(e(`notice-text`).textContent=r.text,n(`button`,e(`notice`)).forEach((e,t)=>{let n=r.actions.at(t);e.hidden=!n,n&&([e.textContent]=n)}))}};function ph(e){for(let t=1;;t+=1){let n=`${q}-unread${t>1?`-${t}`:``}`,r=N(n);if(r===e)return!0;if(r===null)return P(n,e)}}function mh(){let e=H(),t=N(q);if(t!==null&&dh(t).kind===`unread`&&!ph(t))return!1;let n=JSON.stringify(sh(e)===sh(ll())?{...e,start:!0}:e);return P(q,n)?(Z=n,X=sh(e),P(J.own,null,M),!0):!1}var hh=()=>P(J.own,JSON.stringify({seen:Z,state:H()}),M);function gh(){let e=N(J.own,M);if(e===null)return null;let t=JSON.parse(e),n=op(t.state);return n&&{seen:t.seen,state:n}}var _h=()=>JSON.parse(N(J.links,M)??`{}`);function eg(e){let{[Y]:t,...n}=_h();if(e===null&&t===void 0)return!0;let r=e===null?n:{...n,[Y]:e};return P(J.links,Object.keys(r).length?JSON.stringify(r):null,M)}var tg=0,ng=()=>tg!==0;function rg(){clearTimeout(tg),tg=0;let e=uh()!==X,t=Y!==``&&th(location.hash)&&location.hash!==Y,n=Y&&e&&!t?nh(H()):null,r=N(q),{kind:i,state:a}=dh(r),o=i===`unread`?`unread`:r===Z||r===null?`seen`:`newer`;switch(o===`unread`&&r!==Z&&(lh=r),oh({opened:Y?`link`:`own`,changed:e,saved:o,fits:n!==null})){case`rest`:Y?eg(null):P(J.own,null,M),Q(ch?`failed`:null);break;case`write`:case`set aside`:mh()?Q(null):(hh(),Q(`failed`));break;case`follow`:iu(()=>{U(a)}),Z=r,X=uh(),P(J.own,null,M),Q(null);break;case`ask`:hh(),Q(`tabs`);break;case`tell`:Z=r,Q(null);break;case`to address`:history.replaceState(null,``,n),X=uh(),eg(null),Y=location.hash,Q(null);break;case`to tab`:Q(eg(H())?`long`:`failed`)}}addEventListener(`pagehide`,()=>{ng()&&rg()}),document.addEventListener(`visibilitychange`,rg),addEventListener(`storage`,e=>{(e.key===q||e.key===null)&&(og(),rg())});function ig(e){let{kind:t,state:n}=dh(e);t!==`unread`&&uu(()=>{U(n)},j.tabOpened),e===N(q)&&(Z=e,X=uh()),rg()}e(`reset`).addEventListener(`click`,()=>{uu(()=>{U(ll())},j.resetDone)}),e(`share-link`).hidden=fs.local,e(`share`).addEventListener(`click`,()=>{ag()});async function ag(){let e=nh(H());if(!e)W(H().steps.length>100?j.tooManySteps:j.linkTooLong);else try{await navigator.clipboard.writeText(location.href.split(`#`)[0]+e),W(j.linkCopied)}catch{W(j.linkFailed)}}function og(){e(`link-keep`).textContent=dh(N(q)).kind===`none`?j.linkKeep:j.linkReplace,e(`link-bar`).classList.toggle(`on`,Y!==``)}function sg(e){Y=e,ch=!1,(e||th(location.hash))&&history.replaceState(null,``,e||location.pathname+location.search),og()}function cg(){sg(``),Z=N(q);let{kind:e,state:t}=dh(Z);lh=e===`unread`?Z:null,U(t),X=uh();let n=gh();n&&({seen:Z}=n,U(n.state)),nu(),Q(null)}e(`link-keep`).addEventListener(`click`,()=>{let e={text:N(q),draft:N(J.own,M),address:Y,base:X},t=dh(e.text).kind!==`none`;mh()?(eg(null),sg(``),Q(null),du(t?j.linkReplaced:j.linkKept,()=>{N(q)===Z&&!P(q,e.text)?Q(`failed`):(P(J.own,e.draft,M),sg(e.address),{base:X}=e,rg())})):(ch=!0,Q(`failed`))}),e(`link-leave`).addEventListener(`click`,()=>{let e={state:H(),address:Y,base:X};eg(null),cg(),du(j.linkLeft,()=>{sg(e.address),U(e.state),{base:X}=e,nu(),rg()})}),addEventListener(`hashchange`,()=>{th(location.hash)&&location.reload()}),document.querySelector(`[data-language]`)?.addEventListener(`click`,e=>{rg(),Y&&(e.currentTarget.hash=location.hash)});var lg=9;function ug(e,t){return n(`#preview .roadmap li`).some(n=>[`::before`,`::after`].some(r=>{let i=getComputedStyle(n,r);if(i.display===`none`||i.content===`none`||i.content===`normal`)return!1;let a=n.getBoundingClientRect(),o=a.width/n.offsetWidth,s=e=>(parseFloat(e)||0)*o,[c,l,u,d]=[i.borderTopWidth,i.borderRightWidth,i.borderBottomWidth,i.borderLeftWidth].map(s),f=i.boxSizing===`content-box`,[p,m]=[a.left+s(i.left)+s(i.marginLeft),a.top+s(i.top)],[h,g]=[p+s(i.width)+(f?d+l:0),m+s(i.height)+(f?c+u:0)];return e>p-lg&&e<h+lg&&t>m-lg&&t<g+lg&&(d>0&&e<p+d+lg||l>0&&e>h-l-lg||c>0&&t<m+c+lg||u>0&&t>g-u-lg)}))}n(`[name="section"]`).forEach(t=>{t.addEventListener(`change`,()=>{e(`pane-look`).scrollTop=0})});function dg(e){if(!t(`[name="tab"][value="look"]`).checked)return``;if(r(e,`.roadmap-icon, .roadmap-dot`))return`icons`;let n=r(e,`article`),{left:i,right:a}=n?.getBoundingClientRect()??{left:0,right:0};return n&&(e.target!==n||e.clientX>=i&&e.clientX<=a)?`card`:n||ug(e.clientX,e.clientY)?`line`:``}e(`preview`).addEventListener(`click`,n=>{let r=dg(n);r&&function(n){let r=t(`[name="section"][value="${n}"]`);r.checked||(r.checked=!0,e(`pane-look`).scrollTop=0)}(r)}),e(`preview`).addEventListener(`mousemove`,t=>{e(`preview`).classList.toggle(`on-line`,dg(t)===`line`)}),e(`preview`).addEventListener(`mouseleave`,()=>{e(`preview`).classList.remove(`on-line`)});function fg(e,t){let n=new Map(tl().map(e=>[e,e.offsetTop]));e(),z(),i.matches||tl().forEach(e=>{let r=(n.get(e)??e.offsetTop)-e.offsetTop;e!==t&&r&&e.animate([{translate:`0 ${r}px`},{translate:`0 0`}],{duration:180,easing:`ease-out`})})}function pg(t,n,{clientY:r,pointerId:a}){let o=e(`pane-steps`),s=()=>n.getBoundingClientRect().top,c=r-s()-t.offsetTop,l=r,u=0;t.classList.add(`dragging`);function d(){let e=o.getBoundingClientRect();l<e.top+40&&(o.scrollTop-=8),l>e.bottom-40&&(o.scrollTop+=8);let r=n.offsetHeight-t.offsetHeight,i=Math.max(0,Math.min(r,l-s()-c));for(;;){let e=t.previousElementSibling;if(!e||i>=e.offsetTop+e.offsetHeight/2)break;fg(()=>{t.after(e)},t)}for(;;){let e=t.nextElementSibling;if(!e||i+t.offsetHeight<=e.offsetTop+e.offsetHeight/2)break;fg(()=>{t.before(e)},t)}t.style.translate=`0 ${i-t.offsetTop}px`,u=requestAnimationFrame(d)}function f(e){e.pointerId===a&&(l=e.clientY)}function p(e){if(e.pointerId!==a)return;cancelAnimationFrame(u),removeEventListener(`pointermove`,f),removeEventListener(`pointerup`,p),removeEventListener(`pointercancel`,p);let n=t.style.translate;t.style.translate=``,t.classList.remove(`dragging`),i.matches||t.animate([{translate:n},{translate:`0 0`}],{duration:150,easing:`ease-out`})}addEventListener(`pointermove`,f),addEventListener(`pointerup`,p),addEventListener(`pointercancel`,p),d()}e(`steps`).addEventListener(`click`,e=>{r(e,`.grip`)&&e.preventDefault()}),e(`steps`).addEventListener(`pointerdown`,t=>{let n=e(`steps`),i=r(t,`.grip`)?.closest(`li`);i&&t.button===0&&!n.querySelector(`.dragging`)&&(t.preventDefault(),pg(i,n,t))});function mg(){return tl().length<100||(W(j.stepsLimit),!1)}function hg(e){if(!mg())return;let n=il(V()[tl().indexOf(e)]);t(`details`,n).open=!0,fg(()=>{e.after(n)});let r=B(n,`title`);r.focus(),r.select(),i.matches||n.animate([{opacity:0,translate:`0 -12px`},{opacity:1,translate:`0 0`}],{duration:180,easing:`ease-out`})}e(`steps`).addEventListener(`click`,e=>{let t=r(e,`[data-action]`),n=t?.closest(`li`);if(t&&n){switch(t.dataset.action){case`duplicate`:hg(n);return;case`remove`:uu(()=>{fg(()=>{n.remove()})},j.stepRemoved);break;case`up`:fg(()=>{n.previousElementSibling?.before(n)});break;case`down`:fg(()=>{n.nextElementSibling?.after(n)})}t.focus()}}),e(`add`).addEventListener(`click`,()=>{if(!mg())return;let e=il();t(`details`,e).open=!0,B(e,`title`).focus(),z()}),e(`steps`).addEventListener(`input`,e=>{let t=e.target,n=t.closest(`li`);n&&t.name===`symbol`&&(B(n,`icon`).value=t.value.trim()?`custom`:``)},!0),e(`steps`).addEventListener(`click`,e=>{let t=r(e,`[data-icon]`),n=t?.closest(`li`);t&&n&&(B(n,`icon`).value=t.dataset.icon??``,B(n,`symbol`).value=``,z())});var gg=5e5,_g=Object.assign(document.createElement(`canvas`),{width:1,height:1}).getContext(`2d`,{willReadFrequently:!0});function e_(e){if(!_g||!CSS.supports(`color`,e)||/var\(|currentcolor/i.test(e))return null;_g.clearRect(0,0,1,1),_g.fillStyle=e,_g.fillRect(0,0,1,1);let[t,n,r,i]=_g.getImageData(0,0,1,1).data;return i===255?`#${[t,n,r].map(e=>e.toString(16).padStart(2,`0`)).join(``)}`:null}var t_=e(`tw-source`),n_=e(`tw-file`),r_=e(`tw-panel`),i_=48,a_=e=>_r.some(t=>e.tokens[t].length>0);function o_(e){let t=e.length>gg?null:si(e,e_);if(!t){W(j.twBroken);return}let n=rc(t);t_.value=``,z(),W(n?j.twAdded:j.twNotKept)}r_.addEventListener(`beforetoggle`,n=>{if(n.newState!==`open`)return;let r=t(`.more-button`),i=(r.offsetWidth?r:e(`tailwind`)).getBoundingClientRect(),a=i.bottom+8;r_.style.top=`${a+scrollY}px`,r_.style.right=`max(.5rem, min(${document.documentElement.clientWidth-i.right}px, 100% - 23.5rem))`,r_.style.maxHeight=`calc(100dvh - ${a+8}px)`}),[`tw-open`,`tw-replace`].forEach(t=>{e(t).addEventListener(`click`,()=>{n_.click()})}),n_.addEventListener(`change`,()=>{let e=n_.files?.[0];e&&e.text().then(o_,()=>{W(j.twBroken)}).finally(()=>{n_.value=``})}),t_.addEventListener(`input`,t=>{t.stopPropagation(),e(`tw-read`).disabled=!t_.value.trim()}),e(`tw-read`).addEventListener(`click`,()=>{o_(t_.value)}),e(`tw-remove`).addEventListener(`click`,()=>{let e=tc();rc(ei),z(),W(j.twRemoved,()=>{rc(e),z()})}),addEventListener(`storage`,e=>{e.key===`roadmap-generator-tailwind`&&(nc(),z())});var s_=e(`tw-picker`),c_=e(`tw-values`),l_=e(`tw-other`),$=null,u_=[`radius`,`card-radius`,`icon-corner`,`ground-radius`],d_=[`text-size`,`title-size`,`date-size`],f_=[`thickness`,`border-width`,`icon-border`,`stripe-size`,`shadow`,`shadow-y`,`card-space`],p_=e=>u_.includes(e)?`borderRadius`:d_.includes(e)?`fontSize`:`spacing`;function m_(e){if(!x(e)||f_.includes(e))return[];let{min:t,max:n}=b[e];return tc().tokens[p_(e)].filter(({value:e})=>Number(e)>=t&&Number(e)<=n)}function h_(e){let t=e.getBoundingClientRect(),{offsetWidth:n,offsetHeight:r}=s_,i=t.bottom+6+r<=innerHeight||t.top<r+6;s_.style.left=`${Math.max(8,Math.min(t.left,innerWidth-n-8))}px`,s_.style.top=`${Math.max(8,Math.min(i?t.bottom+6:t.top-r-6,innerHeight-r-8))}px`}function g_(e,t,n){$=e,c_.innerHTML=t,c_.classList.toggle(`colors`,n),l_.hidden=!n,s_.showPopover(),h_(e)}var __=()=>{s_.matches(`:popover-open`)&&s_.hidePopover()},e1=(e,t,n,r=``)=>`<button type="button" data-value="${E(e.value)}" aria-pressed="${t}">${n}<span>${E(ai(e))}</span>${r}</button>`,t1=!1;n(`#pane-look input`).filter(e=>e.getAttribute(`type`)===`color`).forEach(e=>{e.addEventListener(`click`,t=>{let{colors:n}=tc().tokens;!t1&&n.length&&(t.preventDefault(),g_(e,n.map(t=>e1(t,t.value===e.value,`<i style="--c: ${E(t.value)}"></i>`)).join(``),!0))})});function n1(e){let t=e.dataset.size??``,n=m_(t);return!n.length||!x(t)?!1:(g_(e,n.map(n=>{let r=ce(t,n.value,uc());return e1(n,r===e.value,``,`<small>${r}</small>`)}).join(``),!1),!0)}n(`[data-size]`).forEach(e=>{e.addEventListener(`click`,()=>{n1(e)}),e.addEventListener(`keydown`,n=>{n.key===`ArrowDown`&&n.altKey&&n1(e)&&(n.preventDefault(),n.stopImmediatePropagation(),t(`button`,c_).focus())},{capture:!0}),e.addEventListener(`input`,__),e.addEventListener(`change`,__)}),c_.addEventListener(`click`,e=>{let t=r(e,`button`)?.dataset.value;if(!t||!$)return;let n=$.dataset.size!==void 0;$.value=n?`${t}px`:t,$.dispatchEvent(new Event(n?`change`:`input`,{bubbles:!0})),__()}),l_.addEventListener(`click`,()=>{if(__(),$)try{$.showPicker()}catch{t1=!0,$.click(),t1=!1}}),l_.textContent=j.ownColor;var r1=e(`pane-look`);function i1(){if(!$||!s_.matches(`:popover-open`))return;let e=$.getBoundingClientRect(),t=r1.getBoundingClientRect();e.bottom<t.top||e.top>t.bottom?__():h_($)}r1.addEventListener(`scroll`,i1,{passive:!0}),addEventListener(`resize`,i1);var a1=e(`more`),o1=()=>{a1.matches(`:popover-open`)&&a1.hidePopover()};a.addEventListener(`change`,()=>{let e=t(`[name="tab"]:checked`);!a.matches&&e.value===`preview`&&(t(`[name="tab"][value="steps"]`).checked=!0),o1()}),a1.addEventListener(`click`,e=>{e.target!==a1&&o1()}),el(function(){let t={...L(),className:o};e(`roadmap-css`).textContent=hn(t),e(`preview`).innerHTML=da(V(),t),e(`preview`).style.colorScheme=t.theme},mf,td,function(){let e=I(),r=e===`desktop`?[]:Object.keys(F[e]);n(`[data-section]`).forEach(e=>{let n=r.some(t=>e.querySelector(`[data-field="${t}"]`));t(`label:has(> [name="section"][value="${e.dataset.section??``}"])`).classList.toggle(`own`,n)})},function(){let t=tc(),n=a_(t);if(e(`tw-empty`).classList.toggle(`on`,!n),e(`tw-loaded`).classList.toggle(`on`,n),e(`tailwind`).classList.toggle(`on`,n),!n)return;let{colors:r,spacing:i,borderRadius:a,fontSize:o}=t.tokens;e(`tw-colors`).innerHTML=r.slice(0,i_).map(({value:e})=>`<i style="--c: ${E(e)}"></i>`).join(``),e(`tw-found`).innerHTML=[[j.twColors,r],[j.twSpacing,i],[j.twRadius,a],[j.twText,o]].filter(([,e])=>e.length).map(([e,t])=>`<div><dt>${E(e)}</dt><dd>${t.length}</dd></div>`).join(``);let{skipped:s}=t;e(`tw-skipped`).hidden=!s.length,e(`tw-skipped`).textContent=`${j.twSkipped}: ${s.slice(0,8).join(`, `)}${s.length>8?` … (${s.length})`:``}`},function(){let t=fc();e(`motion`).classList.toggle(`on`,t!==``),e(`motion-steps`).classList.toggle(`on`,t===`steps`),e(`motion-path`).classList.toggle(`on`,t===`path`);let n=mc();e(`appear-from`).classList.toggle(`on`,t===`steps`||t===`path`&&n[`path-appear`]),e(`icons-stay`).classList.toggle(`on`,n[`path-icons`]),e(`cards-stay`).classList.toggle(`on`,n[`path-cards`]),e(`motion-note`).textContent=i.matches?j.motionReduced:t===`path`?j.pathNote:mm()?L().animateScript?`${j.motionNote} ${j.motionScript}`:j.motionNote:j.motionUnsupported,e(`play`).hidden=e(`try`).hidden=!mm(),window.stopRoadmapPath?.(),delete window.stopRoadmapPath},function(){let e=V();tl().forEach((r,i)=>{let a=e[i],o=hi(a.icon);t(`.thumb`,r).innerHTML=o?`<svg viewBox="0 0 24 24"><path d="${o}"/></svg>`:E(a.icon),t(`.sum-title`,r).textContent=a.title||j.untitled,t(`.sum-date`,r).textContent=a.date,t(`.sum-state`,r).textContent=al[a.state]??``;let s=B(r,`icon`).value;n(`[data-icon]`,r).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.icon===s))}),B(r,`symbol`).classList.toggle(`on`,s===`custom`);let c=B(r,`link`);c.setCustomValidity(c.value.trim()&&!a.link?j.linkHint:``),t(`[data-action="up"]`,r).disabled=i===0,t(`[data-action="down"]`,r).disabled=i===e.length-1})},function(){clearTimeout(tg),tg=window.setTimeout(rg,300)},function(){pl(cu),pl(eu),clearTimeout(gl),gl=window.setTimeout(ru,400)}),ou(e=>{ad(t(`[data-device="${e}"]`).value)}),function(){let n=th(location.hash),r=n?rh(location.hash):null,i=r!==null&&r.steps.length>100;if(r&&!i){sg(location.hash),U(r),X=uh();let e=op(_h()[Y]);e&&U(e),nu()}else cg();!a.matches&&e(`steps`).children.length&&(t(`#steps details`).open=!0),n&&!Y&&W(i?j.tooManySteps:j.linkBroken)}(),rm();export{so as a,no as c,h as d,o as f,rs as i,da as l,is as n,O as o,e as p,k as r,ro as s,ns as t,hn as u};