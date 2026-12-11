import React, {
  useState,
  useEffect,
  useCallback
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  greyDark: "#5B6678",
  light: "#F2F4F7",
  white: "#FFFFFF",
  border: "#E6EAF0",
  green: "#2E7D32",
  red: "#C62828"
};

const API_FIN_BAIL = "https://sidney-espace.sidneyespace.com/api/fin-bail-en-attente.php";

// "2026-12-20" -> "20/12/2026"
const formaterDate = (date) => {
  if (!date) return "—";
  const d = String(date);
  const datePart = d.slice(0, 10).split("-");
  if (datePart.length !== 3) return d;
  return `${datePart[2]}/${datePart[1]}/${datePart[0]}`;
};

// "14:00:00" -> "14:00"
const formaterHeure = (heure) => {
  if (!heure) return "";
  return String(heure).slice(0, 5);
};

// "2026-12" -> "décembre 2026"
const libellePeriode = (periode) => {
  if (!periode) return "";
  const parts = String(periode).split("-");
  if (parts.length !== 2) return String(periode);
  const moisNoms = [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre"
  ];
  const annee = Number(parts[0]);
  const mois = Number(parts[1]);
  if (!mois || !annee || mois < 1 || mois > 12) return String(periode);
  return `${moisNoms[mois - 1]} ${annee}`;
};

// Mois en cours : "2026-12"
const moisEnCours = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// ── Une ligne : Icône + Label + Valeur ──
function LigneInfo({ icone, label, valeur }) {
  return (
    <View
      style={styles.ligneInfo}
    >
      <Ionicons
        name={icone}
        size={13}
        color={COLORS.grey}
      />
      <Text
        style={styles.ligneInfoLabel}
      >
        {label}
      </Text>
      <Text
        style={styles.ligneInfoValeur}
        numberOfLines={2}
      >
        {valeur || "—"}
      </Text>
    </View>
  );
}

// ── Une fin de bail : carte dépliable ──
function CarteFinBail({ finBail, ouverte, onToggle }) {
  // Date état des lieux + heure : "20/12/2026 à 14:00"
  const dateEtatLieu = finBail.date_etat_lieu
    ? `${formaterDate(finBail.date_etat_lieu)}${finBail.heure_etat_lieu ? ` à ${formaterHeure(finBail.heure_etat_lieu)}` : ""}`
    : "—";

  return (
    <View
      style={styles.carte}
    >
      {/* En-tête : cliquable pour ouvrir / fermer le motif */}
      <TouchableOpacity
        style={styles.carteEntete}
        activeOpacity={0.85}
        onPress={onToggle}
      >
        <View
          style={styles.carteIconBox}
        >
          <Ionicons
            name="log-out-outline"
            size={16}
            color={COLORS.gold}
          />
        </View>
        <View
          style={styles.carteTitreBloc}
        >
          <Text
            style={styles.carteMandat}
            numberOfLines={1}
          >
            {finBail.mandat_intitule || "—"}
          </Text>
          <Text
            style={styles.carteLocataire}
            numberOfLines={1}
          >
            {finBail.locataire_nom_prenom || "—"}
          </Text>
        </View>
        <View
          style={styles.carteDateBloc}
        >
          <Text
            style={styles.carteDateLabel}
          >
            Départ
          </Text>
          <Text
            style={styles.carteDate}
          >
            {formaterDate(finBail.date_depart)}
          </Text>
        </View>
        <Ionicons
          name={ouverte ? "chevron-up" : "chevron-down"}
          size={16}
          color={COLORS.grey}
        />
      </TouchableOpacity>

      {/* Local : intitulé seulement, pas de numéro mandat */}
      <View
        style={styles.carteLocal}
      >
        <Ionicons
          name="home-outline"
          size={12}
          color={COLORS.grey}
        />
        <Text
          style={styles.carteLocalTexte}
          numberOfLines={1}
        >
          {finBail.local_intitule || "—"}
        </Text>
      </View>

      {/* ── DÉTAIL DÉPLIÉ : motif de départ ── */}
      {ouverte ? (
        <View
          style={styles.detailBloc}
        >
          <Text
            style={styles.detailTitre}
          >
            Motif de départ
          </Text>
          <Text
            style={styles.detailMotif}
          >
            {finBail.motf_depart || "Aucun motif indiqué."}
          </Text>
        </View>
      ) : null}

      {/* Infos : motif (aperçu) + dates */}
      <View
        style={styles.infosBloc}
      >
        <LigneInfo
          icone="chatbox-ellipses-outline"
          label="Motif"
          valeur={finBail.motf_depart}
        />
        <LigneInfo
          icone="calendar-outline"
          label="Date de départ"
          valeur={formaterDate(finBail.date_depart)}
        />
        <LigneInfo
          icone="clipboard-outline"
          label="État des lieux"
          valeur={dateEtatLieu}
        />
      </View>

      {/* Pied : état */}
      <View
        style={styles.cartePied}
      >
        <View
          style={styles.badgeAttente}
        >
          <View
            style={styles.pointAttente}
          />
          <Text
            style={styles.badgeAttenteTexte}
          >
            En attente
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function FinBailEnAttente({ navigation }) {
  const { user } = useGlobalUser();
  const [finsBail, setFinsBail] = useState([]);
  const [finBailOuverte, setFinBailOuverte] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");

  // ─── Période : par défaut mois en cours ───
  const [periode, setPeriode] = useState(() => moisEnCours());

  const chargerFinsBail = useCallback(async () => {
    if (!user?.matricule) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const res = await fetch(
        `${API_FIN_BAIL}?matricule=${encodeURIComponent(user.matricule)}&periode=${encodeURIComponent(periode)}`
      );
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setFinsBail(data.fins_bail || []);
        setMessage("");
      } else {
        setFinsBail([]);
        setMessage(data.message || "Erreur lors du chargement.");
      }
    } catch (e) {
      console.log("Erreur fins de bail :", e);
      setMessage("Erreur de connexion. Réessayez.");
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, periode]);

  useEffect(() => {
    chargerFinsBail();
  }, [chargerFinsBail]);

  // ─── Mois précédent (-1) / suivant (+1) — futur bloqué ───
  const changerPeriode = (delta) => {
    const [a, m] = periode.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    const nouvellePeriode = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    // On ne peut pas aller après le mois en cours
    if (nouvellePeriode > moisEnCours()) {
      return;
    }
    setFinBailOuverte(null);
    setChargement(true);
    setPeriode(nouvellePeriode);
  };

  const estMoisEnCours = periode === moisEnCours();

  return (
    <View
      style={styles.screen}
    >
      <Header
        variant="back"
        title="Fins de bail en attente"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              chargerFinsBail();
            }}
          />
        }
      >
        {chargement ? (
          <ActivityIndicator
            color={COLORS.navy}
            style={{ marginTop: 30 }}
          />
        ) : (
          <View
            style={styles.content}
          >
            {/* ── SÉLECTEUR MOIS : précédent autorisé, futur bloqué ── */}
            <View
              style={styles.periodeCard}
            >
              <TouchableOpacity
                onPress={() => changerPeriode(-1)}
                hitSlop={10}
                style={styles.periodeBtn}
              >
                <Ionicons
                  name="chevron-back"
                  size={16}
                  color={COLORS.navy}
                />
              </TouchableOpacity>
              <View
                style={styles.periodeCentre}
              >
                <Text
                  style={styles.periodeTexte}
                >
                  {libellePeriode(periode)}
                </Text>
                {!estMoisEnCours ? (
                  <Text
                    style={styles.periodeSousTexte}
                  >
                    Mois précédent
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={() => changerPeriode(1)}
                hitSlop={10}
                disabled={estMoisEnCours}
                style={[styles.periodeBtn, estMoisEnCours && styles.periodeBtnDesactive]}
              >
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={estMoisEnCours ? COLORS.grey : COLORS.navy}
                />
              </TouchableOpacity>
            </View>

            {/* ── RÉSUMÉ HORIZONTAL ── */}
            <View
              style={styles.resumeCard}
            >
              <View
                style={styles.resumeBloc}
              >
                <Text
                  style={styles.resumeValeur}
                >
                  {finsBail.length}
                </Text>
                <Text
                  style={styles.resumeLabel}
                >
                  Fin(s) de bail
                </Text>
              </View>
              <View
                style={styles.resumeSeparateur}
              />
              <View
                style={styles.resumeBloc}
              >
                <Text
                  style={styles.resumeValeur}
                >
                  En attente
                </Text>
                <Text
                  style={styles.resumeLabel}
                >
                  État
                </Text>
              </View>
            </View>

            {message ? (
              <View
                style={styles.messageBox}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={16}
                  color={COLORS.red}
                />
                <Text
                  style={styles.messageTexte}
                >
                  {message}
                </Text>
              </View>
            ) : null}

            {finsBail.length === 0 && !message ? (
              <View
                style={styles.vide}
              >
                <Ionicons
                  name="log-out-outline"
                  size={36}
                  color={COLORS.grey}
                />
                <Text
                  style={styles.videTitre}
                >
                  Aucune fin de bail en attente
                </Text>
                <Text
                  style={styles.videTexte}
                >
                  Aucun locataire n'a signalé son départ en {libellePeriode(periode)}.
                </Text>
              </View>
            ) : (
              finsBail.map((finBail) => (
                <CarteFinBail
                  key={finBail.id}
                  finBail={finBail}
                  ouverte={finBailOuverte === finBail.id}
                  onToggle={() =>
                    setFinBailOuverte((prev) =>
                      prev === finBail.id ? null : finBail.id
                    )
                  }
                />
              ))
            )}

            <View
              style={styles.bottomSpace}
            />
          </View>
        )}
      </ScrollView>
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
  content: {
    padding: 12,
    paddingBottom: 8
  },

  // Sélecteur mois
  periodeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10
  },
  periodeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.light,
    alignItems: "center",
    justifyContent: "center"
  },
  periodeBtnDesactive: {
    opacity: 0.4
  },
  periodeCentre: {
    flex: 1,
    alignItems: "center"
  },
  periodeTexte: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "capitalize"
  },
  periodeSousTexte: {
    color: COLORS.grey,
    fontSize: 10,
    fontWeight: "600",
    marginTop: 1
  },

  // Résumé horizontal : Nombre | État
  resumeCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10
  },
  resumeBloc: {
    flex: 1,
    alignItems: "center"
  },
  resumeSeparateur: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.25)"
  },
  resumeValeur: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800"
  },
  resumeLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center"
  },

  // Message erreur
  messageBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FDECEA",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10
  },
  messageTexte: {
    flex: 1,
    color: COLORS.red,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16
  },

  // Vide
  vide: {
    alignItems: "center",
    paddingVertical: 30
  },
  videTitre: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 8
  },
  videTexte: {
    color: COLORS.grey,
    fontSize: 11.5,
    fontWeight: "600",
    marginTop: 4,
    textAlign: "center"
  },

  // Carte fin de bail
  carte: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8
  },
  carteEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  carteIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#FDF6E3",
    alignItems: "center",
    justifyContent: "center"
  },
  carteTitreBloc: {
    flex: 1
  },
  carteMandat: {
    color: COLORS.navy,
    fontSize: 12.5,
    fontWeight: "800"
  },
  carteLocataire: {
    color: COLORS.grey,
    fontSize: 10.5,
    fontWeight: "600",
    marginTop: 1
  },
  carteDateBloc: {
    alignItems: "flex-end"
  },
  carteDateLabel: {
    color: COLORS.grey,
    fontSize: 9.5,
    fontWeight: "700"
  },
  carteDate: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 1
  },

  // Local : intitulé seulement
  carteLocal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7
  },
  carteLocalTexte: {
    flex: 1,
    color: COLORS.greyDark,
    fontSize: 11,
    fontWeight: "700"
  },

  // Détail déplié : motif complet
  detailBloc: {
    marginTop: 9,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  detailTitre: {
    color: COLORS.grey,
    fontSize: 9.5,
    fontWeight: "800",
    textTransform: "uppercase",
    marginBottom: 4
  },
  detailMotif: {
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "600",
    lineHeight: 16
  },

  // Infos : motif + dates
  infosBloc: {
    marginTop: 8,
    backgroundColor: COLORS.light,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  ligneInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#E6EAF0"
  },
  ligneInfoLabel: {
    color: COLORS.greyDark,
    fontSize: 11,
    fontWeight: "600"
  },
  ligneInfoValeur: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "700",
    textAlign: "right",
    lineHeight: 15
  },

  // Pied : état
  cartePied: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  badgeAttente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FEF3E2",
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8
  },
  pointAttente: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.gold
  },
  badgeAttenteTexte: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700"
  },

  bottomSpace: {
    height: 12
  }
});