#!/usr/bin/env bash
set -euo pipefail

MOBILE_APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../apps/mobile" && pwd)"
BUILD_OUTPUT_DIR="$MOBILE_APP_DIR/build"
DERIVED_DATA_DIR="$MOBILE_APP_DIR/ios/build"

if ! xcodebuild -version >/dev/null 2>&1; then
  echo "xcodebuild is unavailable. Install Xcode and run once: sudo xcode-select -s /Applications/Xcode.app" >&2
  exit 1
fi

cd "$MOBILE_APP_DIR"
# Native projects are generated and git-ignored; prebuilding from scratch keeps local builds identical to CI.
rm -rf ios
CI=1 npx expo prebuild --platform ios --clean

XCODE_WORKSPACE="$(find ios -maxdepth 1 -name '*.xcworkspace' | head -n 1)"
if [ -z "$XCODE_WORKSPACE" ]; then
  echo "No Xcode workspace after prebuild; pod install most likely failed (see output above)." >&2
  exit 1
fi
XCODE_SCHEME="$(basename "$XCODE_WORKSPACE" .xcworkspace)"
xcodebuild \
  -workspace "$XCODE_WORKSPACE" \
  -scheme "$XCODE_SCHEME" \
  -configuration Release \
  -sdk iphonesimulator \
  -derivedDataPath "$DERIVED_DATA_DIR" \
  ARCHS="$(uname -m)" \
  ONLY_ACTIVE_ARCH=YES \
  CODE_SIGNING_ALLOWED=NO \
  build

mkdir -p "$BUILD_OUTPUT_DIR"
rm -rf "$BUILD_OUTPUT_DIR/Spinzy.app"
cp -R "$DERIVED_DATA_DIR/Build/Products/Release-iphonesimulator/$XCODE_SCHEME.app" "$BUILD_OUTPUT_DIR/Spinzy.app"
echo "iOS simulator build: $BUILD_OUTPUT_DIR/Spinzy.app"
