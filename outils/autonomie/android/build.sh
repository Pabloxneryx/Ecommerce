#!/usr/bin/env bash
# Compile carnet-autonomie.apk sans Gradle. Prérequis : JDK 17+, build-tools et plate-forme Android 35.
#   BT=…/build-tools/35.0.0 PF=…/platforms/android-35 KS=cle.jks KS_PASS=… ./build.sh
# Gardez la même clé KS : Android refuse une mise à jour signée par une autre clé.
set -euo pipefail
cd "$(dirname "$0")"
: "${BT:?dossier build-tools}" "${PF:?dossier android-35}" "${KS:?clé de signature}" "${KS_PASS:?mot de passe de la clé}"
node ../build.mjs
rm -rf out && mkdir -p out/classes
cp ../index.html assets/index.html
# Points utiles d'Europe : produits par carte/points.py, trop volumineux pour le dépôt.
[ -f ../carte/poi/info.bin ] || { echo "Lancez d'abord carte/points.py" >&2; exit 1; }
rm -rf assets/poi && cp -r ../carte/poi assets/poi
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -0 .bin -o out/base.apk -I "$PF/android.jar" --manifest AndroidManifest.xml -A assets out/res.zip
javac -nowarn -source 8 -target 8 -Xlint:-options -bootclasspath "$PF/android.jar:$BT/core-lambda-stubs.jar" -d out/classes src/fr/carnet/autonomie/*.java
"$BT/d8" --release --min-api 24 --lib "$PF/android.jar" --output out $(find out/classes -name '*.class')
(cd out && zip -qj base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-pass env:KS_PASS --out carnet-autonomie.apk out/aligned.apk
"$BT/apksigner" verify --verbose carnet-autonomie.apk | head -4
ls -l carnet-autonomie.apk
