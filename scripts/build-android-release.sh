#!/usr/bin/env bash
# Debug-signed on purpose: store signing is out of scope for this stage.
set -euo pipefail

MOBILE_APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../apps/mobile" && pwd)"
BUILD_OUTPUT_DIR="$MOBILE_APP_DIR/build"

cd "$MOBILE_APP_DIR"
# Native projects are generated and git-ignored; prebuilding from scratch keeps local builds identical to CI.
rm -rf android
CI=1 npx expo prebuild --platform android --no-install --clean
GRADLE_ARGS=(assembleRelease --no-daemon --console=plain)
# CI sets ANDROID_ARCHITECTURES to the emulator ABI only; compiling all four ABIs exceeds the job time budget.
if [ -n "${ANDROID_ARCHITECTURES:-}" ]; then
  GRADLE_ARGS+=("-PreactNativeArchitectures=$ANDROID_ARCHITECTURES")
fi
(cd android && ./gradlew "${GRADLE_ARGS[@]}")

mkdir -p "$BUILD_OUTPUT_DIR"
cp android/app/build/outputs/apk/release/app-release.apk "$BUILD_OUTPUT_DIR/spinzy-release.apk"
echo "Android release build: $BUILD_OUTPUT_DIR/spinzy-release.apk"
