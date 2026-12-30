const $ = (s) => document.querySelector(s),
  main = $("main"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
gsap.registerPlugin(ScrollTrigger);
history.scrollRestoration = "manual";
let basket = {},
  timer,
  context;
try {
  basket = JSON.parse(localStorage.trNaturalV2 || "{}");
} catch {}
const money = (n) => n.toLocaleString("fr-FR") + " DH",
  nameOf = (p) => p.title,
  imageOf = (p) =>
    '<img data-id="' + p.id + '" src="' + p.image + '" alt="' + p.name + '">',
  link = (p) => "#product-" + p.id;
function save() {
  try {
    localStorage.trNaturalV2 = JSON.stringify(basket);
  } catch {}
  $("#count").textContent = Object.values(basket).reduce((a, b) => a + b, 0);
}
function flyToCart(i, source) {
  const bag = $(".bag"), p = products.find(p => p.id === i);
  if (!bag || !p) return;
  const pulse = () => {
    bag.getAnimations().filter(a => a.id === "cartPulse").forEach(a => a.cancel());
    const a = bag.animate([{transform:"scale(1)"},{transform:"scale(1.13)"},{transform:"scale(1)"}], {duration:460,easing:"cubic-bezier(.2,.9,.3,1)"}); a.id = "cartPulse";
  };
  if (reduced || !source || !Element.prototype.animate) return;
  const photo = source.closest('.card,.detail')?.querySelector('.photo');
  const r = (photo || source).getBoundingClientRect(), b = bag.getBoundingClientRect();
  const size = Math.min(112, Math.max(54, Math.min(r.width,r.height) * .62));
  const x = r.left + r.width/2-size/2, y = r.top+r.height/2-size/2;
  const dx = b.left+b.width/2-size/2-x, dy = b.top+b.height/2-size/2-y;
  const fly = document.createElement('div'); fly.className='cartFlight'; fly.setAttribute('aria-hidden','true');
  Object.assign(fly.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
  const img = new Image(); img.src=p.image; img.alt=''; fly.append(img); document.body.append(fly);
  source.animate([{transform:'scale(1)'},{transform:'scale(.88)'},{transform:'scale(1)'}],{duration:230});
  const motion = fly.animate([
    {transform:'translate3d(0,0,0) scale(1)',opacity:1,offset:0},
    {transform:`translate3d(${dx*.28}px,${dy*.28-45}px,0) scale(.88) rotate(-9deg)`,opacity:1,offset:.38},
    {transform:`translate3d(${dx}px,${dy}px,0) scale(.14) rotate(12deg)`,opacity:0,offset:1}
  ], {duration:720,easing:'cubic-bezier(.22,.7,.22,1)',fill:'forwards'});
  motion.onfinish=()=>{fly.remove();pulse();}; motion.oncancel=()=>fly.remove();
}
function change(i, n, source) {
  basket[i] = (basket[i] || 0) + n;
  if (basket[i] <= 0) delete basket[i];
  save();
  if (location.hash === "#cart") {
    cart();
    return;
  }
  if (n > 0) flyToCart(i, source);
  $("aside").innerHTML =
    'Produit ajouté · <a href="#cart">Voir le panier <svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></a>';
  $("aside").style.visibility = "visible";
  clearTimeout(timer);
  timer = setTimeout(() => ($("aside").style.visibility = "hidden"), 2800);
}
function card(p) {
  return (
    '<article class="card"><a class="photo" href="' +
    link(p) +
    '">' +
    imageOf(p) +
    '</a><div class="row"><div><small>' +
    p.brand +
    '</small><a href="' +
    link(p) +
    '"><h3>' +
    nameOf(p) +
    "</h3></a>" +
    money(p.price) +
    '</div><button class="plus" aria-label="Ajouter ' +
    p.name +
    '" onclick="change(' +
    p.id +
    ',1,this)"><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14 M5 12h14"/></svg></button></div></article>'
  );
}
function home() {
  const featured = [1, 2, 21].map((i) => products[i]);
  const families = [
    [
      "Whey",
      "Protéines de lait",
      "Isolat, whey classique ou hydrolysat, comparez les différentes formes de lactosérum.",
    ],
    [
      "Créatine",
      "Poudres fines",
      "Découvrez les différentes moutures de créatine monohydrate et les formats disponibles.",
    ],
    [
      "Mass Gainer",
      "Mélanges complets",
      "Des préparations en pot ou en sachet qui associent glucides et protéines.",
    ],
    [
      "Nutrition",
      "À côté du shaker",
      "Retrouvez la crème de riz et notre sélection de vitamines.",
    ],
  ];
  main.innerHTML = `
 <section class="hero">
 <div class="portrait"></div>
 <div class="intro"><div class="tag">Nutrition sportive au Maroc</div>
 <h1><span><strong>Plus</strong></span> <span><strong>fort<em>.</em></strong></span></h1>
 <div class="actions"><a class="cta" href="#shop">Voir la boutique <span><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></span></a>
 <button class="filmLink" onclick="playFilm()"><span><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 5l12 7-12 7Z"/></svg></span> Voir le film</button></div></div>
 </section>
 <div class="rail"><div>${[0,1,2,3].map(n=>families.map(([cat])=>`<a ${n?'tabindex="-1" aria-hidden="true"':''} href="#shop/${encodeURIComponent(cat)}">${cat}</a>`).join('')).join('')}</div></div>
 <section class="opening">
 <div class="deck"><div class="tag">La collection</div>
 <h2>Un geste.<br><em>Chaque jour.</em></h2>
 <p>Une poudre fine, un peu d’eau, quelques secondes au shaker. Explorez trois façons de préparer votre boisson.</p>
 <a class="back" href="#selection">Découvrir les trois formules　<svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v16 M5 13l7 7 7-7"/></svg></a></div>
 <div class="frame"><div class="hands"></div></div></section>
 <section class="stage">${featured
   .map(
     (p, i) => `
 <article class="story"><div class="storyCopy"><div class="tag">${p.brand}</div>
 <h2>${p.title}</h2><div class="summaryText">${p.description.split(".")[0]}.</div>
 <p>${money(p.price)}</p><a class="cta" href="${link(p)}">Voir le produit <span><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></span></a></div>${imageOf(p)}</article>`,
   )
   .join("")}
 <div class="controls"><button aria-label="Produit précédent" onclick="jump(-1)"><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 12H4 M11 5l-7 7 7 7"/></svg></button><div class="line"><div></div></div><span id="step">01 / 03</span><button aria-label="Produit suivant" onclick="jump(1)"><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12h16 M13 5l7 7-7 7"/></svg></button></div></section>
 <section class="immersive"><div class="wide"><div class="gym"></div><div class="veil"></div>
 <div class="cinema"><div class="tag">TR Natural</div><h2>Dans les coulisses<br><em>du rituel.</em></h2><button class="filmLink" onclick="playFilm()"><span><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 5l12 7-12 7Z"/></svg></span> Voir le film</button></div></div></section>
 <section class="families"><div class="tag">Le guide</div><h2>À chacun <em>sa formule.</em></h2>
 ${families.map(([cat, title, copy]) => `<a href="#shop/${encodeURIComponent(cat)}" class="family"><div><small>${title}</small><h3>${cat}</h3></div><p>${copy}</p><span><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></span></a>`).join("")}</section>
 <section class="triptych" aria-label="L’univers TR Natural"><div class="tile t1"></div><div class="tile t2"></div><div class="tile t3"></div></section>
 <section class="questions"><h2>Avant de<br><em>choisir.</em></h2><div>
 ${[
   [
     "Comment comparer deux produits ?",
     "Dans la boutique, choisissez une famille puis triez les produits par prix. Chaque fiche précise le type de préparation et la référence illustrée.",
   ],
   [
     "Quelle différence entre whey et gainer ?",
     "La whey est une protéine de lactosérum. Un gainer y associe généralement une quantité plus importante de glucides. Les proportions dépendent de chaque formule.",
   ],
   [
     "Le parfum illustré est-il disponible ?",
     "Les photos montrent une version de chaque référence. Indiquez votre parfum et le format souhaité dans votre demande WhatsApp pour en vérifier la disponibilité.",
   ],
   [
     "Comment finaliser ma commande ?",
     "Ajoutez vos articles au panier puis ouvrez la commande WhatsApp. Relisez le message avant de l’envoyer. La boutique confirme le stock, les frais et le délai de livraison.",
   ],
 ]
   .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
   .join("")}</div></section>
 <section class="closing"><div class="ticker" aria-hidden="true">TR <i>Natural</i> · TR <i>Natural</i> · TR <i>Natural</i></div><h2>Toute la collection</h2><a class="cta" href="#shop">Voir les 24 produits <span><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></span></a></section>
 <dialog><button class="exit" aria-label="Fermer le film" onclick="this.closest('dialog').close()"><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12 M18 6 6 18"/></svg></button><video playsinline muted controls preload="none" src="electric/film.mp4"></video></dialog>`;
  const dialog = $("dialog");
  dialog.onclose = () => {
    $("video").pause();
    document.body.style.overflow = "";
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  mountModels();
  if (reduced) return;
  gsap.from(".intro strong", {
    yPercent: 116,
    duration: 1.2,
    stagger: 0.19,
    ease: "power4.out",
  });
  gsap.from(".actions,.intro .tag", {
    opacity: 0,
    y: 20,
    duration: 0.85,
    delay: 0.48,
  });
  gsap.from(".portrait", { scale: 1.11, duration: 2.3, ease: "power2.out" });
  const scroll = (trigger, start = "top bottom", end = "bottom top") => ({
    trigger,
    start,
    end,
    scrub: 0.55,
  });
  gsap.to(".portrait", {
    yPercent: 11,
    scrollTrigger: scroll(".hero", "top top"),
  });
  gsap.to(".intro", {
    yPercent: -46,
    opacity: 0,
    scrollTrigger: scroll(".hero", "top top", "bottom 28%"),
  });
  gsap.fromTo(".frame", {
    clipPath: "polygon(4% 4%,96% 4%,96% 82%,82% 96%,4% 96%)"
  }, {
    clipPath: "polygon(0% 0%,100% 0%,100% 86%,86% 100%,0% 100%)",
    ease: "none",
    scrollTrigger: {trigger: ".frame", start: "top 98%", end: "top 58%", scrub: 0.25}
  });
  gsap.fromTo(
    ".hands",
    { yPercent: -7 },
    { yPercent: 7, scrollTrigger: scroll(".frame") },
  );
  gsap.from(".deck>*", {
    opacity: 0,
    y: 65,
    stagger: 0.15,
    scrollTrigger: scroll(".opening", "top 90%", "center 56%"),
  });
  const stories = gsap.utils.toArray(".story");
  const draw = (t) => {
    sceneTime = t * 2.6 - 0.3;
    const current = Math.max(0, Math.min(2, Math.round(sceneTime)));
    $("#step").textContent = "0" + (current + 1) + " / 03";
    $(".line div").style.transform = "scaleX(" + (0.08 + 0.92 * t) + ")";
    stories.forEach((story, i) => {
      const d = gsap.utils.clamp(-1, 1, i - sceneTime),
        a = Math.abs(d),
        m = story.querySelector(".model") || story.lastElementChild;
      const amt = gsap.utils.clamp(0, 1, (a - 0.23) / 0.48);
      story.style.visibility = amt === 1 ? "hidden" : "visible";
      story.style.pointerEvents = i === current ? "auto" : "none";
      story.inert = i !== current;
      story.style.opacity = 1 - amt;
      story.firstElementChild.style.visibility =
        i === current ? "visible" : "hidden";
      story.firstElementChild.style.transform =
        "translateY(" + d * amt * 130 + "px)";
      m.style.transform =
        "translate3d(" +
        (i === 1 ? d * amt * 55 : 0) +
        "%," +
        (i === 1 ? 0 : d * amt * 52) +
        "%,0) rotate(" +
        d * (i === 1 ? -17 : 10) +
        "deg) scale(" +
        (1 - 0.19 * amt) +
        ")";
    });
  };
  const state = { value: 0 };
  draw(0);
  gsap.to(state, {
    value: 1,
    ease: "none",
    onUpdate: () => draw(state.value),
    scrollTrigger: {
      id: "collection",
      trigger: ".stage",
      pin: true,
      start: "top top",
      end: "+=245%",
      scrub: 0.32,
    },
  });
  gsap.from(".wide", {
    clipPath: "inset(16% 25% 16% 25% round 0%)",
    scrollTrigger: scroll(".immersive", "top 89%", "top 5%"),
  });
  gsap.fromTo(
    ".gym",
    { scale: 1.32, yPercent: -6 },
    { scale: 1, yPercent: 5, scrollTrigger: scroll(".immersive") },
  );
  gsap.from(".cinema>*", {
    opacity: 0,
    x: -50,
    stagger: 0.12,
    scrollTrigger: scroll(".immersive", "top 68%", "center 47%"),
  });
  gsap.utils.toArray(".family").forEach((el, i) =>
    gsap.from(el, {
      opacity: 0,
      x: i % 2 ? 55 : -55,
      scrollTrigger: scroll(el, "top 96%", "top 68%"),
    }),
  );
  gsap.from(".families h2", {
    clipPath: "inset(0 100% 0 0)",
    scrollTrigger: scroll(".families", "top 92%", "top 44%"),
  });
  gsap.utils.toArray(".tile").forEach((el, i) =>
    gsap.fromTo(
      el,
      { yPercent: i % 2 ? 21 : -18, rotate: i % 2 ? 6 : -5 },
      {
        yPercent: i % 2 ? -18 : 19,
        rotate: 0,
        scrollTrigger: scroll(".triptych"),
      },
    ),
  );
  gsap.from(".questions details", {
    y: 32,
    opacity: 0,
    stagger: 0.12,
    scrollTrigger: scroll(".questions", "top 88%", "center 60%"),
  });
  gsap.to(".ticker", {
    xPercent: -28,
    scrollTrigger: scroll(".closing", "top bottom", "bottom 78%"),
  });
  gsap.from(".closing h2", {
    scale: 0.72,
    opacity: 0,
    scrollTrigger: scroll(".closing", "top 95%", "top 66%"),
  });
}
function playFilm() {
  const v = $("video");
  $("dialog").showModal();
  document.body.style.overflow = "hidden";
  v.play().catch(() => {});
}
function jump(n) {
  const st = ScrollTrigger.getById("collection");
  if (!st) return;
  const i = (Math.round(sceneTime) + n + 3) % 3;
  scrollTo({
    top: st.start + ((st.end - st.start) * (i + 0.3)) / 2.6,
    behavior: "smooth",
  });
}
function selection(animate) {
  const st = ScrollTrigger.getById("collection");
  scrollTo({
    top: st ? st.start : $(".stage").getBoundingClientRect().top + scrollY,
    behavior: animate && !reduced ? "smooth" : "instant",
  });
}
function shop(initial) {
  main.innerHTML =
    '<section class="page"><span class="tag">TR Natural</span><h2>La <em>boutique.</em></h2><div class="tools"><div class="categoryTabs" role="group" aria-label="Catégories">' +
    ["Tous", ...new Set(products.map((p) => p.category))]
      .map((c) => "<button>" + c + "</button>")
      .join("") +
     '</div><div class="shopControls"><input type="search" placeholder="Rechercher…" aria-label="Rechercher"><select aria-label="Trier"><option>Par défaut</option><option>Prix croissant</option><option>Prix décroissant</option></select></div></div><div class="grid"></div></section>';
  let category = initial || "Tous",
    buttons = document.querySelectorAll(".tools button");
  function filter() {
    let items = products.filter(
      (p) =>
        (category === "Tous" || p.category === category) &&
        (nameOf(p) + " " + p.brand + " " + p.category)
          .toLowerCase()
          .includes($("input").value.trim().toLowerCase()),
    );
    let sort = $("select").selectedIndex;
    if (sort) items.sort((a, b) => (a.price - b.price) * (sort === 1 ? 1 : -1));
    $(".grid").innerHTML = items.map(card).join("") || "Aucun résultat.";
    buttons.forEach((b) =>
      { b.classList.toggle("on", b.textContent === category); b.setAttribute("aria-pressed", String(b.textContent === category)); },
    );
    mountModels();
    if (!reduced)
      gsap.from(".card", { opacity: 0, y: 30, duration: 0.45, stagger: 0.025 });
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        category = b.textContent;
        filter();
      }),
  );
  $("input").oninput = $("select").onchange = filter;
  filter();
}
function sourceView(p) {
  const r = references[p.id];
  if (!r) return "";
  const note =
    r.kind === "Étiquette"
      ? "Étiquette à plat projetée sur la vue 3D."
      : r.kind === "Profil"
        ? "Vue latérale du produit."
        : "Photo de référence du dos.";
  return (
    '<button class="refOpen" onclick="showReference()">Agrandir · ' +
    r.kind.toLowerCase() +
    ' <svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></button><dialog class="refDialog"><form method="dialog"><button aria-label="Fermer" class="exit"><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12 M18 6 6 18"/></svg></button></form><img alt="' +
    r.kind +
    " — " +
    p.title +
    '" src="' +
    r.photo +
    '"><div>' +
    note +
    ' Le conditionnement peut varier. <a target="_blank" rel="noopener noreferrer" href="' +
    r.source +
    '">Source <svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></a></div></dialog>'
  );
}
function showReference() {
  const d = $(".refDialog");
  d.showModal();
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
}
function detail(p) {
  main.innerHTML =
    '<section class="page"><a class="back" href="#shop"><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 12H4 M11 5l-7 7 7 7"/></svg> Boutique</a><div class="detail"><div class="photo">' +
    imageOf(p) +
    '</div><div><div class="tag">' +
    p.brand +
    " · " +
    p.category +
    "</div><h2>" +
    nameOf(p) +
    '</h2><div class="description">' +
    p.description +
    "</div>" +
    sourceView(p) +
    "<p>" +
    money(p.price) +
    '</p><button class="cta buy" onclick="change(' +
    p.id +
    ',1,this)">Ajouter au panier <svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14 M5 12h14"/></svg></button><a class="back" href="#cart">Voir mon panier <svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></a></div></div></section>';
}
function cart() {
  let items = products.filter((p) => basket[p.id]),
    total = items.reduce((a, p) => a + p.price * basket[p.id], 0),
    msg =
      "Bonjour TR Natural, je souhaite commander :\n" +
      items
        .map(
          (p) =>
            p.name +
            " x " +
            basket[p.id] +
            " — " +
            money(p.price * basket[p.id]),
        )
        .join("\n") +
      "\nTotal hors livraison : " +
      money(total);
  main.innerHTML =
    '<section class="page"><a class="back" href="#shop"><svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 12H4 M11 5l-7 7 7 7"/></svg> Continuer mes achats</a><h2>Mon <em>panier.</em></h2>' +
    (items.length
      ? '<div class="cart"><div>' +
        items
          .map(
            (p) =>
              '<div class="item"><a href="' +
              link(p) +
              '">' +
              imageOf(p) +
              "</a><div><h3>" +
              nameOf(p) +
              "</h3>" +
              money(p.price) +
              '<div class="qty"><button aria-label="Diminuer" onclick="change(' +
              p.id +
              ',-1)"><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/></svg></button>' +
              basket[p.id] +
              '<button aria-label="Augmenter" onclick="change(' +
              p.id +
              ',1)"><svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14 M5 12h14"/></svg></button><button class="remove" style="width:auto;border:none;font-size:12px" onclick="change(' +
              p.id +
              ",-" +
              basket[p.id] +
              ')">Retirer</button></div></div><strong>' +
              money(p.price * basket[p.id]) +
              "</strong></div>",
          )
          .join("") +
        '</div><div class="bill"><h3>Total</h3><strong>' +
        money(total) +
        '</strong><p>Livraison à confirmer avec la boutique.</p><a class="cta" target="_blank" rel="noopener" href="https://wa.me/212638676326?text=' +
        encodeURIComponent(msg) +
        '">Commander sur WhatsApp <svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></a></div></div>'
      : '<p>Votre panier est vide.</p><a class="cta" href="#shop">Explorer la boutique <svg class="ui-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7 M7 7h10v10"/></svg></a>') +
    "</section>";
}
function head() {
  document.documentElement.style.setProperty(
    "--read",
    scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight),
  );
  $("header").classList.toggle("clear", !!$(".hero") && scrollY < 80);
}
function route() {
  let h = location.hash,
    p = products.find((p) => link(p) === h);
  if (h === "#selection" && $(".stage")) {
    selection(true);
    return;
  }
  document.body.style.overflow = "";
  clearModels();
  context?.revert();
  scrollTo(0, 0);
  $("aside").style.visibility = "hidden";
  context = gsap.context(() => {
    if (h === "#shop" || h.startsWith("#shop/"))
      shop(
        products.find((p) => encodeURIComponent(p.category) === h.slice(6))
          ?.category,
      );
    else if (h === "#cart") cart();
    else if (p) {
      detail(p);
      mountModels();
    } else home();
    if (!reduced) {
      if (!$(".hero")) gsap.from(".page", { opacity: 0, y: 14, duration: 0.4 });
      document.querySelectorAll(".cta").forEach((b) => {
        b.onpointermove = (e) => {
          let r = b.getBoundingClientRect();
          gsap.to(b, {
            x: (e.clientX - r.left - r.width / 2) * 0.1,
            y: (e.clientY - r.top - r.height / 2) * 0.2,
          });
        };
        b.onpointerleave = () => gsap.to(b, { x: 0, y: 0 });
      });
    }
  });
  ScrollTrigger.refresh();
  if (h === "#selection") selection(false);
  head();
}
addEventListener("scroll", head);
addEventListener("hashchange", route);
document.addEventListener("click", (e) => {
  let a = e.target.closest("a");
  if (a && a.hash === location.hash && a.hash) route();
});
save();
route();

document.fonts.ready.then(() => {
  ScrollTrigger.refresh();
  if (location.hash === "#selection") selection(false);
});
