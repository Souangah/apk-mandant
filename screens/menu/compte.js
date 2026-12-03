import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Header from "../../config/header";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  danger: "#E53935"
};

// ─── MENU : ajoute ou retire des lignes ici ───
const MENU = [
  { icon: "person-outline", label: "Mes informations personnelles" },
  { icon: "document-text-outline", label: "Mes contrats" },
  { icon: "card-outline", label: "Coordonnées bancaires" },
  { icon: "shield-checkmark-outline", label: "Sécurité & mot de passe" },
  { icon: "help-circle-outline", label: "Aide & support" }
];

export default function Compte({ navigation }) {
  const [notif, setNotif] = useState(true);
  const [mandant, setMandant] = useState(null);

  useEffect(() => {
    const chargerMandant = async () => {
      try {
        const data = await AsyncStorage.getItem("mandant");
        if (data) {
          setMandant(JSON.parse(data));
        }
      } catch (e) {
        console.log("Erreur chargement mandant:", e.message);
      }
    };
    chargerMandant();
  }, []);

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
            // Supprime le mandant connecté
            await AsyncStorage.removeItem("mandant");

            // Redirige sur la page de connexion
            // reset = l'utilisateur ne peut pas revenir en arrière sur Compte
            navigation.reset({
              index: 0,
              routes: [{ name: "Connexion" }]
            });
          }
        }
      ]
    );
  };

  return (
    <View
      style={styles.screen}
    >
      {/* HEADER */}
      <Header
        title="Mon Compte"
        showBack={false}
        rightIcon="settings-outline"
      />

      {/* CONTENU (feuille blanche qui chevauche le header) */}
      <View
        style={styles.sheet}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >

          {/* PROFIL */}
          <View
            style={styles.profileCard}
          >
            <View
              style={styles.avatar}
            >
              <Ionicons
                name="person"
                size={40}
                color={COLORS.blue}
              />
            </View>
            <Text
              style={styles.name}
            >
              {mandant?.nom_prenom || "Monsieur Mandant"}
            </Text>
            <Text
              style={styles.email}
            >
              {mandant ? `${mandant.email} • ${mandant.telephone}` : "mandant@email.com • +225 07 00 00 00 00"}
            </Text>
            <TouchableOpacity
              style={styles.editBtn}
            >
              <Text
                style={styles.editText}
              >
                Modifier mon profil
              </Text>
            </TouchableOpacity>
          </View>

          {/* NOTIFICATIONS */}
          <View
            style={styles.notifRow}
          >
            <View
              style={styles.rowLeft}
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color={COLORS.navy}
              />
              <Text
                style={styles.notifText}
              >
                Notifications
              </Text>
            </View>
            <Switch
              value={notif}
              onValueChange={setNotif}
              trackColor={{ true: COLORS.blue }}
            />
          </View>

          {/* MENU */}
          {MENU.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.menuItem}
            >
              <View
                style={styles.rowLeft}
              >
                <Ionicons
                  name={item.icon}
                  size={22}
                  color={COLORS.navy}
                />
                <Text
                  style={styles.menuText}
                >
                  {item.label}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={COLORS.grey}
              />
            </TouchableOpacity>
          ))}

          {/* DÉCONNEXION */}
          <TouchableOpacity
            style={styles.logout}
            onPress={seDeconnecter}
            activeOpacity={0.85}
          >
            <Ionicons
              name="log-out-outline"
              size={20}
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

  // Feuille blanche arrondie
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -16
  },
  content: { padding: 16, paddingBottom: 24 },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },

  // Profil
  profileCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 20, alignItems: "center" },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#EAF2FF",
    alignItems: "center",
    justifyContent: "center"
  },
  name: { fontSize: 18, fontWeight: "800", color: COLORS.navy, marginTop: 12 },
  email: { color: COLORS.grey, fontSize: 12, marginTop: 4, textAlign: "center" },
  editBtn: { backgroundColor: COLORS.navy, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10, marginTop: 14 },
  editText: { color: COLORS.white, fontWeight: "700" },

  // Notifications
  notifRow: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14
  },
  notifText: { fontWeight: "700", color: COLORS.navy },

  // Menu
  menuItem: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10
  },
  menuText: { fontWeight: "600", color: COLORS.navy },

  // Déconnexion
  logout: {
    backgroundColor: "#FDECEC",
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 18
  },
  logoutText: { color: COLORS.danger, fontWeight: "800" },
  version: { textAlign: "center", color: COLORS.grey, fontSize: 12, marginTop: 16 }
});