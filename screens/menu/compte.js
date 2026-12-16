import React, {
  useState,
  useEffect
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";
import {
  appareilCompatible,
  biometrieEnregistree,
  biometrieActivee,
  desactiverBiometrie
} from "../../config/biometrie";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  greyDark: "#5B6678",
  light: "#F2F4F7",
  white: "#FFFFFF",
  border: "#E6EAF0",
  danger: "#E53935",
  orange: "#E67E22",
  green: "#2E7D32"
};

// ─── SECTIONS ───
const SECTIONS = [
  {
    titre: "Compte",
    items: [
      {
        icon: "person-outline",
        label: "Mes informations",
        sous: "Nom, téléphone, email",
        couleur: COLORS.navy,
        fond: "#EEF1F6",
        route: "MesInformations"
      },
      {
        icon: "lock-closed-outline",
        label: "Modifier mot de passe",
        sous: "Changer mon mot de passe",
        couleur: COLORS.blue,
        fond: "#EAF2FF",
        route: "ModifierMotDePasse"
      }
    ]
  },
  {
    titre: "Documents",
    items: [
      {
        icon: "document-text-outline",
        label: "Mandat PDF",
        sous: "Mes documents enregistrés",
        couleur: COLORS.danger,
        fond: "#FDECEA",
        route: "ArchivesMandant"
      }
    ]
  },
  {
    titre: "Aide",
    items: [
      {
        icon: "help-circle-outline",
        label: "Aide et support",
        sous: "Nous contacter",
        couleur: COLORS.gold,
        fond: "#FDF6E3",
        route: "AideSupport"
      }
    ]
  }
];

export default function Compte({ navigation }) {
  const { user } = useGlobalUser();
  const [mandantSecours, setMandantSecours] = useState(null);
  const [biometrieOn, setBiometrieOn] = useState(false);
  const [biometriePossible, setBiometriePossible] = useState(false);

  // Secours : si global-user est vide, on relit AsyncStorage
  useEffect(() => {
    if (user?.nom_prenom) return;
    const chargerMandant = async () => {
      try {
        const data = await AsyncStorage.getItem("mandant");
        if (data) {
          setMandantSecours(JSON.parse(data));
        }
      } catch (e) {
        console.log("Erreur chargement mandant:", e.message);
      }
    };
    chargerMandant();
  }, [user?.nom_prenom]);

  // ─── Vérifier l'état de la biométrie au chargement ───
  useEffect(() => {
    const verifierBiometrie = async () => {
      const compatible = await appareilCompatible();
      const enregistree = await biometrieEnregistree();
      setBiometriePossible(compatible && enregistree);
      const activee = await biometrieActivee();
      setBiometrieOn(activee);
    };
    verifierBiometrie();
  }, []);

  // ─── Activer / Désactiver la biométrie ───
  const basculerBiometrie = async (nouvelleValeur) => {
    // ── CAS 1 : on veut DÉSACTIVER ──
    if (!nouvelleValeur) {
      await desactiverBiometrie();
      setBiometrieOn(false);
      Alert.alert(
        "Biométrie désactivée",
        "La connexion par empreinte / visage est désactivée."
      );
      return;
    }

    // ── CAS 2 : on veut ACTIVER ──
    if (!biometriePossible) {
      Alert.alert(
        "Biométrie indisponible",
        "Cet appareil n'a pas de capteur biométrique ou aucune empreinte / visage n'est enregistré dans le téléphone."
      );
      return;
    }

    Alert.alert(
      "Activer l'empreinte",
      "Pour activer la connexion par empreinte, déconnecte-toi puis reconnecte-toi une fois avec ton mot de passe. On te proposera d'activer l'empreinte.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Se déconnecter",
          onPress: async () => {
            await AsyncStorage.removeItem("mandant");
            navigation.reset({
              index: 0,
              routes: [{ name: "Connexion" }]
            });
          }
        }
      ]
    );
  };

  const seDeconnecter = () => {
    Alert.alert(
      "Déconnexion",
      "Voulez-vous vraiment vous déconnecter ?",
      [
        {
          text: "Annuler",
          style: "cancel"
        },
        {
          text: "Déconnexion",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.removeItem("mandant");
            navigation.reset({
              index: 0,
              routes: [{ name: "Connexion" }]
            });
          }
        }
      ]
    );
  };

  // ── GLOBAL USER EN PRIORITÉ, SECOURS ENSUITE ──
  const mandant = user?.nom_prenom ? user : mandantSecours;

  const nom = mandant?.nom_prenom || "Monsieur Mandant";
  const email = mandant?.email || "mandant@email.com";
  const telephone = mandant?.telephone || "+225 07 00 00 00 00";

  return (
    <View
      style={styles.screen}
    >
      <Header
        title="Mon Compte"
        showBack={false}
        rightIcon="settings-outline"
      />

      <View
        style={styles.sheet}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* ── PROFIL ── */}
          <View
            style={styles.profileCard}
          >
            <View
              style={styles.avatar}
            >
              <Ionicons
                name="person"
                size={32}
                color={COLORS.white}
              />
            </View>

            <View
              style={styles.profileInfos}
            >
              <Text
                style={styles.name}
                numberOfLines={1}
              >
                {nom}
              </Text>

              <View
                style={styles.contactRow}
              >
                <Ionicons
                  name="mail-outline"
                  size={14}
                  color={COLORS.grey}
                />
                <Text
                  style={styles.contactText}
                  numberOfLines={1}
                >
                  {email}
                </Text>
              </View>

              <View
                style={styles.contactRow}
              >
                <Ionicons
                  name="call-outline"
                  size={14}
                  color={COLORS.grey}
                />
                <Text
                  style={styles.contactText}
                  numberOfLines={1}
                >
                  {telephone}
                </Text>
              </View>
            </View>
          </View>

          {/* ── SÉCURITÉ : BIOMÉTRIE ── */}
          <Text
            style={styles.sectionTitre}
          >
            Sécurité
          </Text>
          <View
            style={styles.sectionCard}
          >
            <View
              style={styles.menuItem}
            >
              <View
                style={styles.rowLeft}
              >
                <View
                  style={[styles.iconBox, { backgroundColor: "#EAF2FF" }]}
                >
                  <Ionicons
                    name="finger-print"
                    size={18}
                    color={COLORS.blue}
                  />
                </View>
                <View
                  style={styles.menuTextWrap}
                >
                  <Text
                    style={styles.menuText}
                  >
                    Connexion par empreinte
                  </Text>
                  <Text
                    style={styles.menuSous}
                  >
                    {biometrieOn
                      ? "Activée — empreinte / visage"
                      : "Désactivée — connexion par mot de passe"}
                  </Text>
                </View>
              </View>
              <Switch
                value={biometrieOn}
                onValueChange={basculerBiometrie}
                trackColor={{ false: "#D9DEE7", true: COLORS.blue }}
                thumbColor={COLORS.white}
              />
            </View>
          </View>

          {/* ── SECTIONS ── */}
          {SECTIONS.map((section) => (
            <View
              key={section.titre}
            >
              <Text
                style={styles.sectionTitre}
              >
                {section.titre}
              </Text>

              <View
                style={styles.sectionCard}
              >
                {section.items.map((item, index) => (
                  <TouchableOpacity
                    key={item.label}
                    style={[
                      styles.menuItem,
                      index === section.items.length - 1 && styles.menuItemLast
                    ]}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    onPress={() => navigation.navigate(item.route)}
                  >
                    <View
                      style={styles.rowLeft}
                    >
                      <View
                        style={[styles.iconBox, { backgroundColor: item.fond }]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={18}
                          color={item.couleur}
                        />
                      </View>
                      <View
                        style={styles.menuTextWrap}
                      >
                        <Text
                          style={styles.menuText}
                        >
                          {item.label}
                        </Text>
                        <Text
                          style={styles.menuSous}
                        >
                          {item.sous}
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={COLORS.grey}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          {/* ── DÉCONNEXION ── */}
          <TouchableOpacity
            style={styles.logout}
            onPress={seDeconnecter}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Se déconnecter"
          >
            <Ionicons
              name="log-out-outline"
              size={18}
              color={COLORS.danger}
            />
            <Text
              style={styles.logoutText}
            >
              Déconnexion
            </Text>
          </TouchableOpacity>

          <Text
            style={styles.version}
          >
            Version 1.0.0 • SIDNEY ESPACE
          </Text>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },

  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -14
  },
  content: { padding: 14, paddingBottom: 28 },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },

  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.navy,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  profileInfos: { flex: 1 },
  name: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 4
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3
  },
  contactText: { color: COLORS.greyDark, fontSize: 13, flex: 1 },

  sectionTitre: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 18,
    marginBottom: 8,
    marginLeft: 4
  },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border
  },

  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF1F5"
  },
  menuItemLast: {
    borderBottomWidth: 0
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  menuTextWrap: { flex: 1 },
  menuText: { fontWeight: "700", color: COLORS.navy, fontSize: 13.5 },
  menuSous: { color: COLORS.grey, fontSize: 11, marginTop: 2 },

  logout: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#F5C6C4"
  },
  logoutText: { color: COLORS.danger, fontWeight: "700", fontSize: 14 },
  version: {
    textAlign: "center",
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 14
  }
});