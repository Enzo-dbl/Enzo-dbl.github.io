document.documentElement.classList.add("js");

// ===== En-tête : filet sous la barre au défilement =====
const header = document.getElementById("header");
const majHeader = () => header.classList.toggle("scroll", window.scrollY > 10);
window.addEventListener("scroll", majHeader, { passive: true });
majHeader();

// ===== Menu mobile =====
const btnNav = document.getElementById("btnNav");
const mainNav = document.getElementById("mainNav");
btnNav.addEventListener("click", () => {
    const ouvert = mainNav.classList.toggle("ouvert");
    btnNav.setAttribute("aria-expanded", ouvert);
});
mainNav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    mainNav.classList.remove("ouvert");
    btnNav.setAttribute("aria-expanded", "false");
}));

// ===== Lien actif dans le menu =====
const liens = [...document.querySelectorAll(".navLink")];
const cibles = liens.map(l => document.querySelector(l.getAttribute("href")));
window.addEventListener("scroll", () => {
    let actif = null;
    cibles.forEach((s, i) => { if (s && window.scrollY >= s.offsetTop - 140) actif = i; });
    liens.forEach((l, i) => l.classList.toggle("actif", i === actif));
}, { passive: true });

// ===== Panneau latéral (parcours, expériences, certification) =====
const overlay = document.getElementById("overlayInfo");
const overlayBack = document.getElementById("overlayBack");
const overlayContent = document.getElementById("overlayContent");
const btnFermer = document.getElementById("overlayClose");
let declencheur = null;

let minuterieFermeture = null;
function ouvrirPanneau(id, depuis) {
    // Interruptible : si le panneau se refermait, on annule et il repart de sa position actuelle
    clearTimeout(minuterieFermeture);
    declencheur = depuis || declencheur;
    overlayContent.innerHTML = document.getElementById(id).innerHTML;
    const titre = overlayContent.querySelector("h3");
    if (titre) titre.id = "overlayTitre";
    const dejaVisible = !overlay.hidden;
    overlay.hidden = false;
    overlay.scrollTop = 0;
    if (dejaVisible) {
        overlay.classList.add("ouvert");
        overlayBack.classList.add("visible");
    } else {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            overlay.classList.add("ouvert");
            overlayBack.classList.add("visible");
        }));
    }
    document.body.style.overflow = "hidden";
    btnFermer.focus({ preventScroll: true });
}
function fermerPanneau() {
    if (overlay.hidden || !overlay.classList.contains("ouvert")) return;
    overlay.classList.remove("ouvert");
    overlayBack.classList.remove("visible");
    document.body.style.overflow = "";
    // On cache le panneau seulement une fois sorti de l'écran (même chemin qu'à l'entrée)
    const duree = parseFloat(getComputedStyle(overlay).transitionDuration) * 1000 || 0;
    minuterieFermeture = setTimeout(() => { overlay.hidden = true; }, duree + 50);
    if (declencheur) declencheur.focus({ preventScroll: true });
    declencheur = null;
}
document.querySelectorAll("[data-panel]").forEach(b =>
    b.addEventListener("click", () => ouvrirPanneau(b.dataset.panel, b))
);
btnFermer.addEventListener("click", fermerPanneau);
overlayBack.addEventListener("click", fermerPanneau);
document.addEventListener("keydown", e => {
    if (overlay.hidden) return;
    if (e.key === "Escape") fermerPanneau();
    // garder le focus clavier dans le panneau
    if (e.key === "Tab") {
        const f = [...overlay.querySelectorAll("a[href], button, [tabindex=\"0\"]")];
        const premier = f[0], dernier = f[f.length - 1];
        if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
    }
});

// ===== Compétences : Techniques / Humaines =====
const onglets = [...document.querySelectorAll(".compNavBtn")];
function choisirOnglet(btn, focus) {
    onglets.forEach(b => {
        const actif = b === btn;
        b.classList.toggle("actif", actif);
        b.setAttribute("aria-selected", actif);
        b.tabIndex = actif ? 0 : -1;
    });
    document.querySelectorAll(".onglet").forEach(o => o.hidden = o.id !== btn.dataset.onglet);
    if (focus) btn.focus();
    if (btn.dataset.onglet === "techniques") majJauge();
}
onglets.forEach((btn, i) => {
    btn.addEventListener("click", () => choisirOnglet(btn));
    // Flèches gauche/droite, Début/Fin : on passe d'un onglet à l'autre (motif ARIA Tabs)
    btn.addEventListener("keydown", e => {
        const n = onglets.length;
        const cible = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (cible === undefined) return;
        e.preventDefault();
        choisirOnglet(onglets[cible], true);
    });
});

// ===== Compétences techniques : domaines + jauge =====
const jauge = document.getElementById("jaugeNiveau");
const jaugeText = document.getElementById("jaugeText");
function majJauge() {
    const visible = document.querySelector(".compBody:not([hidden])");
    if (!visible) return;
    // La jauge part de sa valeur actuelle vers la nouvelle (pas de retour à zéro)
    requestAnimationFrame(() => jauge.style.transform = "scaleX(" + visible.dataset.niveau / 100 + ")");
    jaugeText.textContent = "Niveau : " + visible.dataset.label;
}
document.querySelectorAll(".compNavButton").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".compNavButton").forEach(b => { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", b === btn); });
        document.querySelectorAll(".compBody").forEach(c => c.hidden = c.id !== btn.dataset.comp);
        majJauge();
    });
});
document.querySelectorAll(".compTitle").forEach(t => {
    t.setAttribute("aria-expanded", "false");
    t.addEventListener("click", () => {
        const ouvert = t.parentElement.classList.toggle("ouvert");
        t.setAttribute("aria-expanded", ouvert);
    });
});
majJauge();

// ===== Projets : un projet à la fois, flèches haut / bas =====
const listeProjets = document.getElementById("listeProjets");
if (listeProjets) {
    const items = [...listeProjets.children];
    const compteur = document.getElementById("prjCompteur");
    let courant = 0;
    const deux = n => String(n).padStart(2, "0");
    function montrerProjet(i, sens) {
        courant = (i + items.length) % items.length;
        items.forEach((li, k) => {
            li.classList.toggle("actif", k === courant);
            li.dataset.sens = sens || "";
        });
        const titre = items[courant].querySelector("h3").textContent;
        compteur.innerHTML = '<span aria-hidden="true">' + deux(courant + 1) + " / " + deux(items.length) + '</span><span class="visually-hidden">Projet ' + (courant + 1) + " sur " + items.length + " : " + titre + "</span>";
    }
    document.getElementById("prjPrec").addEventListener("click", () => montrerProjet(courant - 1, "haut"));
    document.getElementById("prjSuiv").addEventListener("click", () => montrerProjet(courant + 1, "bas"));
    montrerProjet(0);
}
