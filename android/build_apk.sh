#!/usr/bin/env bash
# Build the LinkCortex APK with the plain Android SDK tools (no Gradle).
# Needs: JDK 17, Android build-tools 34.0.0, platform android-34. Run from the repository root.
# Usage: ANDROID_HOME=/path/to/sdk bash android/build_apk.sh  ->  android/out/LinkCortex.apk
set -euo pipefail
BT="$ANDROID_HOME/build-tools/34.0.0"
JAR="$ANDROID_HOME/platforms/android-34/android.jar"
OUT=android/out; rm -rf "$OUT"; mkdir -p "$OUT/assets/app" "$OUT/classes" "$OUT/gen"

cp -r app/. "$OUT/assets/app/"
"$BT/aapt2" compile --dir android/res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml \
  -A "$OUT/assets" --java "$OUT/gen" "$OUT/res.zip"
javac --release 8 -classpath "$JAR" -d "$OUT/classes" \
  $(find android/src "$OUT/gen" -name '*.java') 2>/dev/null || \
javac -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" $(find android/src "$OUT/gen" -name '*.java')
"$BT/d8" --release --lib "$JAR" --min-api 24 --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q -j base.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
KS="$OUT/debug.keystore"
keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias lc \
  -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=LinkCortex prototype" >/dev/null 2>&1
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT/LinkCortex.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify "$OUT/LinkCortex.apk" && ls -la "$OUT/LinkCortex.apk"
