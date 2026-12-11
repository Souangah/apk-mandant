import React, { useState, useEffect, useCallback } from "react";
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
  green: "#2E7D32"
};

const API_INFOS = "https://sidney-espace.sidneyespace.com/api/mes-informations.php";

// "2026-12-08" -> "08/12/2026"
const formaterDate = (date) => {
  if (!date) return "—";
  const d = String(date).slice(0, 10);
  const parts = d.split("-");
  if (parts.length !== 3) return d;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

// "2026-12-08 14:30:00" -> "08/12/2026 à 14:30"
const formaterDateHeure = (date) => {
  if (!date) return "—";
  const d = String(date);
  return `${formaterDate(d.slice(0, 10))} à ${d.slice(11, 16)}`;
};

const valeur = (v) => {
  const texte = String(v ?? "").trim();
  return texte ? texte : "—";
};

// Initiales : "Kouassi Jean" -> "KJ"
const getInitiales = (nom) => {
  if (!nom) return "";
  const mots = String(nom).trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "";
  if (mots.length === 1) return mots[0].charAt(0).toUpperCase();
  return (mots[0].charAt(0) + mots[1].charAt(0)).toUpperCase();
};

// ── Ligne HORIZONTALE : [icône] Label ........ Valeur ──
function Ligne({ icon, couleur, fond, label, texte, dernier }) {
  return (
    <View style={[styles.ligne, dernier && styles.ligneDerniere]}>
      <View style={[styles.ligneIconBox, { backgroundColor: fond }]}>
        <Ionicons name={icon} size={14} color={couleur} />
      </View>
      <Text style={styles.ligneLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.ligneValeur} numberOfLines={2}>
        {valeur(texte)}
      </Text>
    </View>
  );
}

// ── Section : titre + carte blanche ──
function Section({ titre, icon, children }) {
  return (
    <View>
      <View style={styles.sectionTitreRow}>
        <Ionicons name={icon} size={14} color={COLORS.gold} />
        <Text style={styles.sectionTitre}>{titre}</Text>
      </View>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

export default function MesInformations({ navigation }) {
  const { user } = useGlobalUser();
  const [mandant, setMandant] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const chargerInfos = useCallback(async () => {
    if (user?.nom_prenom) {
      setMandant(user);
    }

    if (!user?.matricule) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const res = await fetch(`${API_INFOS}?matricule=${encodeURIComponent(user.matricule)}`);
      const data = await res.json().catch(() => ({}));
      if (data.success && data.mandant) {
        setMandant(data.mandant);
      } else {
        console.log("Erreur infos :", data.message);
      }
    } catch (e) {
      console.log("Erreur infos :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom]);

  useEffect(() => {
    chargerInfos();
  }, [chargerInfos]);

  const nom = mandant?.nom_prenom || "Monsieur Mandant";
  const initiales = getInitiales(nom);
  const estActif = String(mandant?.etat || "").toLowerCase() === "actif";

  return (
    <View style={styles.screen}>
      <Header
        variant="back"
        title="Mes informations"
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
              chargerInfos();
            }}
          />
        }
      >
        {chargement && !mandant ? (
          <ActivityIndicator color={COLORS.navy} style={{ marginTop: 30 }} />
        ) : (
          <View style={styles.content}>
            {/* ── PROFIL HORIZONTAL : avatar à gauche, nom + badges à droite ── */}
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                {initiales ? (
                  <Text style={styles.avatarText}>{initiales}</Text>
                ) : (
                  <Ionicons name="person" size={24} color={COLORS.white} />
                )}
              </View>
              <View style={styles.profileInfos}>
                <Text style={styles.name} numberOfLines={2}>
                  {nom}
                </Text>
                <View style={styles.badgesRow}>
                  <View style={styles.badgeMatricule}>
                    <Text style={styles.badgeMatriculeText}>
                      {valeur(mandant?.matricule)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.badgeEtat,
                      { backgroundColor: estActif ? "#E8F5E9" : "#FEF3E2" }
                    ]}
                  >
                    <View
                      style={[
                        styles.pointEtat,
                        { backgroundColor: estActif ? COLORS.green : COLORS.gold }
                      ]}
                    />
                    <Text
                      style={[
                        styles.badgeEtatText,
                        { color: estActif ? COLORS.green : COLORS.navy }
                      ]}
                    >
                      {valeur(mandant?.etat)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* ── IDENTITÉ ── */}
            <Section titre="Identité" icon="person-outline">
              <Ligne
                icon="person-outline"
                couleur={COLORS.navy}
                fond="#EEF1F6"
                label="Nom et prénoms"
                texte={mandant?.nom_prenom}
              />
              <Ligne
                icon="male-female-outline"
                couleur={COLORS.blue}
                fond="#EAF2FF"
                label="Sexe"
                texte={mandant?.sexe}
              />
              <Ligne
                icon="calendar-outline"
                couleur={COLORS.gold}
                fond="#FDF6E3"
                label="Date naissance"
                texte={formaterDate(mandant?.date_naissance)}
              />
              <Ligne
                icon="location-outline"
                couleur={COLORS.blue}
                fond="#EAF2FF"
                label="Lieu naissance"
                texte={mandant?.lieu_naissance}
              />
              <Ligne
                icon="briefcase-outline"
                couleur={COLORS.navy}
                fond="#EEF1F6"
                label="Profession"
                texte={mandant?.profession}
                dernier
              />
            </Section>

            {/* ── CONTACT ── */}
            <Section titre="Contact" icon="call-outline">
              <Ligne
                icon="call-outline"
                couleur={COLORS.green}
                fond="#E8F5E9"
                label="Téléphone"
                texte={mandant?.telephone}
              />
              <Ligne
                icon="mail-outline"
                couleur={COLORS.blue}
                fond="#EAF2FF"
                label="Email"
                texte={mandant?.email}
              />
              <Ligne
                icon="home-outline"
                couleur={COLORS.gold}
                fond="#FDF6E3"
                label="Adresse"
                texte={mandant?.adresse}
              />
              <Ligne
                icon="document-text-outline"
                couleur={COLORS.navy}
                fond="#EEF1F6"
                label="Détails"
                texte={mandant?.details}
                dernier
              />
            </Section>

            {/* ── PIÈCE D'IDENTITÉ ── */}
            <Section titre="Pièce d'identité" icon="card-outline">
              <Ligne
                icon="card-outline"
                couleur={COLORS.blue}
                fond="#EAF2FF"
                label="Type de pièce"
                texte={mandant?.type_piece}
              />
              <Ligne
                icon="keypad-outline"
                couleur={COLORS.navy}
                fond="#EEF1F6"
                label="N° de pièce"
                texte={mandant?.numero_piece}
              />
              <Ligne
                icon="calendar-outline"
                couleur={COLORS.gold}
                fond="#FDF6E3"
                label="Date d'édition"
                texte={formaterDate(mandant?.date_edition)}
              />
              <Ligne
                icon="calendar-clear-outline"
                couleur={COLORS.green}
                fond="#E8F5E9"
                label="Date expiration"
                texte={formaterDate(mandant?.date_expiration)}
                dernier
              />
            </Section>

            {/* ── COMPTE ── */}
            <Section titre="Compte" icon="wallet-outline">
              <Ligne
                icon="barcode-outline"
                couleur={COLORS.navy}
                fond="#EEF1F6"
                label="Matricule"
                texte={mandant?.matricule}
              />
              <Ligne
                icon="wallet-outline"
                couleur={COLORS.blue}
                fond="#EAF2FF"
                label="Compte gérance"
                texte={mandant?.compte_gerance}
              />
              <Ligne
                icon="checkmark-circle-outline"
                couleur={COLORS.green}
                fond="#E8F5E9"
                label="État du compte"
                texte={mandant?.etat}
              />
              <Ligne
                icon="time-outline"
                couleur={COLORS.gold}
                fond="#FDF6E3"
                label="Date de création"
                texte={formaterDateHeure(mandant?.date_creation)}
                dernier
              />
            </Section>

            {/* ── BOUTON MODIFIER MOT DE PASSE ── */}
            <TouchableOpacity
              style={styles.btnMdp}
              activeOpacity={0.85}
              onPress={() => navigation.navigate("ModifierMotDePasse")}
            >
              <Ionicons name="lock-closed-outline" size={16} color={COLORS.white} />
              <Text style={styles.btnMdpText}>Modifier mot de passe</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.bottomSpace} />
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

  // Profil horizontal : avatar à gauche, infos à droite
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 4
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 40,
    backgroundColor: COLORS.navy,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 1
  },
  profileInfos: {
    flex: 1
  },
  name: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.navy
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 5
  },
  badgeMatricule: {
    backgroundColor: "#EEF1F6",
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 9
  },
  badgeMatriculeText: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700"
  },
  badgeEtat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 9
  },
  pointEtat: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  badgeEtatText: {
    fontSize: 10,
    fontWeight: "700"
  },

  // Section
  sectionTitreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 12,
    marginBottom: 5,
    marginLeft: 4
  },
  sectionTitre: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border
  },

  // Ligne HORIZONTALE : [icône] Label ........ Valeur
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF1F5"
  },
  ligneDerniere: {
    borderBottomWidth: 0
  },
  ligneIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  ligneLabel: {
    flex: 1,
    color: COLORS.greyDark,
    fontSize: 11,
    fontWeight: "600"
  },
  ligneValeur: {
    flex: 1.3,
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "700",
    textAlign: "right",
    lineHeight: 16
  },

  // Bouton mot de passe
  btnMdp: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 14, 
    marginBottom: 65
  },
  btnMdpText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800"
  },
  bottomSpace: {
    height: 12
  }
});