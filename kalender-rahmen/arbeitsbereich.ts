// Ersatz für lib/demo-workspace.ts der Familienakte im Kalender-Rahmen von Private Brain Pro (benannte Abweichung, nur im Bau).
// Grund: die Web-App liegt auf github.io im selben Ursprung wie die Familienakte und die Private Akte; mit dem Namen der Familienakte
// („Browser-Tresor“, „mmi-local-vault“ …) teilten sich alle drei Speicher und Einstellungen. Hier bekommt jeder Name den Vorsatz
// „PrivatBrainPro:“. Alles andere wird unverändert aus der Datei der Familienakte weitergereicht.
export { demoActive, switchDemo, resetDemoStorage } from "@fa-original/lib/demo-workspace.ts";
import { demoActive } from "@fa-original/lib/demo-workspace.ts";
export const workspaceName = (name: string) => demoActive() ? `Familienakte-Demo-v1:${name}` : `PrivatBrainPro:${name}`;
export const workspaceStorage = {
  getItem: (key: string) => localStorage.getItem(workspaceName(key)),
  setItem: (key: string, value: string) => localStorage.setItem(workspaceName(key), value),
  removeItem: (key: string) => localStorage.removeItem(workspaceName(key)),
};
