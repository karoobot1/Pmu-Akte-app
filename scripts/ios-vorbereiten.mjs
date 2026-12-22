// Erzeugt das iOS-Projekt aus den wenigen Textdateien dieser Ablage.
// Läuft im Cloud-Build (und zum Prüfen auch lokal): node scripts/ios-vorbereiten.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import sharp from 'sharp';
import plist from 'plist';

const run = (befehl) => execSync(befehl, { stdio: 'inherit' });
const DUNKEL = [28, 28, 30];
const HELL = [255, 255, 255];

// 1) App-Icon: dasselbe Bild wie auf der Website (512 x 512), hier auf
//    1024 x 1024 vergrössert. Helles Zeichen auf dunklem Grund.
const ICON_URL = 'https://pmu-akte.com/icon-512.png';
let roh;
if (process.env.ICON_DATEI) {
  roh = fs.readFileSync(process.env.ICON_DATEI);
} else {
  const antwort = await fetch(ICON_URL);
  if (!antwort.ok) throw new Error(`Icon nicht ladbar: ${ICON_URL} (${antwort.status})`);
  roh = Buffer.from(await antwort.arrayBuffer());
}
fs.mkdirSync('assets', { recursive: true });
const { data, info } = await sharp(roh).resize(1024, 1024, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const pixel = info.width * info.height;
await sharp(data, { raw: info }).png().toFile('assets/icon-only.png');
await sharp(data, { raw: info }).png().toFile('assets/icon.png');

// 2) Startbildschirm: dasselbe Zeichen klein in der Mitte, hell und dunkel.
//    Aus der Helligkeit wird eine Maske – wie stark ein Pixel zum Zeichen gehört.
let hellster = 0;
for (let i = 0; i < pixel; i++) hellster = Math.max(hellster, data[i * 3]);
const zeichen = (farbe) => {
  const rgba = Buffer.alloc(pixel * 4);
  for (let i = 0; i < pixel; i++) {
    const anteil = Math.min(1, Math.max(0, (data[i * 3] - DUNKEL[0]) / (hellster - DUNKEL[0])));
    rgba[i * 4] = farbe[0]; rgba[i * 4 + 1] = farbe[1]; rgba[i * 4 + 2] = farbe[2];
    rgba[i * 4 + 3] = Math.round(anteil * 255);
  }
  return sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(580, 580).png().toBuffer();
};
const splash = async (grund, farbe, datei) => sharp({
  create: { width: 2732, height: 2732, channels: 3, background: { r: grund[0], g: grund[1], b: grund[2] } },
}).composite([{ input: await zeichen(farbe), gravity: 'centre' }]).png().toFile(datei);
await splash(HELL, DUNKEL, 'assets/splash.png');
await splash(DUNKEL, HELL, 'assets/splash-dark.png');

// 3) Natives Projekt anlegen, Web-Hülle und Plugins übernehmen, Bilder einsetzen.
if (!fs.existsSync('ios')) run('npx cap add ios');
run('npx cap sync ios');
run('npx capacitor-assets generate --ios');

// 4) Info.plist: Sprache, Hochformat am iPhone, Texte für die Berechtigungen.
const PLIST = 'ios/App/App/Info.plist';
const p = plist.parse(fs.readFileSync(PLIST, 'utf8'));
Object.assign(p, {
  CFBundleDevelopmentRegion: 'de',
  CFBundleDisplayName: 'PMU Akte+',
  CFBundleLocalizations: ['de', 'en'],
  UISupportedInterfaceOrientations: ['UIInterfaceOrientationPortrait'],
  NSCameraUsageDescription: 'Fotos für die Kundenakte aufnehmen und die Farb-Anprobe anzeigen. / Take photos for client records and show the colour try-on.',
  NSPhotoLibraryUsageDescription: 'Fotos aus deiner Mediathek zur Kundenakte hinzufügen. / Add photos from your library to client records.',
  NSPhotoLibraryAddUsageDescription: 'Bilder aus der Anprobe in deiner Mediathek sichern. / Save try-on images to your library.',
  NSFaceIDUsageDescription: 'PMU Akte+ mit Face ID entsperren, damit Kundenakten geschützt bleiben. / Unlock PMU Akte+ with Face ID to keep client records protected.',
  ITSAppUsesNonExemptEncryption: false,
});
fs.writeFileSync(PLIST, plist.build(p));

// 5) Vorgaben für den Upload zu App Store Connect.
const exportOptionen = { method: 'app-store-connect', destination: 'upload', signingStyle: 'automatic', manageAppVersionAndBuildNumber: false };
if (process.env.APPLE_TEAM_ID) exportOptionen.teamID = process.env.APPLE_TEAM_ID;
fs.writeFileSync('ios/ExportOptions.plist', plist.build(exportOptionen));

console.log('iOS-Projekt vorbereitet.');
