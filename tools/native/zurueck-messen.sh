#!/usr/bin/env bash
# Nur Messung auf einem eigenen Zweig: dieselbe Probe viele Male, um zu sehen, warum „Zurück“ manchmal nicht wirkt.
set -uo pipefail
(cd android && bash ../tools/ci/gradle-mit-wiederholung.sh --no-daemon --max-workers=2 :app:assembleDebug :app:assembleDebugAndroidTest) || exit 1
adb install -r -t $(find android/app/build/outputs/apk/debug -name '*.apk' | head -1); adb install -r -t $(find android/app/build/outputs/apk/androidTest -name '*.apk' | head -1)
I=$(adb shell pm list instrumentation | grep privatebrain | head -1 | sed 's/instrumentation:\([^ ]*\).*/\1/'); echo "INSTR $I"; K=de.familyprojekt.privatebrain.pro.NativeStartupTest
lauf() { adb logcat -c; timeout 420 adb shell am instrument -w -e class "$2" "$I" > /tmp/aus.txt 2>&1; echo "LAUF $1: $(grep -aE '^OK|Tests run|Process crashed|shortMsg' /tmp/aus.txt | tr '\n' ' ')"; grep -a 'AssertionError\|Error:' /tmp/aus.txt | cut -c1-300 | head -4; adb logcat -d -s PBZURUECK:I | grep -a PBZURUECK | cut -c1-400; }
for i in $(seq 1 9); do adb logcat -c; timeout 900 adb shell am instrument -w -e notClass de.familyprojekt.privatebrain.pro.NativeHintergrundTest "$I" > /tmp/aus.txt 2>&1; echo "LAUF ganz $i: $(grep -aE '^OK|Tests run|Process crashed|shortMsg' /tmp/aus.txt | tr '\n' ' ')"; grep -aE '^[0-9]+\) ' /tmp/aus.txt | head; adb logcat -d -s PBZURUECK:I | grep -a 'PBZURUECK:' | cut -c1-400; if adb logcat -d -s PBZURUECK:I | grep -qa 'rot '; then adb logcat -d -v time | grep -aiE 'inputmethod|imeinsets|ImeTracker|showSoftInput|WindowManager.*back|BackNavig|onBackInvoked|InputDispatcher' | tail -60 | cut -c1-300; fi; done
exit 0
