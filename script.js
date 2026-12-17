/* ========== 1. RÉGLAGES (modifiez ici) ========== */
const DEVISE = "DT";
// Numéro WhatsApp qui recevra les commandes et réservations,
// avec l'indicatif, sans "+" ni espaces (ex. "216XXXXXXXX").
// Tant qu'il est vide, le site est en démonstration : rien n'est envoyé.
const WHATSAPP = "";

/* ========== 2. OUTILS ========== */
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const formatPrix = (n) => n.toFixed(2).replace(".", ",") + " " + DEVISE;

function envoyer(texte, zone) {
  zone.classList.remove("erreur");
  if (!WHATSAPP) {
    zone.textContent = "Mode démonstration : votre demande n'a pas été envoyée. Merci de nous appeler.";
    return false;
  }
  window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texte), "_blank", "noopener");
  zone.textContent = "Envoyez le message dans WhatsApp pour finaliser votre demande.";
  return true;
}

/* ========== 3. PRODUITS (lus depuis le HTML) ========== */
const produits = {};
$$(".plat").forEach((plat) => {
  const id = plat.dataset.id;
  const prix = Number(plat.dataset.prix);
  const nom = plat.querySelector("h4").textContent.trim();
  produits[id] = { nom, prix };
  plat.querySelector(".prix").textContent = formatPrix(prix);
  const bouton = plat.querySelector(".ajouter");
  bouton.setAttribute("aria-label", "Ajouter " + nom + " au panier");
  bouton.addEventListener("click", () => {
    changerQuantite(id, 1);
    notifier(nom + " ajouté au panier");
  });
});

/* ========== 4. PANIER ========== */
let panier = {}; // { id: quantité }
try {
  const sauvegarde = JSON.parse(localStorage.getItem("eclat-panier")) || {};
  for (const id in sauvegarde) {
    if (produits[id] && sauvegarde[id] > 0) panier[id] = sauvegarde[id];
  }
} catch (e) { /* stockage indisponible */ }

function changerQuantite(id, delta) {
  panier[id] = (panier[id] || 0) + delta;
  if (panier[id] <= 0) delete panier[id];
  $("#retour-commande").textContent = "";
  afficherPanier();
}

function creerBouton(texte, label, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = texte;
  b.setAttribute("aria-label", label);
  b.addEventListener("click", action);
  return b;
}

function afficherPanier() {
  const liste = $("#panier-liste");
  liste.innerHTML = "";
  let total = 0, nombre = 0;

  for (const id in panier) {
    const { nom, prix } = produits[id];
    const q = panier[id];
    total += prix * q;
    nombre += q;

    const ligne = document.createElement("li");
    ligne.className = "ligne";
    const titre = document.createElement("span");
    titre.textContent = nom;
    const sousTotal = document.createElement("strong");
    sousTotal.textContent = formatPrix(prix * q);
    const quantite = document.createElement("div");
    quantite.className = "quantite";
    const valeur = document.createElement("span");
    valeur.textContent = q;
    quantite.append(
      creerBouton("−", "Retirer un " + nom, () => changerQuantite(id, -1)),
      valeur,
      creerBouton("+", "Ajouter un " + nom, () => changerQuantite(id, 1))
    );
    const retirer = creerBouton("Retirer", "Retirer " + nom, () => changerQuantite(id, -panier[id]));
    retirer.className = "retirer";
    ligne.append(titre, sousTotal, quantite, retirer);
    liste.append(ligne);
  }

  $("#total").textContent = formatPrix(total);
  $("#compteur").textContent = nombre;
  $("#panier-vide").hidden = nombre > 0;
  try { localStorage.setItem("eclat-panier", JSON.stringify(panier)); } catch (e) {}
}

function ouvrirPanier(ouvert) {
  $("#panier").classList.toggle("ouvert", ouvert);
  $("#voile").classList.toggle("ouvert", ouvert);
  $("#panier").inert = !ouvert;
}
$("#ouvrir-panier").addEventListener("click", () => ouvrirPanier(true));
$("#fermer-panier").addEventListener("click", () => ouvrirPanier(false));
$("#voile").addEventListener("click", () => ouvrirPanier(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") ouvrirPanier(false); });

$("#formulaire-commande").addEventListener("submit", (e) => {
  e.preventDefault();
  const zone = $("#retour-commande");
  const ids = Object.keys(panier);
  if (ids.length === 0) {
    zone.textContent = "Ajoutez au moins un plat avant de commander.";
    zone.classList.add("erreur");
    return;
  }
  const d = new FormData(e.target);
  const lignes = ids.map((id) => "- " + panier[id] + " x " + produits[id].nom);
  const texte = ["Commande Éclat", ...lignes, "Total : " + $("#total").textContent,
    "Nom : " + d.get("nom"), "Tél : " + d.get("telephone"), d.get("mode")].join("\n");
  envoyer(texte, zone);
});

/* ========== 5. NOTIFICATION ========== */
let minuteur;
function notifier(message) {
  const n = $("#notification");
  n.textContent = message;
  n.classList.add("visible");
  clearTimeout(minuteur);
  minuteur = setTimeout(() => n.classList.remove("visible"), 2000);
}

/* ========== 6. FILTRES DE LA CARTE ========== */
$$(".filtre").forEach((bouton) => {
  bouton.addEventListener("click", () => {
    $$(".filtre").forEach((b) => b.classList.toggle("actif", b === bouton));
    const choix = bouton.dataset.filtre;
    $$(".categorie").forEach((c) => {
      c.hidden = choix !== "tout" && c.dataset.categorie !== choix;
    });
  });
});

/* ========== 7. MENU MOBILE ========== */
$("#bouton-menu").addEventListener("click", () => {
  const ouvert = $("#navigation").classList.toggle("ouvert");
  $("#bouton-menu").setAttribute("aria-expanded", ouvert);
});
$$("#navigation a").forEach((a) => a.addEventListener("click", () => {
  $("#navigation").classList.remove("ouvert");
  $("#bouton-menu").setAttribute("aria-expanded", false);
}));

/* ========== 8. RÉSERVATION ========== */
const champDate = $("#date");
const maintenant = new Date();
champDate.min = new Date(maintenant - maintenant.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

$("#formulaire-reservation").addEventListener("submit", (e) => {
  e.preventDefault();
  const zone = $("#retour-reservation");
  const d = new FormData(e.target);
  if (new Date(d.get("date") + "T" + d.get("heure")) < new Date()) {
    zone.textContent = "Cette heure est déjà passée. Choisissez un autre créneau.";
    zone.classList.add("erreur");
    return;
  }
  const texte = ["Réservation Éclat", "Nom : " + d.get("nom"), "Tél : " + d.get("telephone"),
    "Date : " + d.get("date").split("-").reverse().join("/") + " à " + d.get("heure"),
    "Personnes : " + d.get("personnes"), "Message : " + (d.get("message") || "-")].join("\n");
  if (envoyer(texte, zone)) e.target.reset();
});

afficherPanier();
