const fs = require("fs");
const path = require("path");

const cheminAppJson = path.join(__dirname, "..", "app.json");
const appJson = JSON.parse(fs.readFileSync(cheminAppJson, "utf8"));

const versionActuelle = appJson.expo.version || "1.0.0";
const parties = versionActuelle.split(".").map(Number);

// Incrémente le dernier chiffre : 2.0.0 -> 2.0.1 -> 2.0.2
parties[2] = (parties[2] || 0) + 1;

const nouvelleVersion = parties.join(".");
appJson.expo.version = nouvelleVersion;

fs.writeFileSync(cheminAppJson, JSON.stringify(appJson, null, 2) + "\n");

console.log("Version :", versionActuelle, "->", nouvelleVersion);
console.log("Pense a publier l'APK avec nouvelle_version =", nouvelleVersion);