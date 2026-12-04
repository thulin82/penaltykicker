// The bundled viewer renders image elements as placeholders; enhance only this plan's named scenes.
(() => {
  const style = document.createElement('style');
  style.textContent = `
    .pimg[data-stadium-preview] { display:block; height:auto!important; padding:0; overflow:hidden; border-radius:16px; background:#07192c; }
    .pimg[data-stadium-preview] svg { display:block; width:100%; height:auto; }
    .pk-keeper { transform:translate(300px,150px); }
    .pk-save .pk-keeper { transform:translate(430px,144px) rotate(65deg); animation:pk-dive 1.4s ease-out both; }
    .pk-goal .pk-keeper { animation:pk-block 1.4s ease-out both; }
    .pk-ball { transform:translate(456px,170px) scale(.55); }
    .pk-reveal .pk-ball { animation:pk-flight 1.4s cubic-bezier(.15,.55,.3,1) both; }
    .pk-save .pk-ball { transform:translate(478px,208px) scale(.55); animation:pk-parry 1.6s ease-out both; }
    .pk-impact { transform-origin:456px 170px; }
    .pk-reveal .pk-impact { animation:pk-impact 1.8s ease-out both; }
    .pk-goal .pk-net { transform-origin:456px 170px; animation:pk-net 1.7s ease-out both; }
    .pk-reveal .pk-trail { animation:pk-trail 1.7s ease-out both; }
    .pk-taker { transform-origin:282px 260px; }
    .pk-reveal .pk-taker { animation:pk-kick 1.2s ease-out both; }
    .pk-result { animation:pk-result 1.9s ease-out both; }
    .pk-coin { transform-origin:300px 135px; animation:pk-toss 1.8s ease-out both; }
    @keyframes pk-dive { 0%,25% { transform:translate(300px,150px); } 80%,100% { transform:translate(430px,144px) rotate(65deg); } }
    @keyframes pk-block { 0%,25% { transform:translate(300px,150px); } 70% { transform:translate(300px,137px) scale(1.05); } 100% { transform:translate(300px,150px); } }
    @keyframes pk-flight { 0%,25% { transform:translate(315px,285px) scale(1); } 100% { transform:translate(456px,170px) scale(.55); } }
    @keyframes pk-parry { 0%,22% { transform:translate(315px,285px) scale(1); } 80% { transform:translate(456px,170px) scale(.55); } 100% { transform:translate(478px,208px) scale(.55); } }
    @keyframes pk-impact { 0%,65% { opacity:0; transform:scale(.3); } 85% { opacity:1; transform:scale(1.2); } 100% { opacity:.45; transform:scale(1); } }
    @keyframes pk-net { 0%,65% { transform:scale(1); } 80% { transform:scale(1.035,1.08); } 100% { transform:scale(1); } }
    @keyframes pk-trail { 0%,25% { opacity:0; } 60% { opacity:.6; } 100% { opacity:0; } }
    @keyframes pk-kick { 0%,10% { transform:rotate(0); } 30% { transform:rotate(-12deg); } 50% { transform:rotate(8deg); } 100% { transform:rotate(0); } }
    @keyframes pk-result { 0%,75% { opacity:0; } 100% { opacity:1; } }
    @keyframes pk-toss { 0% { transform:translateY(45px) scaleX(1) rotate(-25deg); } 20% { transform:translateY(-28px) scaleX(.1) rotate(15deg); } 40% { transform:translateY(-45px) scaleX(1) rotate(-15deg); } 60% { transform:translateY(-20px) scaleX(.1) rotate(15deg); } 80% { transform:translateY(0) scaleX(1) rotate(-8deg); } 100% { transform:none; } }
    @media (prefers-reduced-motion:reduce) { .pimg[data-stadium-preview] svg * { animation:none!important; } }
  `;
  document.head.append(style);
  let serial = 0;
  function coin(id) {
    return `<svg viewBox="0 0 600 340" role="img" aria-labelledby="${id}-title">
      <title id="${id}-title">Animated gold coin settles on Heads. Player 1 starts. Illustrative fixed outcome.</title>
      <defs><radialGradient id="${id}-gold"><stop stop-color="#fff5c3"/><stop offset=".65" stop-color="#f0c465"/><stop offset="1" stop-color="#996015"/></radialGradient></defs>
      <rect width="600" height="340" fill="#091e35"/>
      <ellipse cx="300" cy="248" rx="90" ry="12" fill="#030b14" opacity=".65"/>
      <g class="pk-coin"><circle cx="300" cy="135" r="77" fill="url(#${id}-gold)" stroke="#d19b3b" stroke-width="8"/>
      <circle cx="300" cy="135" r="63" fill="none" stroke="#996015" stroke-width="2" stroke-dasharray="3 5"/>
      <text x="300" y="146" text-anchor="middle" fill="#422604" font-family="system-ui,sans-serif" font-size="32" font-weight="800">HEADS</text></g>
      <g class="pk-result" fill="#fff5d5" text-anchor="middle" font-family="system-ui,sans-serif"><text x="300" y="290" font-size="25" font-weight="800">PLAYER 1 STARTS</text><text x="300" y="320" font-size="15">Later-release coin-toss concept</text></g>
    </svg>`;
  }
  function stadium(label, id) {
    const reveal = label.startsWith('Stadium reveal:');
    const save = label.startsWith('Stadium reveal: save');
    const keeperView = label.startsWith('Stadium scene: keeper');
    const outcome = save ? 'SAVED!' : 'GOAL!';
    const sceneClass = reveal ? `pk-reveal ${save ? 'pk-save' : 'pk-goal'}` : '';
    const stars = Array.from({ length: 66 }, (_, i) =>
      `<circle cx="${18 + (i * 43) % 565}" cy="${78 + (i * 17) % 43}" r="2" fill="${['#b9d1da', '#e7d5a5', '#718ca1'][i % 3]}"/>`).join('');
    return `<svg class="${sceneClass}" viewBox="0 0 600 390" role="img" aria-labelledby="${id}-title">
      <title id="${id}-title">${label}. ${reveal ? 'Ball flight, keeper movement and impact are animated. Camera behind taker.' : 'Role-relative selection scene.'}</title>
      <defs>
        <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#061326"/><stop offset="1" stop-color="#294761"/></linearGradient>
        <linearGradient id="${id}-grass" x2="0" y2="1"><stop stop-color="#277057"/><stop offset="1" stop-color="#103c32"/></linearGradient>
        <pattern id="${id}-net" width="15" height="12" patternUnits="userSpaceOnUse"><path d="M15 0H0V12" fill="none" stroke="#c1dce4" stroke-opacity=".35" stroke-width="1"/></pattern>
        <radialGradient id="${id}-light"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="600" height="390" fill="url(#${id}-sky)"/>
      <path d="M0 75Q300 18 600 75V137H0Z" fill="#112d43"/>
      <path d="M0 102Q300 60 600 102" fill="none" stroke="#587086" stroke-width="2"/>
      ${stars}
      <path d="M0 137H600V390H0Z" fill="url(#${id}-grass)"/>
      <path d="M70 137H126L15 390H0ZM238 137H294L287 390H138ZM406 137H462L580 390H435Z" fill="#fff" opacity=".035"/>
      <path d="M173 138L73 300H527L427 138M220 138L198 184H402L380 138" fill="none" stroke="#c5e1d3" stroke-opacity=".6" stroke-width="2"/>
      <path d="M215 300Q300 353 385 300" fill="none" stroke="#c5e1d3" stroke-opacity=".6" stroke-width="2"/>
      <ellipse cx="308" cy="285" rx="4" ry="2" fill="#d0e6dc"/>
      <g opacity=".7"><ellipse cx="78" cy="55" rx="125" ry="75" fill="url(#${id}-light)"/><ellipse cx="522" cy="55" rx="125" ry="75" fill="url(#${id}-light)"/></g>
      <g fill="#e1edf4"><rect x="28" y="30" width="90" height="9" rx="3"/><rect x="482" y="30" width="90" height="9" rx="3"/></g>
      ${keeperView ? `
        <g transform="translate(300 127) scale(.65)"><circle cy="-24" r="11" fill="#d9a77f"/><path d="M-15-9H15L20 30H-20Z" fill="#e9e9df"/><path d="M-9 30L-14 60M9 30L14 60" stroke="#14263d" stroke-width="12"/></g>
        <circle cx="300" cy="182" r="6" fill="#fff"/>
        <path d="M100 365V270H500V365" fill="none" stroke="#e1edf4" stroke-width="6"/>
        <path d="M100 270H500V365H100Z" fill="url(#${id}-net)" opacity=".55"/>
        <g transform="translate(300 292) scale(1.35)"><circle cy="-26" r="12" fill="#d9a77f"/><path d="M-18-10H18L22 30H-22Z" fill="#f3bd55"/><path d="M-16 0L-45-14M16 0L45-14" stroke="#f3bd55" stroke-width="12" stroke-linecap="round"/><path d="M-10 30L-25 62M10 30L25 62" stroke="#152945" stroke-width="12"/><text x="0" y="19" text-anchor="middle" fill="#152945" font-family="system-ui" font-size="24" font-weight="900">1</text></g>
      ` : `
        <g class="pk-net"><path d="M119 97H481V183H119Z" fill="#082934" fill-opacity=".4"/><path d="M119 97H481V183H119Z" fill="url(#${id}-net)"/><path d="M119 183V97H481V183" fill="none" stroke="#eff6f6" stroke-width="6"/><path d="M119 97L135 88H465L481 97" fill="none" stroke="#a9bec6" stroke-width="3"/></g>
        <ellipse cx="300" cy="187" rx="30" ry="6" fill="#041a20" opacity=".4"/>
        <g class="pk-keeper"><circle cy="-26" r="11" fill="#d9a77f"/><path d="M-16-11H16L21 23H-21Z" fill="#f3bd55"/><path d="M-15-4L-35-13M15-4L35-13" stroke="#f3bd55" stroke-width="10" stroke-linecap="round"/><circle cx="-35" cy="-13" r="7" fill="#eff7f5"/><circle cx="35" cy="-13" r="7" fill="#eff7f5"/><path d="M-10 23L-16 48M10 23L16 48" stroke="#122d46" stroke-width="11" stroke-linecap="round"/></g>
        <g class="pk-taker"><ellipse cx="278" cy="325" rx="31" ry="7" fill="#041a20" opacity=".5"/><circle cx="276" cy="229" r="14" fill="#b77d5d"/><path d="M256 245H294L301 285H252Z" fill="#e9edf0"/><path d="M258 253L244 278M291 252L310 267" stroke="#b77d5d" stroke-width="11" stroke-linecap="round"/><path d="M264 285L256 316M286 285L308 307" stroke="#142c47" stroke-width="14" stroke-linecap="round"/><text x="276" y="273" text-anchor="middle" fill="#183c57" font-family="system-ui" font-size="19" font-weight="900">14</text></g>
        ${reveal ? `<path class="pk-trail" d="M315 285Q393 191 456 170" fill="none" stroke="#fff1ba" stroke-width="5" stroke-linecap="round" opacity="0"/>
          <g class="pk-impact" fill="none" stroke="${save ? '#ffd57b' : '#c4f5c9'}" stroke-width="3"><circle cx="456" cy="170" r="22"/><path d="M456 138V130M482 155L490 151M483 187L492 193M433 150L426 143"/></g>` : ''}
        <g ${reveal ? 'class="pk-ball"' : 'transform="translate(315 285)"'}><circle r="11" fill="#f9faf7" stroke="#d2dfdf" stroke-width="1"/><path d="M0-5L5-1L3 5H-3L-5-1Z" fill="#152536"/><path d="M-9-5L-5-1M9-5L5-1M-6 8L-3 5M6 8L3 5" stroke="#152536" stroke-width="2"/></g>
      `}
      ${reveal ? `<rect x="0" y="345" width="600" height="45" fill="#07192c" opacity=".95"/>
      <g class="pk-result" fill="#f8efd9" font-family="system-ui,sans-serif" text-anchor="middle">
        <text x="300" y="375" font-size="27" font-weight="850">${outcome}</text>
      </g>` : ''}
      <text x="300" y="21" fill="#e8eef4" font-family="system-ui,sans-serif" font-size="11" letter-spacing="3" text-anchor="middle">${reveal ? 'REVEAL CONCEPT - FIXED EXAMPLE' : keeperView ? 'KEEPER VIEWPOINT' : 'TAKER VIEWPOINT'}</text>
    </svg>`;
  }
  function enhance() {
    document.querySelectorAll('.pimg:not([data-stadium-preview])').forEach(element => {
      const label = element.textContent.trim();
      if (!/^(Stadium scene:|Stadium reveal:|Coin toss:)/.test(label)) return;
      element.dataset.stadiumPreview = 'true';
      const id = `pk-scene-${++serial}`;
      element.innerHTML = label.startsWith('Coin toss:') ? coin(id) : stadium(label, id);
    });
  }
  new MutationObserver(enhance).observe(document.body, { childList: true, subtree: true });
  enhance();
})();
