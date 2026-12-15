#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
BT="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/36.0.0}"
SDK="${ANDROID_JAR:-$ANDROID_HOME/platforms/android-36/android.jar}"
BUNDLETOOL="${BUNDLETOOL:-$PWD/build/bundletool.jar}"
mkdir -p build
if [[ ! -f "$BUNDLETOOL" ]]; then
  curl -fsSL --retry 3 https://github.com/google/bundletool/releases/download/1.18.2/bundletool-all-1.18.2.jar -o "$BUNDLETOOL"
fi
echo "378b5434cd1378bef6b2bc527b8c7f0ff2584b273830335bce54d6d0813c8584  $BUNDLETOOL" | sha256sum -c -
npm ci
npm test
rm -rf build/module build/classes build/assets build/out
rm -f build/base.zip build/res.zip
npm run build
grep -Fq "batyrr@internet.ru" build/assets/app.js
mkdir -p build/{classes,module/{dex,manifest},out}
"$BT/aapt2" compile --dir android/res -o build/res.zip
"$BT/aapt2" link --proto-format -I "$SDK" --manifest android/AndroidManifest.xml -A build/assets -o build/proto.apk build/res.zip
unzip -qo build/proto.apk -d build/module
mv build/module/AndroidManifest.xml build/module/manifest/
javac -source 8 -target 8 -cp "$SDK" -d build/classes android/src/*.java
"$BT/d8" --release --min-api 26 --lib "$SDK" --output build/module/dex build/classes/pro/tyrnir/darts/*.class
(cd build/module && zip -qr ../base.zip .)
aab=build/out/Darts-Arena-1.4.1-unsigned.aab
java -jar "$BUNDLETOOL" build-bundle --modules=build/base.zip --output="$aab"
java -jar "$BUNDLETOOL" validate --bundle="$aab"
java -jar "$BUNDLETOOL" dump manifest --bundle="$aab" > build/manifest.xml
grep -q 'targetSdkVersion="36"' build/manifest.xml
! grep -q 'android.permission.INTERNET' build/manifest.xml || exit 1
(cd build/out && sha256sum *.aab > SHA256SUMS)
