import React, {
  useState
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert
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

// ─── Numéros service client ───
// On garde le numéro TEL QUEL, avec son 0 : 0101513030
// Pour WhatsApp : 225 + 0101513030 = 2250101513030
// On n'enlève PAS le 0
const TELEPHONE_SUPPORT = "0101513030";
const WHATSAPP_SUPPORT = "2250101513030";
const EMAIL_SUPPORT = "support@sidneyespace.com";

// ─── Questions fréquentes ───
const FAQ = [
  {
    question: "Comment voir mes revenus du mois ?",
    reponse: "Sur l'Accueil, la carte « Revenu des loyers » affiche le total attendu, le montant payé et le reste. Utilise les flèches < > pour changer de mois."
  },
  {
    question: "Où trouver mes factures ?",
    reponse: "Va dans Compte > Factures en attente pour les factures à payer, et Factures validées pour celles déjà payées. Le bouton « Voir facture » ouvre le PDF."
  },
  {
    question: "Comment signaler un problème sur un bien ?",
    reponse: "Va dans Travaux, choisis le mandat, puis appuie sur « Nouvelle réclamation ». Ajoute un titre, une description et une photo si possible."
  },
  {
    question: "Comment changer mon mot de passe ?",
    reponse: "Va dans Compte > Modifier mot de passe. Entre ton nouveau mot de passe 2 fois, 6 caractères minimum."
  },
  {
    question: "Je ne reçois pas les notifications, que faire ?",
    reponse: "Vérifie que les notifications sont autorisées pour l'application dans les paramètres de ton téléphone. Sur Xiaomi / Redmi, active aussi le démarrage automatique et enlève la restriction batterie."
  },
  {
    question: "Comment voir les fins de bail en attente ?",
    reponse: "Sur l'Accueil, dans la section Aperçu, appuie sur « Fins de bail en attente ». Par défaut tu vois le mois en cours, tu peux revenir aux mois précédents."
  }
];

// ── Une question FAQ dépliable ──
function QuestionFaq({ question, reponse, ouverte, onToggle }) {
  return (
    <View
      style={styles.faqCarte}
    >
      <TouchableOpacity
        style={styles.faqEntete}
        activeOpacity={0.85}
        onPress={onToggle}
      >
        <Text
          style={styles.faqQuestion}
        >
          {question}
        </Text>
        <Ionicons
          name={ouverte ? "chevron-up" : "chevron-down"}
          size={16}
          color={COLORS.grey}
        />
      </TouchableOpacity>
      {ouverte ? (
        <Text
          style={styles.faqReponse}
        >
          {reponse}
        </Text>
      ) : null}
    </View>
  );
}

export default function AideSupport({ navigation }) {
  const { user } = useGlobalUser();
  const [faqOuverte, setFaqOuverte] = useState(null);

  // ─── WhatsApp : numéro tel quel, avec le 0 ───
  // wa.me/2250101513030 — on n'enlève aucun 0
  const contacterWhatsApp = async () => {
    const message = encodeURIComponent(
      `Bonjour, je suis mandant (${user?.nom_prenom || ""} - ${user?.matricule || ""}), j'ai besoin d'aide.`
    );
    const urlWa = `https://wa.me/${WHATSAPP_SUPPORT}?text=${message}`;
    try {
      await Linking.openURL(urlWa);
    } catch (e) {
      Linking.openURL(`https://api.whatsapp.com/send?phone=${WHATSAPP_SUPPORT}&text=${message}`);
    }
  };

  // ─── Appel direct : numéro tel quel ───
  const appelerSupport = async () => {
    const url = `tel:${TELEPHONE_SUPPORT}`;
    const ok = await Linking.canOpenURL(url);
    if (ok) {
      Linking.openURL(url);
    } else {
      Alert.alert("Impossible d'appeler", "Votre téléphone ne peut pas passer d'appel.");
    }
  };

  // ─── Email ───
  const envoyerEmail = async () => {
    const objet = encodeURIComponent("Demande d'aide - SIDNEY ESPACE Mandant");
    const corps = encodeURIComponent(
      `Bonjour,\n\nNom : ${user?.nom_prenom || ""}\nMatricule : ${user?.matricule || ""}\n\nMa demande :\n`
    );
    const url = `mailto:${EMAIL_SUPPORT}?subject=${objet}&body=${corps}`;
    const ok = await Linking.canOpenURL(url);
    if (ok) {
      Linking.openURL(url);
    } else {
      Alert.alert("Email indisponible", "Aucune application email installée.");
    }
  };

  return (
    <View
      style={styles.screen}
    >
      <Header
        variant="back"
        title="Aide et support"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={styles.content}
        >
          {/* ── CARTE CONTACT RAPIDE ── */}
          <View
            style={styles.bienvenueCard}
          >
            <View
              style={styles.bienvenueIcon}
            >
              <Ionicons
                name="headset-outline"
                size={20}
                color={COLORS.white}
              />
            </View>
            <Text
              style={styles.bienvenueTitre}
            >
              Besoin d'aide ?
            </Text>
            <Text
              style={styles.bienvenueTexte}
            >
              Notre équipe te répond du lundi au samedi, de 08h à 18h.
            </Text>
          </View>

          {/* ── 3 BOUTONS CONTACT ── */}
          <Text
            style={styles.sectionTitle}
          >
            Nous contacter
          </Text>

          <View
            style={styles.contactRow}
          >
            <TouchableOpacity
              style={styles.contactCard}
              activeOpacity={0.8}
              onPress={contacterWhatsApp}
            >
              <View
                style={[styles.contactIcon, { backgroundColor: "#E8F5E9" }]}
              >
                <Ionicons
                  name="logo-whatsapp"
                  size={18}
                  color="#25D366"
                />
              </View>
              <Text
                style={styles.contactLabel}
              >
                WhatsApp
              </Text>
              <Text
                style={styles.contactValeur}
              >
                {TELEPHONE_SUPPORT}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.contactCard}
              activeOpacity={0.8}
              onPress={appelerSupport}
            >
              <View
                style={[styles.contactIcon, { backgroundColor: "#EAF2FF" }]}
              >
                <Ionicons
                  name="call"
                  size={18}
                  color={COLORS.blue}
                />
              </View>
              <Text
                style={styles.contactLabel}
              >
                Appeler
              </Text>
              <Text
                style={styles.contactValeur}
              >
                {TELEPHONE_SUPPORT}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.contactCard}
              activeOpacity={0.8}
              onPress={envoyerEmail}
            >
              <View
                style={[styles.contactIcon, { backgroundColor: "#FDF3DD" }]}
              >
                <Ionicons
                  name="mail"
                  size={18}
                  color={COLORS.gold}
                />
              </View>
              <Text
                style={styles.contactLabel}
              >
                Email
              </Text>
              <Text
                style={styles.contactValeur}
                numberOfLines={1}
              >
                support@...
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── SIGNALER UN PROBLÈME ── */}
          <TouchableOpacity
            style={styles.signalerBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate("Travaux")}
          >
            <Ionicons
              name="construct-outline"
              size={16}
              color={COLORS.white}
            />
            <Text
              style={styles.signalerBtnTexte}
            >
              Signaler un problème sur un bien
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={COLORS.white}
            />
          </TouchableOpacity>

          {/* ── QUESTIONS FRÉQUENTES ── */}
          <Text
            style={styles.sectionTitle}
          >
            Questions fréquentes
          </Text>

          {FAQ.map((item, index) => (
            <QuestionFaq
              key={index}
              question={item.question}
              reponse={item.reponse}
              ouverte={faqOuverte === index}
              onToggle={() =>
                setFaqOuverte((prev) => (prev === index ? null : index))
              }
            />
          ))}

          {/* ── INFOS BAS DE PAGE ── */}
          <View
            style={styles.infosBas}
          >
            <Text
              style={styles.infosBasTexte}
            >
              SIDNEY ESPACE — Version 1.0
            </Text>
            <Text
              style={styles.infosBasTexte}
            >
              Connecté en tant que {user?.nom_prenom || "Mandant"}
            </Text>
          </View>

          <View
            style={styles.bottomSpace}
          />
        </View>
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

  // Carte bienvenue
  bienvenueCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    padding: 12,
    alignItems: "center"
  },
  bienvenueIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  bienvenueTitre: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 7
  },
  bienvenueTexte: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 3,
    textAlign: "center",
    lineHeight: 15
  },

  // Sections
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 14,
    marginBottom: 7
  },

  // 3 cartes contact
  contactRow: {
    flexDirection: "row",
    gap: 7
  },
  contactCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border
  },
  contactIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  contactLabel: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 5
  },
  contactValeur: {
    color: COLORS.grey,
    fontSize: 10,
    fontWeight: "600",
    marginTop: 1
  },

  // Bouton signaler
  signalerBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 11,
    paddingVertical: 11,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12
  },
  signalerBtnTexte: {
    flex: 1,
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800"
  },

  // FAQ
  faqCarte: {
    backgroundColor: COLORS.white,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 7
  },
  faqEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  faqQuestion: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 16
  },
  faqReponse: {
    color: COLORS.greyDark,
    fontSize: 11.5,
    fontWeight: "600",
    lineHeight: 16,
    marginTop: 7,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },

  // Bas de page
  infosBas: {
    alignItems: "center",
    marginTop: 14
  },
  infosBasTexte: {
    color: COLORS.grey,
    fontSize: 10.5,
    fontWeight: "600",
    marginTop: 2
  },

  bottomSpace: {
    height: 12
  }
});