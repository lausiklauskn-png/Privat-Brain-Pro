#!/usr/bin/env bash
# Misst im Emulator, ob die Seite hinter anderen Apps und bei dunklem Bildschirm weiterrechnet (NativeHintergrundTest, je Lage 400 s).
set -euo pipefail
(cd android && bash ../tools/ci/gradle-mit-wiederholung.sh --no-daemon --max-workers=2 :app:assembleDebug :app:assembleDebugAndroidTest)
adb logcat -G 16M || true
status=0
(cd android && ./gradlew --no-daemon --max-workers=2 :app:connectedDebugAndroidTest \
  -Pandroid.testInstrumentationRunnerArguments.class=de.familyprojekt.privatebrain.pro.NativeHintergrundTest \
  -Pandroid.testInstrumentationRunnerArguments.hintergrundSekunden="${SEKUNDEN:-400}") || status=$?
echo '--- gemessen ---'
timeout 20s adb logcat -d -s PBHINTERGRUND:I | cut -c1-600 || true
if [ "$status" != 0 ]; then
  python3 - <<'PY' || true
from pathlib import Path
import xml.etree.ElementTree as ET
for path in Path('android/app/build/outputs/androidTest-results/connected').rglob('TEST-*.xml'):
    for case in ET.parse(path).getroot().iter('testcase'):
        for failure in case:
            if failure.tag in ('failure', 'error'): print(case.get('name'), (failure.text or '')[:4000])
PY
  timeout 20s adb logcat -d -v time | grep -iE 'capacitor/console|hintergrund|am_kill|androidruntime|chromium' | tail -n 150 | cut -c1-600 || true
fi
exit "$status"
