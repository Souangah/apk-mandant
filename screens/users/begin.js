import React from "react";
import {
  View,
  Text,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
  StatusBar
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Connexion from "./connexion";

// Chemin depuis screens/users/ -> <racine du projet>/assets/images/maison1.jpg
const IMAGE_FOND = require("../../assets/images/maison2.jpg");


const COLORS = {
  navy: "#0A2A5E",
  navyDark: "#061B40",
  gold: "#D9A441",
  white: "#FFFFFF"
};

export default function Begin({ navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <ImageBackground source={IMAGE_FOND} style={styles.container} resizeMode="cover">
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Dégradé haut (zone du logo) */}
      <LinearGradient
        colors={["rgba(6,27,64,0.95)", "rgba(10,42,94,0.55)", "rgba(10,42,94,0)"]}
        style={styles.gradientTop}
      />

      {/* Dégradé bas (zone des boutons) */}
      <LinearGradient
        colors={["rgba(10,42,94,0)", "rgba(10,42,94,0.92)", COLORS.navyDark]}
        style={styles.gradientBottom}
      />

      {/* ───── LOGO + NOM ───── */}
      <View style={[styles.top, { paddingTop: insets.top + 30 }]}>
        <MaterialCommunityIcons name="home-roof" size={66} color={COLORS.gold} />
        <Text style={styles.brand}>SIDNEY ESPACE</Text>
        <Text style={styles.slogan}>Gestion immobilière d'excellence</Text>
      </View>

      {/* ───── TEXTE + BOUTONS ───── */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={styles.title}>Espace Mandant</Text>
        <Text style={styles.subtitle}>
          Suivez et gérez votre patrimoine{"\n"}en toute confiance
        </Text>

        {/* Bouton Se connecter */}
        <TouchableOpacity
          style={styles.btnGold}
          activeOpacity={0.85}
          onPress={() => navigation.navigate(Connexion)}
        >
          <Ionicons name="lock-closed" size={18} color={COLORS.white} />
          <Text style={styles.btnGoldText}>Se connecter</Text>
        </TouchableOpacity>

        {/* Pied de page */}
        <Text style={styles.company}>SIDNEY ESPACE SARL</Text>
        <Text style={styles.tagline}>Votre patrimoine, notre priorité</Text>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.navy
  },

  /* Dégradés */
  gradientTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "40%"
  },
  gradientBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "52%"
  },

  /* Haut : logo */
  top: {
    alignItems: "center",
    paddingHorizontal: 24
  },
  brand: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4
  },
  slogan: {
    color: COLORS.white,
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 6,
    opacity: 0.95
  },

  /* Bas : texte + boutons */
  bottom: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingHorizontal: 28
  },
  title: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center"
  },
  subtitle: {
    color: "#E6ECF7",
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24
  },

  /* Boutons */
  btnGold: {
    width: "100%",
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10
  },
  btnGoldText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800"
  },
  /* Pied de page */
  company: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 26
  },
  tagline: {
    color: COLORS.gold,
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 3
  }
});