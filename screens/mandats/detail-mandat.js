import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";

import Header from "../../config/header";

/* ════════════════════════════════════════════════════════════
   1. CONSTANTES
   ════════════════════════════════════════════════════════════ */

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF"
};

const API_LOCAUX = "https://sidney-espace.sidneyespace.com/api/locaux-mandat.php";

// Les 4 états possibles d'un local (clé = valeur en base)
const ETATS = {
  Occuper: { label: "Occupé", color: "#1E8E3E", bg: "#E6F4EA" },
  Vacant: { label: "Vacant", color: "#E65100", bg: "#FFF3E0" },
  Reserver: { label: "Réservé", color: "#1565C0", bg: "#E3F2FD" },
  Inactif: { label: "Inactif", color: "#8A94A6", bg: "#F1F1F1" }
};

const ORDRE_ETATS = ["Occuper", "Vacant", "Reserver", "Inactif"];

const NOMS_MOIS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre"
];

// Nombre de mois proposés dans la liste défilante (mois en cours inclus)
const NB_MOIS_HISTORIQUE = 24;

/* ════════════════════════════════════════════════════════════
   2. FONCTIONS UTILES
   ════════════════════════════════════════════════════════════ */

// Période du mois en cours : "AAAA-MM"
const periodeCourante = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// "AAAA-MM" décalée de n mois
const decalerPeriode = (periode, delta) => {
  const [annee, mois] = String(periode || "").split("-").map(Number);
  const d = new Date(annee, mois - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// ✅ Jamais au-delà du mois en cours (le format AAAA-MM se compare comme du texte)
const bornerPeriode = (periode) => {
  const max = periodeCourante();
  return !/^\d{4}-\d{2}$/.test(String(periode || "")) || periode > max ? max : periode;
};

// Liste des périodes : du mois en cours vers les mois précédents
const listePeriodes = () => {
  const max = periodeCourante();
  return Array.from({ length: NB_MOIS_HISTORIQUE }, (_, i) => decalerPeriode(max, -i));
};

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

// Texte sans accents ni majuscules, pour la recherche
const normaliser = (t) =>
  String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Un local correspond si tous les mots tapés se trouvent dans ses infos
const correspondRecherche = (local, recherche) => {
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  if (mots.length === 0) return true;
  const etat = ETATS[cleEtat(local.etat)]?.label || local.etat;
  const texte = normaliser([local.intitule, local.code, local.nom_locataire, local.profession, local.motif_local_inactif, etat].join(" "));
  return mots.every((m) => texte.includes(m));
};

// Retrouve la clé d'état (Occuper, Vacant...) sans tenir compte de la casse
const cleEtat = (etat) => {
  const e = String(etat || "").trim().toLowerCase();
  return ORDRE_ETATS.find((k) => k.toLowerCase() === e) || null;
};

// "2026-10" -> "octobre 2026"
const libellePeriode = (periode) => {
  const [annee, mois] = String(periode || "").split("-").map(Number);
  if (!annee || !mois || mois < 1 || mois > 12) return "";
  return `${NOMS_MOIS[mois - 1]} ${annee}`;
};

// "2024-10-12" -> "12 oct. 2024" | "0000-00-00" / vide -> ""
const formaterDate = (date) => {
  const d = String(date || "").trim();
  if (!d || d === "0000-00-00" || d === "0000-00-00 00:00:00") return "";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};

// Durée entre la date de fin du dernier contrat et aujourd'hui
// Ex : "3 mois et 12 jours" | "1 mois" | "12 jours" | "Aujourd'hui"
const dureeVacance = (date) => {
  const d = String(date || "").trim();
  if (!d || d === "0000-00-00" || d === "0000-00-00 00:00:00") return "";

  const debut = new Date(d);
  if (isNaN(debut.getTime())) return "";

  const aujourdHui = new Date();
  aujourdHui.setHours(0, 0, 0, 0);
  debut.setHours(0, 0, 0, 0);

  if (debut.getTime() >= aujourdHui.getTime()) return "Aujourd'hui";

  // Nombre de mois complets écoulés
  let mois = (aujourdHui.getFullYear() - debut.getFullYear()) * 12
    + (aujourdHui.getMonth() - debut.getMonth());
  if (aujourdHui.getDate() < debut.getDate()) {
    mois -= 1;
  }

  // Jours restants après ces mois complets
  const dateApresMois = new Date(debut);
  dateApresMois.setMonth(debut.getMonth() + mois);
  const jours = Math.floor((aujourdHui.getTime() - dateApresMois.getTime()) / (1000 * 60 * 60 * 24));

  if (mois <= 0) {
    return `${jours} jour${jours > 1 ? "s" : ""}`;
  }
  if (jours <= 0) {
    return `${mois} mois`;
  }
  return `${mois} mois et ${jours} jour${jours > 1 ? "s" : ""}`;
};

/* ════════════════════════════════════════════════════════════
   3. COMPOSANTS
   ════════════════════════════════════════════════════════════ */

// ─── Bandeau compact : lieu + type de bien (le nom est déjà dans le Header) ───
function InfosMandat({ lieu, typeBien }) {
  if (!lieu && !typeBien) return null;
  return (
    <View style={styles.infosMandat}>
      {!!lieu && (
        <View style={styles.infosMandatItem}>
          <Ionicons name="location-outline" size={14} color={COLORS.grey} />
          <Text style={styles.infosMandatTexte} numberOfLines={1}>{lieu}</Text>
        </View>
      )}
      {!!typeBien && (
        <View style={styles.infosMandatTag}>
          <Text style={styles.infosMandatTagTexte}>{typeBien}</Text>
        </View>
      )}
    </View>
  );
}

// ─── Champ de recherche ───
function Recherche({ valeur, onChange }) {
  return (
    <View style={styles.recherche}>
      <Ionicons name="search" size={16} color={COLORS.grey} />
      <TextInput
        style={styles.rechercheInput}
        value={valeur}
        onChangeText={onChange}
        placeholder="Rechercher un local, un locataire, une profession…"
        placeholderTextColor={COLORS.grey}
        autoCorrect={false}
        returnKeyType="search"
      />
      {!!valeur && (
        <TouchableOpacity onPress={() => onChange("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close-circle" size={18} color={COLORS.grey} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Sélecteur de période : flèches + liste défilante des mois ───
// Le mois en cours est la limite : impossible d'aller vers une période future.
function SelecteurPeriode({ periode, onChange, desactive }) {
  const scrollRef = useRef(null);
  const positions = useRef({});
  const max = periodeCourante();
  const estMax = periode >= max;
  const periodes = listePeriodes();
  const estMin = periode <= periodes[periodes.length - 1];

  // Ramène la puce sélectionnée dans la zone visible
  useEffect(() => {
    const x = positions.current[periode];
    if (scrollRef.current && x !== undefined) {
      scrollRef.current.scrollTo({ x: Math.max(0, x - 120), animated: true });
    }
  }, [periode]);

  const choisir = (p) => {
    const borne = bornerPeriode(p);
    if (borne !== periode) onChange(borne);
  };

  return (
    <View style={styles.periodeBloc}>
      <View style={styles.periodeRow}>
        <TouchableOpacity
          style={[styles.periodeBtn, (estMin || desactive) && styles.periodeBtnOff]}
          onPress={() => choisir(decalerPeriode(periode, -1))}
          disabled={estMin || desactive}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-back" size={16} color={COLORS.navy} />
        </TouchableOpacity>

        <View style={styles.periodeCentre}>
          <Text style={styles.periodeLabel}>{libellePeriode(periode)}</Text>
          {estMax && <Text style={styles.periodeEnCours}>Mois en cours</Text>}
        </View>

        <TouchableOpacity
          style={[styles.periodeBtn, (estMax || desactive) && styles.periodeBtnOff]}
          onPress={() => choisir(decalerPeriode(periode, 1))}
          disabled={estMax || desactive}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-forward" size={16} color={estMax ? COLORS.grey : COLORS.navy} />
        </TouchableOpacity>
      </View>

      {/* Mois défilants : le plus récent à gauche, puis les mois précédents */}
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.moisRow}
      >
        {periodes.map((p) => {
          const [a, m] = p.split("-").map(Number);
          const actif = p === periode;
          return (
            <TouchableOpacity
              key={p}
              onLayout={(ev) => { positions.current[p] = ev.nativeEvent.layout.x; }}
              style={[styles.moisChip, actif && styles.moisChipActif]}
              onPress={() => choisir(p)}
              disabled={desactive && !actif}
              activeOpacity={0.8}
            >
              <Text style={[styles.moisChipMois, actif && styles.moisChipTexteActif]}>
                {MOIS_COURTS[m - 1]}
              </Text>
              <Text style={[styles.moisChipAnnee, actif && styles.moisChipTexteActif]}>{a}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── Tuiles d'état (touche = filtre la liste) ───
function TuilesEtat({ compteurs, filtre, onChange }) {
  return (
    <View
      style={styles.tuilesRow}
    >
      {ORDRE_ETATS.map((cle) => {
        const e = ETATS[cle];
        const actif = filtre === cle;

        return (
          <TouchableOpacity
            key={cle}
            style={[
              styles.tuile,
              actif && { backgroundColor: e.bg, borderColor: e.color }
            ]}
            activeOpacity={0.8}
            onPress={() => onChange(actif ? "Tous" : cle)}
          >
            <Text
              style={[styles.tuileValeur, { color: e.color }]}
            >
              {compteurs[cle] || 0}
            </Text>
            <Text
              style={styles.tuileLabel}
            >
              {e.label}s
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Filtres (puces avec compteur) ───
function Filtres({ filtre, total, compteurs, onChange }) {
  const puces = [{ cle: "Tous", label: "Tous", n: total }].concat(
    ORDRE_ETATS.map((k) => ({ cle: k, label: ETATS[k].label, n: compteurs[k] || 0 }))
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterRow}
    >
      {puces.map((p) => (
        <TouchableOpacity
          key={p.cle}
          style={[styles.chip, filtre === p.cle && styles.chipActive]}
          onPress={() => onChange(p.cle)}
          activeOpacity={0.8}
        >
          <Text
            style={[styles.chipText, filtre === p.cle && styles.chipTextActive]}
          >
            {p.label}
          </Text>
          <View
            style={[styles.chipCount, filtre === p.cle && styles.chipCountActive]}
          >
            <Text
              style={[styles.chipCountText, filtre === p.cle && styles.chipCountTextActive]}
            >
              {p.n}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

// ─── Card d'un local : intitulé + locataire + profession + dates du contrat ───
// Si le local est Inactif : on affiche le motif local inactif.
function LigneLocal({ local }) {
  const cle = cleEtat(local.etat);
  const e = cle ? ETATS[cle] : null;
  const aLocataire = String(local.nom_locataire || "").trim() !== "";
  const dateEntree = formaterDate(local.date_entree);
  const dateSortie = formaterDate(local.date_sortie);
  const dateFinDernierContrat = formaterDate(local.date_fin_dernier_contrat);
  const duree = dureeVacance(local.date_fin_dernier_contrat);
  const estVacant = cle === "Vacant";
  const estInactif = cle === "Inactif";
  const motifInactif = String(local.motif_local_inactif || "").trim();

  return (
    <View
      style={styles.card}
    >
      {/* Barre colorée selon l'état */}
      <View
        style={[styles.cardBarre, { backgroundColor: e?.color || COLORS.grey }]}
      />

      <View
        style={styles.cardContenu}
      >
        <View
          style={styles.cardLigne1}
        >
          <View
            style={[styles.iconBox, { backgroundColor: e?.bg || "#EAF2FF" }]}
          >
            <Ionicons
              name="home"
              size={16}
              color={e?.color || COLORS.blue}
            />
          </View>

          <Text
            style={styles.intitule}
            numberOfLines={2}
          >
            {local.intitule}
          </Text>

          {!!e && (
            <View
              style={[styles.badge, { backgroundColor: e.bg }]}
            >
              <View
                style={[styles.badgeDot, { backgroundColor: e.color }]}
              />
              <Text
                style={[styles.badgeText, { color: e.color }]}
              >
                {e.label}
              </Text>
            </View>
          )}
        </View>

        {/* ─── Infos du contrat Actif ─── */}
        {aLocataire ? (
          <View
            style={styles.infosContrat}
          >
            <Text
              style={styles.infoLigne}
            >
              Locataire :{" "}
              <Text
                style={styles.infoValeur}
              >
                {local.nom_locataire}
              </Text>
            </Text>

            {!!String(local.profession || "").trim() && (
              <Text
                style={styles.infoLigne}
              >
                Profession :{" "}
                <Text
                  style={styles.infoValeur}
                >
                  {local.profession}
                </Text>
              </Text>
            )}

            {/* ─── Dates du contrat ─── */}
            {!!dateEntree && (
              <Text
                style={styles.infoLigne}
              >
                Date d'entrée :{" "}
                <Text
                  style={styles.infoValeur}
                >
                  {dateEntree}
                </Text>
              </Text>
            )}

            {!!dateSortie && (
              <Text
                style={styles.infoLigne}
              >
                Date de sortie :{" "}
                <Text
                  style={styles.infoValeur}
                >
                  {dateSortie}
                </Text>
              </Text>
            )}
          </View>
        ) : estInactif ? (
          <View
            style={styles.infosContrat}
          >
            <Text
              style={styles.infoLigne}
            >
              Motif d'inactivation :{" "}
              <Text
                style={[styles.infoValeur, { color: "#8A94A6" }]}
              >
                {motifInactif || "Motif non renseigné"}
              </Text>
            </Text>
          </View>
        ) : (
          <View
            style={styles.infosContrat}
          >
            <Text
              style={styles.sansLocataire}
            >
              Aucun locataire
            </Text>

            {/* ─── Vacant depuis + durée de vacance ─── */}
            {estVacant && !!dateFinDernierContrat && (
              <>
                <Text
                  style={styles.infoLigne}
                >
                  Vacant depuis :{" "}
                  <Text
                    style={styles.infoValeur}
                  >
                    {dateFinDernierContrat}
                  </Text>
                </Text>

                {!!duree && (
                  <Text
                    style={styles.infoLigne}
                  >
                    Durée de vacance :{" "}
                    <Text
                      style={[styles.infoValeur, { color: "#E65100" }]}
                    >
                      {duree}
                    </Text>
                  </Text>
                )}
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   4. ÉCRAN PRINCIPAL
   ════════════════════════════════════════════════════════════ */

export default function DetailMandat() {
  const navigation = useNavigation();
  const route = useRoute();
  const { numero, titre } = route.params || {};

  const [filtre, setFiltre] = useState("Tous");
  const [recherche, setRecherche] = useState("");
  const [mandat, setMandat] = useState(null);
  const [locaux, setLocaux] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Période en cours par défaut : AAAA-MM (jamais au-delà)
  const [periode, setPeriode] = useState(periodeCourante);

  // Numéro de la dernière requête : une réponse plus ancienne (période
  // quittée entre-temps) est ignorée pour ne pas écraser les bonnes infos.
  const requeteRef = useRef(0);

  // ─── Chargement des locaux du mandat ───
  const chargerLocaux = useCallback(async () => {
    if (!numero) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    const idRequete = ++requeteRef.current;
    const periodeDemandee = bornerPeriode(periode);

    try {
      const res = await fetch(
        `${API_LOCAUX}?mandat=${encodeURIComponent(numero)}&periode=${encodeURIComponent(periodeDemandee)}&_=${Date.now()}`,
        { headers: { "Cache-Control": "no-cache" } }
      );
      const data = await res.json();

      if (idRequete !== requeteRef.current) return; // période déjà changée

      if (data.success) {
        setMandat(data.mandat);
        setLocaux(data.locaux || []);
      } else {
        setLocaux([]);
        console.log("Erreur locaux :", data.message, data.error);
      }
    } catch (e) {
      if (idRequete !== requeteRef.current) return;
      console.log("Erreur locaux :", e);
    } finally {
      if (idRequete === requeteRef.current) {
        setChargement(false);
        setRefreshing(false);
      }
    }
  }, [numero, periode]);

  useEffect(() => {
    chargerLocaux();
  }, [chargerLocaux]);

  // ✅ Changement de période : on vide les infos de l'ancienne période,
  //    on affiche le chargement, puis useEffect recharge tout pour la nouvelle.
  const changerPeriode = useCallback((nouvelle) => {
    const p = bornerPeriode(nouvelle);
    if (p === periode) return;
    setChargement(true);
    setLocaux([]);
    setFiltre("Tous");
    setPeriode(p);
  }, [periode]);

  // ─── Données dérivées ───
  const compteurs = locaux.reduce((acc, l) => {
    const k = cleEtat(l.etat);
    if (k) acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

  const liste = locaux
    .filter((l) => filtre === "Tous" || cleEtat(l.etat) === filtre)
    .filter((l) => correspondRecherche(l, recherche));

  const nomMandat = titre || mandat?.intitule || "Détail du mandat";
  const lieu = [mandat?.quartier, mandat?.ville].filter(Boolean).join(", ");
  const typeBien = mandat?.type_bien || "";

  // ─── Rendu ───
  return (
    <View
      style={styles.screen}
    >
      <Header
        title={nomMandat}
        showBack={true}
        onBack={() => navigation.goBack()}
      />

      <View
        style={styles.sheet}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                // Si le mois a changé depuis l'ouverture, on ne reste pas sur une période future
                const p = bornerPeriode(periode);
                setRefreshing(true);
                if (p !== periode) changerPeriode(p);
                else chargerLocaux();
              }}
            />
          }
        >
          <InfosMandat
            lieu={lieu}
            typeBien={typeBien}
          />

          <SelecteurPeriode
            periode={periode}
            onChange={changerPeriode}
            desactive={chargement}
          />

          <TuilesEtat
            compteurs={compteurs}
            filtre={filtre}
            onChange={setFiltre}
          />

          <Text
            style={styles.sectionTitre}
          >
            Locaux du mandat
          </Text>

          <Recherche
            valeur={recherche}
            onChange={setRecherche}
          />

          <Filtres
            filtre={filtre}
            total={locaux.length}
            compteurs={compteurs}
            onChange={setFiltre}
          />

          {chargement ? (
            <ActivityIndicator
              color={COLORS.navy}
              style={{ marginTop: 16 }}
            />
          ) : liste.length === 0 ? (
            <View
              style={styles.emptyCard}
            >
              <Ionicons
                name="home-outline"
                size={32}
                color={COLORS.grey}
              />
              <Text
                style={styles.emptyTitle}
              >
                Aucun local
              </Text>
              <Text
                style={styles.emptyText}
              >
                {recherche.trim()
                  ? `Aucun local ne correspond à « ${recherche.trim()} ».`
                  : filtre === "Tous"
                    ? "Ce mandat n'a pas encore de local."
                    : `Aucun local ${ETATS[filtre].label.toLowerCase()} pour ce mandat.`}
              </Text>
            </View>
          ) : (
            liste.map((local) => (
              <LigneLocal
                key={local.code}
                local={local}
              />
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   5. STYLES
   ════════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },

  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -12
  },
  content: { padding: 12, paddingBottom: 24 },

  // ─── Bandeau lieu / type ───
  infosMandat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 4
  },
  infosMandatItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4 },
  infosMandatTexte: { flex: 1, color: COLORS.navy, fontSize: 12, fontWeight: "600" },
  infosMandatTag: {
    backgroundColor: "#EAF2FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  infosMandatTagTexte: { color: COLORS.blue, fontSize: 11, fontWeight: "700" },

  // ─── Recherche ───
  recherche: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 10,
    height: 42,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  rechercheInput: { flex: 1, fontSize: 13, color: COLORS.navy, paddingVertical: 0 },

  // ─── Sélecteur de période ───
  periodeBloc: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginTop: 10,
    paddingBottom: 8
  },
  periodeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingVertical: 4
  },
  periodeBtn: { padding: 6, borderRadius: 8, backgroundColor: COLORS.light },
  periodeBtnOff: { opacity: 0.35 },
  periodeCentre: { alignItems: "center" },
  periodeLabel: { color: COLORS.navy, fontSize: 13, fontWeight: "800", textTransform: "capitalize" },
  periodeEnCours: { color: COLORS.blue, fontSize: 10, fontWeight: "700", marginTop: 1 },
  moisRow: { gap: 6, paddingHorizontal: 8 },
  moisChip: {
    alignItems: "center",
    minWidth: 54,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: COLORS.light
  },
  moisChipActif: { backgroundColor: COLORS.navy },
  moisChipMois: { color: COLORS.navy, fontSize: 12, fontWeight: "800", textTransform: "capitalize" },
  moisChipAnnee: { color: COLORS.grey, fontSize: 10, fontWeight: "600", marginTop: 1 },
  moisChipTexteActif: { color: COLORS.white },

  // ─── Tuiles d'état ───
  tuilesRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  tuile: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: "transparent"
  },
  tuileValeur: { fontSize: 18, fontWeight: "800" },
  tuileLabel: { fontSize: 10, color: COLORS.grey, fontWeight: "600", marginTop: 1 },

  // ─── Section + filtres ───
  sectionTitre: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.navy
  },
  filterRow: { flexDirection: "row", gap: 6, paddingVertical: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 5,
    borderRadius: 18,
    backgroundColor: COLORS.white
  },
  chipActive: { backgroundColor: COLORS.blue },
  chipText: { fontWeight: "700", color: COLORS.grey, fontSize: 12 },
  chipTextActive: { color: COLORS.white },
  chipCount: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: COLORS.light,
    alignItems: "center"
  },
  chipCountActive: { backgroundColor: "rgba(255,255,255,0.25)" },
  chipCountText: { fontSize: 10, fontWeight: "800", color: COLORS.grey },
  chipCountTextActive: { color: COLORS.white },

  // ─── Card local ───
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 10,
    paddingRight: 10,
    paddingLeft: 14,
    marginBottom: 8,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1
  },
  cardBarre: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  cardContenu: { flex: 1 },
  cardLigne1: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  intitule: { flex: 1, fontSize: 13, fontWeight: "700", color: COLORS.navy },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 10, fontWeight: "800" },

  // ─── Infos contrat : locataire / profession / dates ───
  infosContrat: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  infoLigne: { color: COLORS.grey, fontSize: 12, marginTop: 2 },
  infoValeur: { color: COLORS.navy, fontSize: 12, fontWeight: "700" },
  sansLocataire: { color: COLORS.grey, fontSize: 12, marginTop: 6, fontStyle: "italic" },

  // ─── Vide ───
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 22,
    alignItems: "center"
  },
  emptyTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800", marginTop: 8 },
  emptyText: { color: COLORS.grey, fontSize: 11, marginTop: 3, textAlign: "center" }
});