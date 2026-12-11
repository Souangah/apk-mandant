import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Image,
  Linking,
  Dimensions
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Video } from "expo-av";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  orange: "#E67E22",
  green: "#2E7D32",
  red: "#E53935"
};

const API_MANDATS = "https://sidney-espace.sidneyespace.com/api/mandats.php";
const API_EN_ATTENTE = "https://sidney-espace.sidneyespace.com/api/reclamations-en-attente.php";
const API_EN_COURS = "https://sidney-espace.sidneyespace.com/api/reclamations-en-cours.php";
const API_CLOTUREES = "https://sidney-espace.sidneyespace.com/api/reclamations-cloturees.php";
const API_REJETEES = "https://sidney-espace.sidneyespace.com/api/reclamations-rejetees.php";

// Dossier assets à la racine du projet web
const BASE_ASSETS = "https://sidneyespace.com/Demo_Immobilier/";
// Secours : si le fichier a été déposé à côté de l'API (ancien emplacement d'upload)
const BASE_ASSETS_SECOURS = "https://sidney-espace.sidneyespace.com/";

// Dossiers par type de pièce
const DOSSIER_FACTURE = "assets/reclamations/factures/";
const DOSSIER_PREUVE = "assets/reclamations/preuves/";
const DOSSIER_CLOTURE = "assets/reclamations/clotures/";

// Définition des états (onglets du bas)
const ETATS = [
  { cle: "attente", label: "En attente", icon: "time", bg: "#FEF3E2", fg: COLORS.orange },
  { cle: "cours", label: "En cours", icon: "construct", bg: "#EAF2FF", fg: COLORS.blue },
  { cle: "cloturees", label: "Clôturées", icon: "checkmark-done", bg: "#E8F5E9", fg: COLORS.green },
  { cle: "rejetees", label: "Rejetées", icon: "close-circle", bg: "#FEF2F2", fg: COLORS.red }
];

// "2026-12-08" -> "08/12/2026"
const formaterDate = (date) => {
  if (!date) return "—";
  const d = String(date).slice(0, 10);
  const parts = d.split("-");
  if (parts.length !== 3) return d;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const cleMandat = (r) => String(r.mandat || r.mandat_intitule || "Sans mandat").trim();

// ─── Trouve le tableau de mandats quelle que soit la forme de la réponse ───
const extraireListe = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  const cles = ["mandats", "data", "liste", "result", "records", "rows"];
  for (const c of cles) {
    if (Array.isArray(data[c])) return data[c];
  }
  const premierTableau = Object.values(data).find((v) => Array.isArray(v));
  return premierTableau || [];
};

// ─── Uniformise un mandat de l'API : { numero, intitule } ───
const normaliserMandat = (m) => {
  const numero = String(
    m.numero || m.mandat || m.num_mandat || m.numero_mandat || m.code || m.id || ""
  ).trim();
  const intitule = String(
    m.intitule || m.mandat_intitule || m.libelle || m.designation || numero || "Sans mandat"
  ).trim();
  return { ...m, numero, intitule };
};

// ─── URLS POSSIBLES D'UN FICHIER STOCKÉ (principale + secours) ───
const urlsMedia = (chemin, dossier) => {
  if (!chemin) return [];
  const c = String(chemin).trim();
  if (!c) return [];
  if (c.startsWith("http://") || c.startsWith("https://")) return [c];
  const relatif = c.includes("/") ? c.replace(/^\/+/, "") : dossier + c;
  return [BASE_ASSETS + relatif, BASE_ASSETS_SECOURS + relatif];
};

// ─── TYPE DU FICHIER : image / video / pdf / autre ───
const typeFichier = (chemin) => {
  if (!chemin) return null;
  const c = String(chemin).toLowerCase().split("?")[0];
  if (/\.(jpg|jpeg|png|gif|webp|bmp|heic)$/.test(c)) return "image";
  if (/\.(mp4|mov|m4v|webm|avi|mkv)$/.test(c)) return "video";
  if (/\.pdf$/.test(c)) return "pdf";
  return "autre";
};

const { width: LARGEUR_ECRAN } = Dimensions.get("window");

export default function Travaux({ navigation }) {
  const { user } = useGlobalUser();

  const [listeMandats, setListeMandats] = useState([]);
  const [enAttente, setEnAttente] = useState([]);
  const [enCours, setEnCours] = useState([]);
  const [cloturees, setCloturees] = useState([]);
  const [rejetees, setRejetees] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [mandatSelectionne, setMandatSelectionne] = useState(null);
  const [etat, setEtat] = useState("attente");
  const [selection, setSelection] = useState(null);
  const [mediaPleinEcran, setMediaPleinEcran] = useState(null);
  const [mediaEnErreur, setMediaEnErreur] = useState({});

  const premierChoixFait = useRef(false);

  const chargerTravaux = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;

      const [resMandats, resAttente, resCours, resCloturees, resRejetees] = await Promise.all([
        fetch(`${API_MANDATS}?${base}`),
        fetch(`${API_EN_ATTENTE}?${base}`),
        fetch(`${API_EN_COURS}?${base}`),
        fetch(`${API_CLOTUREES}?${base}`),
        fetch(`${API_REJETEES}?${base}`)
      ]);

      const dataMandats = await resMandats.json().catch(() => null);
      const dataAttente = await resAttente.json().catch(() => ({}));
      const dataCours = await resCours.json().catch(() => ({}));
      const dataCloturees = await resCloturees.json().catch(() => ({}));
      const dataRejetees = await resRejetees.json().catch(() => ({}));

      // ─── MANDATS : n'importe quelle forme de réponse ───
      if (dataMandats && dataMandats.success === false) {
        console.log("Erreur mandats :", dataMandats.message);
      }
      setListeMandats(extraireListe(dataMandats).map(normaliserMandat));

      if (dataAttente.success) setEnAttente(dataAttente.reclamations || []);
      if (dataCours.success) setEnCours(dataCours.reclamations || []);
      if (dataCloturees.success) setCloturees(dataCloturees.reclamations || []);
      if (dataRejetees.success) setRejetees(dataRejetees.reclamations || []);

      if (!dataAttente.success) console.log("Erreur En attente :", dataAttente.message);
      if (!dataCours.success) console.log("Erreur En cours :", dataCours.message);
      if (!dataCloturees.success) console.log("Erreur Clôturées :", dataCloturees.message);
      if (!dataRejetees.success) console.log("Erreur Rejetées :", dataRejetees.message);
    } catch (e) {
      console.log("Erreur travaux :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom]);

  useEffect(() => {
    chargerTravaux();
  }, [chargerTravaux]);

  // Recharger quand on revient de NouvelleReclamation
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      chargerTravaux();
    });
    return unsubscribe;
  }, [navigation, chargerTravaux]);

  // ─── MANDATS = TOUS LES MANDATS, MÊME À 0 RÉCLAMATION ───
  const mandats = useMemo(() => {
    const groupes = {};

    listeMandats.forEach((m) => {
      const cle = m.numero || m.intitule;
      if (!groupes[cle]) {
        groupes[cle] = {
          cle,
          mandat: m.numero,
          mandat_intitule: m.intitule,
          attente: [],
          cours: [],
          cloturees: [],
          rejetees: []
        };
      }
    });

    const ajouter = (liste, cleEtat) => {
      liste.forEach((r) => {
        // La clé doit être la même que celle des mandats de l'API (numéro du mandat)
        const cle = cleMandat(r);
        if (!groupes[cle]) {
          groupes[cle] = {
            cle,
            mandat: r.mandat || "",
            mandat_intitule: r.mandat_intitule || cle,
            attente: [],
            cours: [],
            cloturees: [],
            rejetees: []
          };
        }
        groupes[cle][cleEtat].push(r);
      });
    };
    ajouter(enAttente, "attente");
    ajouter(enCours, "cours");
    ajouter(cloturees, "cloturees");
    ajouter(rejetees, "rejetees");

    return Object.values(groupes)
      .map((m) => ({ ...m, total: m.attente.length + m.cours.length + m.cloturees.length + m.rejetees.length }))
      .sort((a, b) => b.attente.length - a.attente.length || b.total - a.total);
  }, [listeMandats, enAttente, enCours, cloturees, rejetees]);

  useEffect(() => {
    if (mandats.length === 0) return;
    if (!premierChoixFait.current) {
      premierChoixFait.current = true;
      setMandatSelectionne(mandats[0].cle);
      return;
    }
    if (mandatSelectionne && !mandats.find((m) => m.cle === mandatSelectionne)) {
      setMandatSelectionne(mandats[0].cle);
    }
  }, [mandats, mandatSelectionne]);

  const mandatCourant = useMemo(
    () => mandats.find((m) => m.cle === mandatSelectionne) || null,
    [mandats, mandatSelectionne]
  );

  const reclamations = mandatCourant ? mandatCourant[etat] : [];
  const etatCourant = ETATS.find((e) => e.cle === etat);

  const choisirMandat = (cle) => {
    setMandatSelectionne(cle);
    const m = mandats.find((x) => x.cle === cle);
    if (m) {
      const premier = ETATS.find((e) => m[e.cle].length > 0);
      setEtat(premier ? premier.cle : "attente");
    }
  };

  // ─── OUVRIR LE FORMULAIRE AVEC LE MANDAT + LA LISTE DES MANDATS ───
  const ouvrirNouvelleReclamation = () => {
    navigation.navigate("NouvelleReclamation", {
      mandat: mandatCourant?.mandat || "",
      mandat_intitule: mandatCourant?.mandat_intitule || "",
      mandats: mandats
        .filter((m) => m.mandat)
        .map((m) => ({ numero: m.mandat, intitule: m.mandat_intitule }))
    });
  };

  // ─── AUTEUR : locataire si renseigné, sinon le mandant (cible = "Mandant") ───
  const auteurReclamation = (r) => {
    const locataire = String(r.locataire_nom || "").trim();
    if (locataire) {
      return { nom: locataire, role: "Locataire" };
    }
    return { nom: user?.nom_prenom || "Mandant", role: "Vous — Mandant" };
  };

  // ─── MINIATURE / BOUTON POUR UN FICHIER ───
  const rendreMedia = (chemin, titre, dossier) => {
    const urls = urlsMedia(chemin, dossier);
    if (urls.length === 0) return null;
    const type = typeFichier(chemin);
    const nomFichier = String(chemin).split("/").pop();

    const url = urls.find((u) => !mediaEnErreur[u]);

    if (!url) {
      return (
        <TouchableOpacity
          style={styles.mediaErreur}
          activeOpacity={0.8}
          onPress={() => Linking.openURL(urls[0])}
        >
          <Ionicons name="alert-circle" size={20} color={COLORS.orange} />
          <View style={styles.flex1}>
            <Text style={styles.mediaPdfTitre} numberOfLines={1}>
              {titre} — {nomFichier}
            </Text>
            <Text style={styles.mediaPdfSous}>
              Impossible de charger le fichier. Cliquer pour ouvrir.
            </Text>
          </View>
          <Ionicons name="open-outline" size={16} color={COLORS.grey} />
        </TouchableOpacity>
      );
    }

    if (type === "pdf") {
      return (
        <TouchableOpacity
          style={styles.mediaPdf}
          activeOpacity={0.8}
          onPress={() => Linking.openURL(url)}
        >
          <Ionicons name="document-text" size={22} color={COLORS.red} />
          <View style={styles.flex1}>
            <Text style={styles.mediaPdfTitre} numberOfLines={1}>
              {titre} (PDF)
            </Text>
            <Text style={styles.mediaPdfSous}>Cliquer pour ouvrir</Text>
          </View>
          <Ionicons name="open-outline" size={16} color={COLORS.grey} />
        </TouchableOpacity>
      );
    }

    if (type === "video") {
      return (
        <TouchableOpacity
          style={styles.mediaVideo}
          activeOpacity={0.85}
          onPress={() => setMediaPleinEcran({ url, type, titre })}
        >
          <Video
            source={{ uri: url }}
            style={styles.mediaVideoApercu}
            resizeMode="cover"
            shouldPlay={false}
            isMuted
            onError={() => setMediaEnErreur((p) => ({ ...p, [url]: true }))}
          />
          <View style={styles.mediaPlay}>
            <Ionicons name="play" size={22} color={COLORS.white} />
          </View>
          <Text style={styles.mediaVideoLabel}>{titre}</Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        style={styles.mediaImageWrap}
        activeOpacity={0.85}
        onPress={() => setMediaPleinEcran({ url, type: "image", titre })}
      >
        <Image
          source={{ uri: url }}
          style={styles.mediaImage}
          resizeMode="cover"
          onError={() => setMediaEnErreur((p) => ({ ...p, [url]: true }))}
        />
        <Text style={styles.mediaImageLabel}>{titre}</Text>
      </TouchableOpacity>
    );
  };

  // ─── PREUVE SUR LA CARTE EN ATTENTE ───
  const rendrePreuveCarte = (r) => {
    if (!String(r.preuve_reclamation || "").trim()) return null;
    return (
      <View
        style={styles.preuveCarte}
        onStartShouldSetResponder={() => true}
      >
        {rendreMedia(r.preuve_reclamation, "Preuve", DOSSIER_PREUVE)}
      </View>
    );
  };

  // ─── BLOC PIÈCES JOINTES DANS LE DÉTAIL ───
  const rendrePiecesJointes = (r) => {
    if (!r) return null;

    const aFacture = !!String(r.facture || "").trim();
    const aPreuve = !!String(r.preuve_reclamation || "").trim();
    const aPreuveCloture = !!String(r.preuve_cloture || "").trim();

    if (!aFacture && !aPreuve && !aPreuveCloture) {
      return (
        <View>
          <Text style={styles.detailLabel}>Pièces jointes</Text>
          <Text style={styles.detailValue}>Aucune pièce jointe pour cette réclamation.</Text>
        </View>
      );
    }

    return (
      <View>
        {aPreuve ? (
          <View>
            <Text style={styles.detailLabel}>Preuve de réclamation</Text>
            {rendreMedia(r.preuve_reclamation, "Preuve", DOSSIER_PREUVE)}
          </View>
        ) : null}

        {aFacture ? (
          <View>
            <Text style={styles.detailLabel}>Facture</Text>
            {rendreMedia(r.facture, "Facture", DOSSIER_FACTURE)}
          </View>
        ) : null}

        {aPreuveCloture ? (
          <View>
            <Text style={styles.detailLabel}>Preuve de clôture</Text>
            {rendreMedia(r.preuve_cloture, "Preuve de clôture", DOSSIER_CLOTURE)}
          </View>
        ) : null}
      </View>
    );
  };

  // ─── PETITES ICÔNES PIÈCES JOINTES SUR LA CARTE ───
  const rendreBadgesPieces = (r) => {
    const badges = [];
    if (String(r.facture || "").trim()) badges.push({ icon: "receipt", label: "Facture" });
    if (String(r.preuve_reclamation || "").trim()) badges.push({ icon: "image", label: "Preuve" });
    if (String(r.preuve_cloture || "").trim()) badges.push({ icon: "checkmark-circle", label: "Preuve clôture" });
    if (badges.length === 0) return null;
    return (
      <View style={styles.badgesPieces}>
        {badges.map((b) => (
          <View key={b.label} style={styles.badgePiece}>
            <Ionicons name={b.icon} size={11} color={COLORS.navy} />
            <Text style={styles.badgePieceText}>{b.label}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <Header
        variant="back"
        title="Travaux"
        onBackPress={() => navigation.goBack()}
      />

      {/* ───── BOUTON NOUVELLE RÉCLAMATION ───── */}
      <TouchableOpacity
        style={styles.btnNouvelle}
        activeOpacity={0.85}
        onPress={ouvrirNouvelleReclamation}
      >
        <Ionicons name="add-circle" size={20} color={COLORS.white} />
        <Text style={styles.btnNouvelleText}>Nouvelle réclamation</Text>
        <Ionicons name="chevron-forward" size={16} color={COLORS.white} />
      </TouchableOpacity>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              chargerTravaux();
            }}
          />
        }
      >
        {chargement ? (
          <ActivityIndicator color={COLORS.navy} style={{ marginTop: 30 }} />
        ) : mandats.length === 0 ? (
          <View style={[styles.emptyCard, styles.mx]}>
            <Ionicons name="construct-outline" size={32} color={COLORS.grey} />
            <Text style={styles.emptyText}>Aucun mandat pour le moment.</Text>
          </View>
        ) : (
          <View>
            {/* ═════════ MANDATS (HORIZONTAL) ═════════ */}
            <Text style={[styles.sectionTitre, styles.mx]}>
              Mes mandats ({mandats.length})
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.mandatsRow}
            >
              {mandats.map((m) => {
                const actif = m.cle === mandatSelectionne;
                return (
                  <TouchableOpacity
                    key={m.cle}
                    style={[styles.mandatCard, actif && styles.mandatCardActif]}
                    activeOpacity={0.85}
                    onPress={() => choisirMandat(m.cle)}
                  >
                    <Text
                      style={[styles.mandatTitre, actif && styles.textBlanc]}
                      numberOfLines={1}
                    >
                      {m.mandat_intitule}
                    </Text>
                    <Text style={[styles.mandatTotal, actif && styles.textBlancDim]}>
                      {m.total} réclamation{m.total > 1 ? "s" : ""}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* ═════════ ÉTATS DU MANDAT SÉLECTIONNÉ ═════════ */}
            {mandatCourant ? (
              <View style={styles.mx}>
                <View style={styles.mandatEntete}>
                  <Ionicons name="folder-open" size={16} color={COLORS.gold} />
                  <Text style={styles.mandatEnteteText} numberOfLines={1}>
                    {mandatCourant.mandat_intitule}
                  </Text>
                </View>

                <View style={styles.tabs}>
                  {ETATS.map((e) => {
                    const actif = etat === e.cle;
                    const total = mandatCourant[e.cle].length;
                    return (
                      <TouchableOpacity
                        key={e.cle}
                        style={[styles.tab, actif && { backgroundColor: e.fg, borderColor: e.fg }]}
                        activeOpacity={0.8}
                        onPress={() => setEtat(e.cle)}
                      >
                        <Ionicons name={e.icon} size={13} color={actif ? COLORS.white : e.fg} />
                        <Text style={[styles.tabText, actif && styles.textBlanc]}>{e.label}</Text>
                        <View style={[styles.tabBadge, actif && styles.tabBadgeActif]}>
                          <Text style={[styles.tabBadgeText, actif && { color: e.fg }]}>{total}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* ═════════ LISTE DES RÉCLAMATIONS ═════════ */}
                {reclamations.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Ionicons name={etatCourant.icon} size={28} color={COLORS.grey} />
                    <Text style={styles.emptyText}>
                      Aucune réclamation {etatCourant.label.toLowerCase()} pour ce mandat.
                    </Text>
                  </View>
                ) : (
                  reclamations.map((r) => {
                    const auteur = auteurReclamation(r);
                    return (
                      <TouchableOpacity
                        key={r.reclamation_id}
                        style={[styles.card, { borderLeftColor: etatCourant.fg }]}
                        activeOpacity={0.8}
                        onPress={() => setSelection({ ...r, _etat: etat })}
                      >
                        <View style={styles.cardTop}>
                          <View style={styles.flex1}>
                            <Text style={styles.cardTitre} numberOfLines={2}>
                              {r.titre || "Sans titre"}
                            </Text>
                            <Text style={styles.cardLocal} numberOfLines={1}>
                              {r.local_intitule || "Local non renseigné"}
                            </Text>
                          </View>
                          <View style={[styles.badgeEtat, { backgroundColor: etatCourant.bg }]}>
                            <Text style={[styles.badgeEtatText, { color: etatCourant.fg }]}>
                              {etatCourant.label}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.cardObjet} numberOfLines={2}>
                          {r.objet || "Aucun détail."}
                        </Text>

                        {rendreBadgesPieces(r)}

                        {/* ── PREUVE VISIBLE SUR LA CARTE EN ATTENTE ── */}
                        {etat === "attente" ? rendrePreuveCarte(r) : null}

                        <View style={styles.cardInfos}>
                          <View style={styles.infoRow}>
                            <Ionicons name="person" size={13} color={COLORS.grey} />
                            <Text style={styles.infoText} numberOfLines={1}>
                              {auteur.nom} • {auteur.role}
                            </Text>
                          </View>
                          <View style={styles.infoRow}>
                            <Ionicons name="calendar" size={13} color={COLORS.grey} />
                            <Text style={styles.infoText}>
                              {formaterDate(r.date_reclamation)} • {String(r.heure_reclamation || "").slice(0, 5)}
                            </Text>
                          </View>
                        </View>

                        {r.niveau_reclamation ? (
                          <Text style={styles.niveau}>Niveau : {r.niveau_reclamation}</Text>
                        ) : null}

                        {/* Date + motif du rejet visibles sur la carte */}
                        {etat === "rejetees" && r.date_rejet ? (
                          <Text style={styles.dateRejet}>
                            Rejetée le {formaterDate(r.date_rejet)}
                          </Text>
                        ) : null}
                        {etat === "rejetees" && (r.motif_rejet || r.commentaire_rejet || r.observation) ? (
                          <Text style={styles.motifRejet} numberOfLines={2}>
                            Motif : {r.motif_rejet || r.commentaire_rejet || r.observation}
                          </Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            ) : null}
          </View>
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* ───── DÉTAIL RÉCLAMATION ───── */}
      <Modal
        visible={!!selection}
        animationType="slide"
        transparent
        onRequestClose={() => setSelection(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                {selection?.titre || "Réclamation"}
              </Text>
              <TouchableOpacity onPress={() => setSelection(null)} hitSlop={10}>
                <Ionicons name="close" size={22} color={COLORS.navy} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.detailLabel}>Mandat / Local</Text>
              <Text style={styles.detailValue}>
                {selection?.mandat_intitule || "—"} • {selection?.local_intitule || "—"}
              </Text>

              <Text style={styles.detailLabel}>Faite par</Text>
              <Text style={styles.detailValue}>
                {selection ? auteurReclamation(selection).nom : "—"} • {selection ? auteurReclamation(selection).role : ""}
              </Text>
              {selection?.locataire_telephone ? (
                <Text style={styles.detailValue}>Tél : {selection.locataire_telephone}</Text>
              ) : null}

              <Text style={styles.detailLabel}>Description</Text>
              <Text style={styles.detailValue}>{selection?.objet || "Aucun détail."}</Text>

              {selection?.observation ? (
                <View>
                  <Text style={styles.detailLabel}>Observation</Text>
                  <Text style={styles.detailValue}>{selection.observation}</Text>
                </View>
              ) : null}

              {/* Motif du rejet dans le détail */}
              {selection?._etat === "rejetees" && (selection?.motif_rejet || selection?.commentaire_rejet) ? (
                <View>
                  <Text style={[styles.detailLabel, { color: COLORS.red }]}>Motif du rejet</Text>
                  <Text style={styles.detailValue}>{selection.motif_rejet || selection.commentaire_rejet}</Text>
                </View>
              ) : null}

              <Text style={styles.detailLabel}>Dates</Text>
              <Text style={styles.detailValue}>
                Réclamation : {formaterDate(selection?.date_reclamation)} • {String(selection?.heure_reclamation || "").slice(0, 5)}
              </Text>
              {selection?.date_debut_traitement ? (
                <Text style={styles.detailValue}>
                  Début traitement : {formaterDate(selection.date_debut_traitement)}
                </Text>
              ) : null}
              {selection?.date_fin_traitement ? (
                <Text style={styles.detailValue}>
                  Fin traitement : {formaterDate(selection.date_fin_traitement)}
                </Text>
              ) : null}
              {selection?.date_cloture ? (
                <Text style={styles.detailValue}>
                  Clôture : {formaterDate(selection.date_cloture)}
                </Text>
              ) : null}
              {selection?._etat === "rejetees" && selection?.date_rejet ? (
                <Text style={styles.detailValue}>
                  Rejet : {formaterDate(selection.date_rejet)}
                </Text>
              ) : null}

              {selection?.nom_prenon_agent ? (
                <View>
                  <Text style={styles.detailLabel}>Agent traitant</Text>
                  <Text style={styles.detailValue}>
                    {selection.nom_prenon_agent}
                    {selection.telephone_agent ? ` • ${selection.telephone_agent}` : ""}
                  </Text>
                </View>
              ) : null}

              {selection?.commentaire_cloture ? (
                <View>
                  <Text style={styles.detailLabel}>Commentaire de clôture</Text>
                  <Text style={styles.detailValue}>{selection.commentaire_cloture}</Text>
                </View>
              ) : null}

              {/* ═════════ PIÈCES JOINTES ═════════ */}
              {rendrePiecesJointes(selection)}
            </ScrollView>

            <TouchableOpacity
              style={styles.btnFermer}
              activeOpacity={0.8}
              onPress={() => setSelection(null)}
            >
              <Text style={styles.btnFermerText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ───── PLEIN ÉCRAN IMAGE / VIDÉO ───── */}
      <Modal
        visible={!!mediaPleinEcran}
        animationType="fade"
        transparent
        onRequestClose={() => setMediaPleinEcran(null)}
      >
        <View style={styles.pleinEcranOverlay}>
          <TouchableOpacity
            style={styles.pleinEcranFermer}
            onPress={() => setMediaPleinEcran(null)}
            hitSlop={10}
          >
            <Ionicons name="close" size={26} color={COLORS.white} />
          </TouchableOpacity>

          <Text style={styles.pleinEcranTitre}>{mediaPleinEcran?.titre || ""}</Text>

          {mediaPleinEcran?.type === "video" ? (
            <Video
              source={{ uri: mediaPleinEcran.url }}
              style={styles.pleinEcranVideo}
              resizeMode="contain"
              shouldPlay
              useNativeControls
            />
          ) : mediaPleinEcran?.type === "image" ? (
            <Image
              source={{ uri: mediaPleinEcran.url }}
              style={styles.pleinEcranImage}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.light
  },
  container: {
    flex: 1
  },
  mx: {
    marginHorizontal: 14
  },
  flex1: {
    flex: 1
  },
  textBlanc: {
    color: COLORS.white
  },
  textBlancDim: {
    color: "#C9D6F2"
  },

  /* ── Bouton Nouvelle réclamation ── */
  btnNouvelle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 11,
    marginHorizontal: 14,
    marginTop: 12
  },
  btnNouvelleText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800"
  },

  sectionTitre: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 14,
    marginBottom: 8
  },

  /* ── Mandats horizontaux ── */
  mandatsRow: {
    paddingHorizontal: 14,
    gap: 10,
    paddingBottom: 4
  },
  mandatCard: {
    minWidth: 140,
    maxWidth: 210,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  mandatCardActif: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy
  },
  mandatTitre: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "700"
  },
  mandatTotal: {
    color: COLORS.grey,
    fontSize: 10,
    marginTop: 3
  },

  /* ── En-tête mandat sélectionné ── */
  mandatEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 18
  },
  mandatEnteteText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800"
  },

  /* ── Onglets d'état ── */
  tabs: {
    flexDirection: "row",
    gap: 4,
    marginTop: 10,
    marginBottom: 12
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 3,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  tabText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.navy
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EEF1F6",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4
  },
  tabBadgeActif: {
    backgroundColor: COLORS.white
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.navy
  },

  /* ── Carte réclamation ── */
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E6EAF0",
    borderLeftWidth: 4
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8
  },
  cardTitre: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800"
  },
  cardLocal: {
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 2
  },
  badgeEtat: {
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8
  },
  badgeEtatText: {
    fontSize: 10,
    fontWeight: "800"
  },
  cardObjet: {
    color: "#334155",
    fontSize: 12,
    marginTop: 8,
    lineHeight: 17
  },
  badgesPieces: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8
  },
  badgePiece: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EEF1F6",
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8
  },
  badgePieceText: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700"
  },
  preuveCarte: {
    marginTop: 4
  },
  cardInfos: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5
  },
  infoText: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "600"
  },
  niveau: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 6
  },
  dateRejet: {
    color: COLORS.grey,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 8
  },
  motifRejet: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 4,
    lineHeight: 16
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginTop: 10
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 12,
    marginTop: 8,
    textAlign: "center"
  },
  bottomSpace: {
    height: 24
  },

  /* ── Médias ── */
  mediaImageWrap: {
    marginTop: 8
  },
  mediaImage: {
    width: "100%",
    height: 160,
    borderRadius: 10,
    backgroundColor: "#EEF1F6"
  },
  mediaImageLabel: {
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 4
  },
  mediaVideo: {
    marginTop: 8,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#000"
  },
  mediaVideoApercu: {
    width: "100%",
    height: 160
  },
  mediaPlay: {
    position: "absolute",
    top: "42%",
    left: "46%",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center"
  },
  mediaVideoLabel: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
    position: "absolute",
    bottom: 8,
    left: 10
  },
  mediaPdf: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 11,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#FECACA"
  },
  mediaPdfTitre: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700"
  },
  mediaPdfSous: {
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 2
  },
  mediaErreur: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FEF3E2",
    borderRadius: 10,
    padding: 11,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#FDE68A"
  },

  /* ── Modal détail ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end"
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    maxHeight: "85%"
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12
  },
  modalTitle: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800"
  },
  detailLabel: {
    color: COLORS.grey,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 12,
    textTransform: "uppercase"
  },
  detailValue: {
    color: COLORS.navy,
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18
  },
  btnFermer: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    marginTop: 16
  },
  btnFermerText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800"
  },

  /* ── Plein écran ── */
  pleinEcranOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
    padding: 14
  },
  pleinEcranFermer: {
    position: "absolute",
    top: 44,
    right: 16,
    zIndex: 2
  },
  pleinEcranTitre: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 12
  },
  pleinEcranImage: {
    width: LARGEUR_ECRAN - 28,
    height: LARGEUR_ECRAN,
    borderRadius: 8
  },
  pleinEcranVideo: {
    width: LARGEUR_ECRAN - 28,
    height: 320,
    borderRadius: 8
  }
});