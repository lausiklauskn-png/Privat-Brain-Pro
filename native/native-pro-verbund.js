/* Voluntary transfers, one existing common vault, ordinary Private Brain import and durable receipts. */
(() => {
'use strict';
const api=window.Capacitor?.Plugins?.ProVault;if(typeof api?.tresorUebergabe!=='function')return;
// 21.12.2026: auch der Datei-Organizer (eigene App) und die Private Akte legen in den Eingang von Private Brain (nur als Absender).
const APP='private-brain',APPS=['familienakte','workflow-pdf-pro',APP,'bookledgerpro','datei-organizer','private-akte'],MAX=20*1024*1024;
const names={'familienakte':'Familienakte Pro','workflow-pdf-pro':'Workflow PDF Pro','private-brain':'Private Brain Pro','bookledgerpro':'BookLedgerPro'};
const W={
 de:['Zusammenarbeit mit Pro-Apps','Freiwillig verbinden: Nur ausgewählte Dateien gehen an die andere App. Die ursprüngliche Datei bleibt erhalten.','Pro-Tresor verbinden …','Anderen Ordner wählen …','Entsperren …','Sperren','Nicht verbunden','Verbunden: ','Gesperrt: ','Ordner nicht erreichbar: ','Eingang prüfen und übernehmen','Bestätigungen prüfen','Noch offen','Weitergegeben – Übernahme offen','Im Eingang der Ziel-App','An Pro-App …','Datei weitergeben','Ziel-App','Weitergeben','Abbrechen','Übergabe nicht abgeschlossen. Quelle und offene Übergabe bleiben erhalten.','Keine passende Datei oder höchstens 20 MiB überschritten.','Die Übergabedaten passen nicht zur Datei.','Diese Kennung gehört bereits zu einer anderen Fassung.','Bitte den zugehörigen Pro-Tresor entsperren.','Im Eingang aufgenommen: {n}. Offen: {f}.','Eigene Ablage zusätzlich einziehen','Ausgang','Datei: ','Eingang prüfen','Keine offenen Übergaben.'],
 en:['Work with Pro apps','Connect optionally: Only selected files go to the other app. The original file is preserved.','Connect Pro vault …','Choose another folder …','Unlock …','Lock','Not connected','Connected: ','Locked: ','Folder unavailable: ','Check and import inbox','Check confirmations','Pending','Passed on – awaiting acceptance','In the target app’s inbox','To Pro app …','Pass on file','Target app','Pass on','Cancel','Transfer not completed. Source and pending transfer are preserved.','Unsupported file or more than 20 MiB.','The transfer data does not match the file.','This identifier already belongs to a different version.','Unlock the matching Pro vault.','Imported: {n}. Still pending: {f}.','Also register own storage','Outbox','File: ','Check inbox','No pending transfers.'],
 ru:['Совместная работа Pro-приложений','Подключение добровольное: передаются только выбранные файлы. Оригинал сохраняется.','Подключить Pro-сейф …','Выбрать другую папку …','Разблокировать …','Заблокировать','Не подключено','Подключено: ','Заблокировано: ','Папка недоступна: ','Проверить и принять входящие','Проверить подтверждения','Ожидает','Передано — принятие не подтверждено','Во входящих приложения','В Pro-приложение …','Передать файл','Приложение-получатель','Передать','Отмена','Передача не завершена. Источник и ожидающая передача сохранены.','Неподходящий файл или больше 20 МиБ.','Данные передачи не соответствуют файлу.','Эта метка уже относится к другой версии.','Разблокируйте соответствующий Pro-сейф.','Принято: {n}. Ожидает: {f}.','Также подключить своё хранилище','Исходящие','Файл: ','Проверить входящие','Ожидающих передач нет.'],
 pl:['Współpraca aplikacji Pro','Połączenie dobrowolne: przekazywane są tylko wybrane pliki. Oryginał pozostaje.','Połącz sejf Pro …','Wybierz inny folder …','Odblokuj …','Zablokuj','Nie połączono','Połączono: ','Zablokowano: ','Folder niedostępny: ','Sprawdź i przyjmij pliki','Sprawdź potwierdzenia','Oczekuje','Przekazano — oczekuje na przyjęcie','W skrzynce aplikacji docelowej','Do aplikacji Pro …','Przekaż plik','Aplikacja docelowa','Przekaż','Anuluj','Nie ukończono przekazania. Źródło i oczekujące przekazanie pozostają.','Nieobsługiwany plik lub ponad 20 MiB.','Dane przekazania nie pasują do pliku.','Ten identyfikator należy już do innej wersji.','Odblokuj właściwy sejf Pro.','Przyjęto: {n}. Oczekuje: {f}.','Dodatkowo zarejestruj własny magazyn','Wysłane','Plik: ','Sprawdź skrzynkę','Brak oczekujących przekazań.']
};
const extra={de:['Schließen','Erneut weitergeben'],en:['Close','Pass on again'],ru:['Закрыть','Передать снова'],pl:['Zamknij','Przekaż ponownie']};
const more=i=>(extra[document.documentElement.lang]||extra.de)[i];
/* Mail an die Familienakte (Klaus 2026-11-09): die unveränderte .eml mit allen Anhängen über den gemeinsamen Pro-Tresor
   ins Fach „Eingang-Familienakte“; die Familienakte löst die Anhänge dort auf Knopfdruck heraus. */
const MAIL={
 de:{titel:'An Familienakte',gesperrt:'Der Pro-Tresor ist gesperrt. Entsperren und die Mail mit Anhängen in den Eingang der Familienakte legen?',entsperren:'Entsperren und weitergeben',teilen:'Normal teilen',abbrechen:'Abbrechen',gesendet:'Mail mit Anhängen an die Familienakte weitergegeben. Dort unter „Pro-Eingang prüfen“ aufnehmen.',ohne:'Kein Pro-Tresor verbunden – die Mail wird normal geteilt; dort Familienakte wählen.',gross:'Die Mail ist größer als 20 MiB und kann nicht über den Pro-Tresor gehen. Bitte normal teilen.',mitSortierung:'Die Vorsortierung (Bereich, Art, Hinweis) ging mit.',ohneSortierung:'Mail übergeben, Vorsortierung nicht. Die Mail liegt mit Anhängen im Eingang der Familienakte; dort bitte selbst einordnen.',gesperrtListe:'Der Pro-Tresor ist gesperrt. Entsperren und die gewählten Mails mit Anhängen in den Eingang der Familienakte legen?',unerreichbar:'Der Ordner des Pro-Tresors ist gerade nicht erreichbar. Nichts wurde übergeben.',unerreichbarFrage:'Der Ordner des Pro-Tresors ist gerade nicht erreichbar (zum Beispiel SD-Karte nicht eingesteckt). Nichts wurde übergeben. Die Mail stattdessen normal teilen?',mitVorsortierung:'mit Vorsortierung'},
 en:{titel:'To Familienakte',gesperrt:'The Pro vault is locked. Unlock it and put the email with its attachments into the Familienakte inbox?',entsperren:'Unlock and pass on',teilen:'Share normally',abbrechen:'Cancel',gesendet:'Email with attachments passed on to Familienakte. Accept it there under “Check Pro inbox”.',ohne:'No Pro vault connected – the email is shared normally; choose Familienakte there.',gross:'The email is larger than 20 MiB and cannot go through the Pro vault. Please share it normally.',mitSortierung:'The pre-sorting (area, type, note) went along.',ohneSortierung:'Email passed on, pre-sorting not. The email with its attachments is in the Familienakte inbox; please file it there yourself.',gesperrtListe:'The Pro vault is locked. Unlock it and put the chosen emails with their attachments into the Familienakte inbox?',unerreichbar:'The Pro vault folder cannot be reached right now. Nothing was passed on.',unerreichbarFrage:'The Pro vault folder cannot be reached right now (for example the SD card is not inserted). Nothing was passed on. Share the email normally instead?',mitVorsortierung:'with pre-sorting'},
 ru:{titel:'В Familienakte',gesperrt:'Сейф Pro заблокирован. Разблокировать и положить письмо с вложениями во входящие Familienakte?',entsperren:'Разблокировать и передать',teilen:'Обычная передача',abbrechen:'Отмена',gesendet:'Письмо с вложениями передано в Familienakte. Примите его там через «Проверить входящие Pro».',ohne:'Сейф Pro не подключён – письмо передаётся обычным способом; выберите там Familienakte.',gross:'Письмо больше 20 МиБ и не может пройти через сейф Pro. Передайте его обычным способом.',mitSortierung:'Предварительная сортировка (область, вид, примечание) передана вместе с письмом.',ohneSortierung:'Письмо передано, предварительная сортировка — нет. Письмо с вложениями лежит во входящих Familienakte; разложите его там сами.',gesperrtListe:'Сейф Pro заблокирован. Разблокировать и положить выбранные письма с вложениями во входящие Familienakte?',unerreichbar:'Папка сейфа Pro сейчас недоступна. Ничего не передано.',unerreichbarFrage:'Папка сейфа Pro сейчас недоступна (например, не вставлена SD-карта). Ничего не передано. Передать письмо обычным способом?',mitVorsortierung:'с предварительной сортировкой'},
 pl:{titel:'Do Familienakte',gesperrt:'Sejf Pro jest zablokowany. Odblokować i włożyć wiadomość z załącznikami do skrzynki Familienakte?',entsperren:'Odblokuj i przekaż',teilen:'Udostępnij zwykle',abbrechen:'Anuluj',gesendet:'Wiadomość z załącznikami przekazano do Familienakte. Przyjmij ją tam w „Sprawdź skrzynkę Pro”.',ohne:'Brak połączonego sejfu Pro – wiadomość zostanie udostępniona zwykle; wybierz tam Familienakte.',gross:'Wiadomość ma ponad 20 MiB i nie może przejść przez sejf Pro. Udostępnij ją zwykle.',mitSortierung:'Wstępne sortowanie (obszar, rodzaj, uwaga) przekazano razem z wiadomością.',ohneSortierung:'Wiadomość przekazano, wstępnego sortowania nie. Wiadomość z załącznikami jest w skrzynce Familienakte; przyporządkuj ją tam samodzielnie.',gesperrtListe:'Sejf Pro jest zablokowany. Odblokować i włożyć wybrane wiadomości z załącznikami do skrzynki Familienakte?',unerreichbar:'Folder sejfu Pro jest teraz niedostępny. Nic nie przekazano.',unerreichbarFrage:'Folder sejfu Pro jest teraz niedostępny (na przykład karta SD nie jest włożona). Nic nie przekazano. Udostępnić wiadomość zwykle?',mitVorsortierung:'ze wstępnym sortowaniem'}
};
const mt=k=>{const v=(MAIL[document.documentElement.lang]||MAIL.de)[k];return window.PBAkte?PBAkte.wort(v):v;};
const ausB64=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
const emlDatei=name=>((String(name||'mail').replace(/\.eml$/i,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,80))||'mail')+'.eml';
/* „Tresor einrichten – nur Speicher wählen“ (Klaus 2026-11-04): nur in der Android-App mit ProVault.tresorEinrichten. */
const EIN={
 de:{knopf:'Tresor einrichten – nur Speicher wählen …',info:'Speicher wählen (Gerät oder SD-Karte). Private Brain Pro findet den Tresor darin oder legt einen Hauptordner an. Ein Passwort für Tresor und Ablage.',fertig:'Tresor eingerichtet: ',TRESOR_ORDNER_UNTERORDNER:'Das ist ein Ordner im Tresor. Bitte den Speicher selbst wählen (Gerät oder SD-Karte). Nichts wurde verändert.',TRESOR_ORDNER_MEHRERE:'In diesem Speicher liegen mehrere Tresore. Bitte den richtigen Tresor-Ordner selbst wählen. Nichts wurde verändert.',TRESOR_NAME_BELEGT:'Ein Ordner mit diesem Namen liegt schon da und ist nicht leer. Bitte anderen Namen. Nichts wurde verändert.',VAULT_ANDERER_ORT:'Die Ablage von Private Brain Pro ist schon an einem anderen Ort eingerichtet. Sie zieht nicht still um. Nichts wurde verändert.',VAULT_FOLDER_IN_USE:'Im Tresor liegt ein Ordner „Private Brain“ mit fremden Dateien. Nichts wurde verändert.',TRESOR_ORDNER_FREMDER_TRESOR:'„Private Brain“ in diesem Tresor gehört nicht zu Private Brain Pro. Nichts wurde verändert.',TRESOR_ABLAGE_PASSWORT_ANDERS:'Das Passwort öffnet den Tresor, aber nicht die Ablage „Private Brain“ darin (älterer Stand mit eigenem Passwort). Nichts wurde verändert.'},
 en:{knopf:'Set up vault – just choose storage …',info:'Choose storage (device or SD card). Private Brain Pro finds the vault there or creates a main folder. One password for vault and storage.',fertig:'Vault set up: ',TRESOR_ORDNER_UNTERORDNER:'This is a folder inside the vault. Please choose the storage itself (device or SD card). Nothing was changed.',TRESOR_ORDNER_MEHRERE:'This storage holds several vaults. Please choose the right vault folder yourself. Nothing was changed.',TRESOR_NAME_BELEGT:'A folder with this name already exists and is not empty. Please choose another name. Nothing was changed.',VAULT_ANDERER_ORT:'Private Brain Pro’s storage is already set up elsewhere. It does not move silently. Nothing was changed.',VAULT_FOLDER_IN_USE:'The vault contains a folder “Private Brain” with other files. Nothing was changed.',TRESOR_ORDNER_FREMDER_TRESOR:'“Private Brain” in this vault does not belong to Private Brain Pro. Nothing was changed.',TRESOR_ABLAGE_PASSWORT_ANDERS:'The password opens the vault but not the “Private Brain” storage inside (older state with its own password). Nothing was changed.'},
 ru:{knopf:'Настроить сейф – только выбрать хранилище …',info:'Выберите хранилище (устройство или SD-карта). Private Brain Pro найдёт там сейф или создаст главную папку. Один пароль для сейфа и хранилища.',fertig:'Сейф настроен: ',TRESOR_ORDNER_UNTERORDNER:'Это папка внутри сейфа. Выберите само хранилище. Ничего не изменено.',TRESOR_ORDNER_MEHRERE:'В этом хранилище несколько сейфов. Выберите нужную папку сейфа. Ничего не изменено.',TRESOR_NAME_BELEGT:'Папка с этим именем уже есть и не пуста. Выберите другое имя. Ничего не изменено.',VAULT_ANDERER_ORT:'Хранилище Private Brain Pro уже настроено в другом месте и не переносится молча. Ничего не изменено.',VAULT_FOLDER_IN_USE:'В сейфе есть папка «Private Brain» с чужими файлами. Ничего не изменено.',TRESOR_ORDNER_FREMDER_TRESOR:'«Private Brain» в этом сейфе не принадлежит Private Brain Pro. Ничего не изменено.',TRESOR_ABLAGE_PASSWORT_ANDERS:'Пароль открывает сейф, но не хранилище «Private Brain» в нём. Ничего не изменено.'},
 pl:{knopf:'Skonfiguruj sejf – wybierz tylko pamięć …',info:'Wybierz pamięć (urządzenie lub kartę SD). Private Brain Pro znajdzie tam sejf albo utworzy folder główny. Jedno hasło dla sejfu i miejsca zapisu.',fertig:'Sejf skonfigurowany: ',TRESOR_ORDNER_UNTERORDNER:'To folder wewnątrz sejfu. Wybierz samą pamięć. Nic nie zmieniono.',TRESOR_ORDNER_MEHRERE:'W tej pamięci jest kilka sejfów. Wybierz właściwy folder sejfu. Nic nie zmieniono.',TRESOR_NAME_BELEGT:'Folder o tej nazwie już istnieje i nie jest pusty. Wybierz inną nazwę. Nic nie zmieniono.',VAULT_ANDERER_ORT:'Miejsce zapisu Private Brain Pro jest już skonfigurowane gdzie indziej i nie przenosi się po cichu. Nic nie zmieniono.',VAULT_FOLDER_IN_USE:'W sejfie jest folder „Private Brain” z obcymi plikami. Nic nie zmieniono.',TRESOR_ORDNER_FREMDER_TRESOR:'„Private Brain” w tym sejfie nie należy do Private Brain Pro. Nic nie zmieniono.',TRESOR_ABLAGE_PASSWORT_ANDERS:'Hasło otwiera sejf, ale nie miejsce „Private Brain” w nim. Nic nie zmieniono.'}
};
/* „Briefe aus der Familienakte holen“ (1.0.80, Klaus 24.12.2026 über HS-WPP: 557 Briefe lagen in einem zweiten Tresor auf derselben Karte).
   Gleiche Worte wie in der Privaten Akte. Der andere Tresor ist nur für dieses eine Holen offen: Ort, Passwort und Freigabe werden nicht
   gemerkt, die feste Verbindung bleibt; abgehakt wird dort, danach wird er geschlossen. „Nichts da“ nennt immer den Ort. */
const EINMAL={
 de:{knopf:'Briefe aus der Familienakte holen',satz:'Wähle den Ordner, in dem deine Familienakte liegt.',mehr:'Einmal aus einem anderen Tresor holen …',keinFach:'In diesem Tresor hat noch keine App etwas für Private Brain Pro abgelegt. Benutzt die Familienakte einen anderen?',nichts:'Nichts Neues für Private Brain Pro.',ort:'Verbunden mit {o}.',einmalOrt:'{o}: geöffnet, nur für dieses Mal.',fern:'Der Pro-Tresor ist gerade nicht erreichbar, zum Beispiel weil die Karte nicht steckt.',gefunden1:'1 Brief gefunden',gefunden:'{n} Briefe gefunden',namen:'Namen für deine Briefe gefunden',nachtragen:'Nachtragen',in:'In {o}. Deine feste Verbindung bleibt. Der andere Tresor wird danach wieder geschlossen, sein Passwort wird nicht gemerkt.',holen:'Holen',abbrechen:'Abbrechen',KEINER:'In „{o}“ liegt keine Familienakte.',DARIN:'„{o}“ liegt schon im Tresor. Bitte den Ordner darüber wählen.',DERSELBE:'„{o}“ ist der Tresor, mit dem Private Brain Pro schon verbunden ist. Darin liegt nichts Neues.',MEHRERE:'Hier liegen mehrere: {l}. Bitte den richtigen Ordner selbst wählen.',fehler:'Der Ordner ließ sich nicht lesen.',nochmal:'Noch einmal wählen',fertig:'Aus {o}:'},
 en:{knopf:'Get letters from Familienakte',satz:'Choose the folder that holds your Familienakte.',mehr:'Get once from another vault …',keinFach:'No app has put anything into this vault for Private Brain Pro yet. Does Familienakte use another one?',nichts:'Nothing new for Private Brain Pro.',ort:'Connected to {o}.',einmalOrt:'{o}: opened, only this once.',fern:'The Pro vault cannot be reached right now, for example because the card is not inserted.',gefunden1:'1 letter found',gefunden:'{n} letters found',namen:'Names for your letters found',nachtragen:'Add names',in:'In {o}. Your fixed connection stays. The other vault is closed afterwards, its password is not remembered.',holen:'Get them',abbrechen:'Cancel',KEINER:'There is no Familienakte in “{o}”.',DARIN:'“{o}” is already inside the vault. Please choose the folder above it.',DERSELBE:'“{o}” is the vault Private Brain Pro is already connected to. There is nothing new in it.',MEHRERE:'There are several here: {l}. Please choose the right folder yourself.',fehler:'The folder could not be read.',nochmal:'Choose again',fertig:'From {o}:'},
 ru:{knopf:'Забрать письма из Familienakte',satz:'Выберите папку, в которой лежит ваша Familienakte.',mehr:'Один раз забрать из другого сейфа …',keinFach:'В этот сейф ещё ни одно приложение ничего не положило для Private Brain Pro. Familienakte использует другой?',nichts:'Для Private Brain Pro ничего нового.',ort:'Подключено: {o}.',einmalOrt:'{o}: открыт только на этот раз.',fern:'Pro-сейф сейчас недоступен, например карта не вставлена.',gefunden1:'Найдено писем: 1',gefunden:'Найдено писем: {n}',namen:'Найдены названия для ваших писем',nachtragen:'Добавить',in:'В {o}. Постоянное подключение остаётся. Другой сейф потом закрывается, его пароль не сохраняется.',holen:'Забрать',abbrechen:'Отмена',KEINER:'В «{o}» нет Familienakte.',DARIN:'«{o}» уже внутри сейфа. Выберите папку выше.',DERSELBE:'«{o}» — это сейф, к которому Private Brain Pro уже подключён. Там ничего нового.',MEHRERE:'Здесь несколько: {l}. Выберите нужную папку сами.',fehler:'Не удалось прочитать папку.',nochmal:'Выбрать снова',fertig:'Из {o}:'},
 pl:{knopf:'Pobierz listy z Familienakte',satz:'Wybierz folder, w którym leży Twoja Familienakte.',mehr:'Pobierz raz z innego sejfu …',keinFach:'Żadna aplikacja nie włożyła jeszcze nic do tego sejfu dla Private Brain Pro. Czy Familienakte używa innego?',nichts:'Nic nowego dla Private Brain Pro.',ort:'Połączono z {o}.',einmalOrt:'{o}: otwarty tylko tym razem.',fern:'Sejf Pro jest teraz niedostępny, na przykład karta nie jest włożona.',gefunden1:'Znaleziono 1 list',gefunden:'Znaleziono listów: {n}',namen:'Znaleziono nazwy dla Twoich listów',nachtragen:'Uzupełnij',in:'W {o}. Stałe połączenie pozostaje. Drugi sejf zostanie potem zamknięty, jego hasło nie jest zapamiętywane.',holen:'Pobierz',abbrechen:'Anuluj',KEINER:'W „{o}” nie ma Familienakte.',DARIN:'„{o}” leży już w sejfie. Wybierz folder wyżej.',DERSELBE:'„{o}” to sejf, z którym Private Brain Pro jest już połączony. Nie ma tam nic nowego.',MEHRERE:'Jest tu kilka: {l}. Wybierz sam właściwy folder.',fehler:'Nie udało się odczytać folderu.',nochmal:'Wybierz ponownie',fertig:'Z {o}:'}
};
const einmalWort=(k,v={})=>(EINMAL[document.documentElement.lang]||EINMAL.de)[k].replace(/\{(\w)\}/g,(_,n)=>v[n]??'');
let einmal=null,leer=false;   // leer: beim letzten Holen lag im eigenen Tresor nichts – dann steht der Knopf sichtbar da
const ein=k=>(EIN[document.documentElement.lang]||EIN.de)[k];
const t=i=>(W[document.documentElement.lang]||W.de)[i],hash=async bytes=>sha256(bytes),textHash=value=>hash(new TextEncoder().encode(JSON.stringify(value)));
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const options=()=>({language:document.documentElement.lang,dark:document.documentElement.dataset.theme==='dunkel'});
let busy=false,panel,note='',renderGeneration=0,infoOffen=false,warOffen=null;
// „Mehr“ ist ein kleines Klappmenü: ein Tipp daneben schließt es.
document.addEventListener('click',e=>{const m=document.querySelector('#pro-verbund .pv-mehr[open]');if(m&&!m.contains(e.target))m.open=false;});
function contract(value,target){
 if(!value||value.vertrag!=='familienakte-uebergabe/1'||!APPS.includes(value.quelle)||!APPS.includes(value.ziel)||value.ziel!==target||
 !/^[A-Za-z0-9_.-]{1,160}$/.test(value.id||'')||['.','..'].includes(value.id)||!/^[A-Za-z0-9_.:-]{1,200}$/.test(value.dokumentId||'')||
 typeof value.name!=='string'||!value.name.length||value.name.length>255||typeof value.mime!=='string'||value.mime.length>200||
 !Number.isSafeInteger(value.groesse)||value.groesse<=0||value.groesse>MAX||!/^[a-f0-9]{64}$/.test(value.sha256||'')||
 (value.bezug!==undefined&&!/^[A-Za-z0-9_.-]{1,160}$/.test(value.bezug)))throw Error(t(22));
 return {vertrag:value.vertrag,id:value.id,quelle:value.quelle,ziel:value.ziel,dokumentId:value.dokumentId,name:value.name,mime:value.mime,groesse:value.groesse,sha256:value.sha256,...(value.bezug?{bezug:value.bezug}:{})};
}
async function active(id){if(einmal&&id===einmal.kennung)return{...einmal,offen:true,uebergaben:true};const state=await api.tresorZustand({});if(!state.offen||!state.kennung||!state.uebergaben||id&&state.kennung!==id)throw Error(t(24));return state;}
async function change(id,fn){
 const database=db;return new Promise((resolve,reject)=>{const tx=database.transaction('proUebergaben','readwrite'),store=tx.objectStore('proUebergaben');let result,error;
 tx.oncomplete=()=>{window.dispatchEvent(new Event('pb-pro-receipts'));resolve(result);};tx.onabort=()=>reject(error||tx.error||Error(t(20)));tx.onerror=()=>{};
 store.get(id).onsuccess=e=>{try{if(db!==database)throw Error(t(24));result=fn(e.target.result);store.put(result);}catch(e){error=e;tx.abort();}};
 });
}
const receipts=()=>idbGetAll('proUebergaben');
async function reserve(kind,vaultId,m){
 const id=kind+'-'+await textHash([vaultId,m.quelle,m.id]);
 return change(id,old=>{if(old&&(JSON.stringify(old.vertrag)!==JSON.stringify(m)||old.vaultId!==vaultId))throw Error(t(23));return old||{id,kind,vaultId,vertrag:m,stand:'offen',date:Date.now()};});
}
/* Organizer-Eingang (Klaus 21.12.2026 über HS5): Dateien des Datei-Organizers kommen mit seinem Index „organizer-index.json“ (zuletzt
   geschrieben). Der Index wird zuerst gelesen; jede Datei bekommt daraus den schon gelesenen Text (keine zweite Texterkennung), den
   Anzeigenamen „Art · Absender · Datum“, den Bereich als Kategorie, Absender und Datum (assets/organizer-eingang.js). Eine Datei des
   Organizers ohne ihren Index wartet, solange der Absender noch sendet. Der Index selbst wird kein Eintrag; er wird quittiert, wenn alle seine
    Dateien übernommen sind. */
let OE=null;const organizerKern=()=>OE||(OE=import(new URL('assets/organizer-eingang.js',document.baseURI).href));
async function nativeFile(z,item,m){
 const native=await api.tresorUebergabe({aktion:'lesen',vaultId:z.kennung,entryId:item.entryId});
 if(native.entryId!==item.entryId||native.originalHash!==m.sha256||JSON.stringify(contract(native.vertrag,APP))!==JSON.stringify(m))throw Error(t(22));
 const stored=await PBOriginals.verifyStored(m.sha256,m.groesse);return new File([stored],m.name,{type:m.mime});
}
async function quittieren(z,item,m){await active(z.kennung);const ack=await api.tresorUebergabe({aktion:'quittieren',vaultId:z.kennung,entryId:item.entryId,sha256:m.sha256});if(ack?.stand!=='im-eingang')throw Error(t(20));}
/* Immer nur EIN Abholen zugleich (gefunden in der Probe 21.12.2026: Knopf und automatisches Abholen griffen sonst gleichzeitig auf
   dieselben Einträge zu). Ein zweiter Aufruf wartet auf den laufenden und bekommt dessen Ergebnis. */
let abholung=null;
function receive(vaultId){return abholung||(abholung=receiveEinmal(vaultId).finally(()=>{abholung=null;}));}
/* 1.0.79 (Fund HS-WPP/PB 24.12.2026, bis 557 Dateien auf einmal): „k von n“ mit Abbrechen, der Rest bleibt im Eingang; ohne Index wird
   gewartet, solange der Absender noch sendet (WARTEN_RUHE_MS nach der letzten neuen Datei, übersteht Neustarts); der Index wird erst
   abgehakt, wenn alle seine Dateien da sind, und trägt nach, was früher ohne ihn kam; Dateien ohne lesbaren Text werden genannt. */
const WARTE_KEY='pb_organizer_warten_v1',ZWISCHENSTAND=100;
const wartenLesen=()=>{try{return JSON.parse(localStorage.getItem(WARTE_KEY)||'{}');}catch{return{};}};
const wartenMerken=stand=>{try{Object.keys(stand).length?localStorage.setItem(WARTE_KEY,JSON.stringify(stand)):localStorage.removeItem(WARTE_KEY);}catch{}};
const katalogEintrag=h=>(typeof CATALOG!=='undefined'?CATALOG:[]).find(r=>r.hash===h);
const ohneLesbarenText=r=>!!r&&!r.mail&&!String(r.snippet||'').trim()&&!/^image\//.test(r.type||'')&&!(typeof IMG_EXT!=='undefined'&&IMG_EXT.has(r.ext));
/** Ist das Verzeichnis des Eingangs in diesem Tresor unlesbar? Dann ist „nichts Neues“ nicht die ganze Wahrheit. */
const halbesVerzeichnis=(antwort,kennung)=>(antwort?.tresorHinweise||[]).some(h=>h.fach==='eingang-private-brain'&&h.tresor===kennung&&!h.beiseite);
/** Nur dann (jede unbekannte Datei kostet eine Abfrage): wie viele liegen im Eingang, ohne in einem Verzeichnis zu stehen? */
async function verwaiste(kennung){try{return((await api.tresorUebergabe({aktion:'ohneEintrag',vaultId:kennung})).items||[]).filter(m=>m.ziel===APP).length;}catch{return 0;}}
async function receiveEinmal(vaultId){
 const z=await active(typeof vaultId==='string'?vaultId:undefined),antwort=await api.tresorUebergabe({aktion:'eingang',vaultId:z.kennung}),items=antwort.items||[];
 const e={imported:0,failed:0,waiting:0,organizer:0,ohneText:0,rest:0,fehlt:0,nachgetragen:0,benannt:0};
 // Ist im Eingang ein Inhaltsverzeichnis unlesbar, gilt das davor: dann kann der letzte Brief fehlen, und „nichts ist offen“ wäre gelogen.
 e.unlesbar=halbesVerzeichnis(antwort,z.kennung);if(e.unlesbar)e.verwaist=await verwaiste(z.kennung);
 const K=await organizerKern().catch(()=>null);
 // Schon übernommen (dauerhafte Quittungen): Prüfsumme → Katalogeinträge, dazu Übergabe + Name für Index-Zeilen ohne Prüfsumme
 const da=new Map(),daNamen=new Set(),nameKey=(bezug,name)=>JSON.stringify([bezug||'',String(name).toLocaleLowerCase('de')]);
 const istDa=(m,hashes)=>{da.set(m.sha256,hashes);daNamen.add(nameKey(m.bezug,m.name));};
 if(items.length)for(const r of await receipts())if(r.kind==='eingang'&&r.stand==='gespeichert'&&r.hashes?.length)istDa(r.vertrag,r.hashes);
 // 1. Verträge prüfen, Indexe zuerst lesen
 const liste=[],indexe=[];
 for(const item of items){try{if(item.fehler)throw Error(t(22));const m=contract(item.vertrag,APP);(K?.istIndex(m)?indexe:liste).push({item,m});}catch{e.failed++;}}
 for(const x of indexe){try{const f=await nativeFile(z,x.item,x.m);x.index=K.indexAuswerten(await f.text());if(!x.index.ok)throw Error(x.index.grund||t(22));}catch{x.index=null;e.failed++;}}
 const indexFuer=m=>{for(const x of indexe)if(x.index&&(m.bezug?x.m.bezug===m.bezug:true)&&K.steckbriefFuer(x.index,m))return x;return null;};
 const bekannteAbsender=()=>(typeof CATALOG!=='undefined'?CATALOG:[]).map(r=>r.absender).filter(Boolean);
 // 2. Der Index kam später als seine Dateien: Angaben nachtragen, nie überschreiben, was du gesetzt hast
 for(const x of indexe)if(x.index)try{
  const spaet=x.index.dateien.map(s=>({s,r:katalogEintrag((da.get(s.sha256)||[])[0])})).filter(({r})=>r&&!r.mail&&!r.organizer);
  const wer=spaet.length?K.absenderAbgleichen(spaet.map(({s})=>s),bekannteAbsender()):[];
  for(let n=0;n<spaet.length;n++){const {s,r}=spaet[n],hiess=r.titel||'',vorher={...r};
   // Scheitert das Speichern bei einem Brief, kommen die übrigen trotzdem dran; er selbst steht wieder wie vorher da, und der Index bleibt liegen.
   try{const v=K.vorlageAus(s,wer[n]),text=typeof textNachtragen==='function'&&textNachtragen(r,v.text);if(K.anwenden(r,v,true)||text){await idbPutDa(r);e.nachgetragen++;if((r.titel||'')!==hiess)e.benannt++;}}
   catch{for(const k of Object.keys(r))if(!(k in vorher))delete r[k];Object.assign(r,vorher);x.nachtragOffen=true;e.failed++;}}
 }catch{x.nachtragOffen=true;e.failed++;}
 if(e.nachgetragen&&typeof sammlungFertig==='function')sammlungFertig(false); // Namen gleich zeigen, nicht erst nach dem letzten Brief
 // 3. Absender gegen die schon bekannten vereinheitlichen (Kern abgleich.js) – über alle Dateien dieser Abholung
 const zuIndex=liste.map(({m})=>{const x=indexFuer(m);return x?K.steckbriefFuer(x.index,m):null;});
 let absender=[];try{if(K)absender=K.absenderAbgleichen(zuIndex.map(s=>s||{}),bekannteAbsender());}catch{absender=[];}
 // 4. Was noch auf seinen Index wartet, bleibt liegen
 const ohne=liste.filter(({m},n)=>!zuIndex[n]&&K?.vomOrganizer(m)).map(({item,m})=>({id:item.entryId,bezug:m.bezug}));
 const W=K?K.wartenFortschreiben(wartenLesen(),ohne):{stand:{},fertig:()=>true};wartenMerken(W.stand);
 const holen=liste.map((x,n)=>({...x,s:zuIndex[n],wer:absender[n]})).filter(({m,s})=>{if(s||!K?.vomOrganizer(m)||W.fertig(m.bezug))return true;e.waiting++;return false;});
 // 5. Eine Datei nach der anderen: lesen, speichern, quittieren
 const offen=[],sammlung={abbruch:false,nr:0,gesamt:holen.length,fertigSortiert:false},abbrechen=()=>{sammlung.abbruch=true;};
 const hole=holen.length?window.PBHolen?.beginnen({gesamt:holen.length,abbrechen}):null;
 const lauf=holen.length?window.PBActivity?.start({vorrang:true,label:()=>hole?hole.text():'',percent:()=>sammlung.nr/holen.length*100,stop:{label:()=>window.PBHolen.wort('anhaltenHolen'),tun:abbrechen}}):null;
 window.addEventListener('pb-import-abbrechen',abbrechen);if(holen.length)window.PBSammelt=true; // Listen zeichnet erst sammlungFertig
 let gezeigt=0;
 try{for(let n=0;n<holen.length;n++){
  if(sammlung.abbruch){e.rest=holen.length-n;for(const x of holen.slice(n))offen.push(x.m);break;}
  const {item,m,s,wer}=holen[n];sammlung.nr=n;if(performance.now()-gezeigt>300){gezeigt=performance.now();lauf?.update({});}
  try{
   const r=await reserve('eingang',z.kennung,m);await active(z.kennung);
   const file=await nativeFile(z,item,m),vorgelesen=s?K.vorlageAus(s,wer):null;sammlung.fertigSortiert=!!K?.vomOrganizer(m)||['familienakte','private-akte'].includes(m.quelle); // Briefe aus einer Akte sind schon getrennt: nicht noch einmal durch „Stapel prüfen“
   const accepted=await signBatch([{file,path:m.name,dirId:null,...(vorgelesen?{vorgelesen}:{})}],{durable:true,sammlung});
   if(accepted?.length!==1||accepted[0].index!==0||accepted[0].sha256!==m.sha256){if(sammlung.abbruch&&!accepted?.length){e.rest=holen.length-n;for(const x of holen.slice(n))offen.push(x.m);break;}throw Error(t(20));}
   await change(r.id,old=>{if(!old||JSON.stringify(old.vertrag)!==JSON.stringify(m))throw Error(t(23));return{...old,hashes:accepted[0].hashes,stand:'gespeichert'};});
   await quittieren(z,item,m);e.imported++;istDa(m,accepted[0].hashes);if(vorgelesen)e.organizer++;
   const eintrag=katalogEintrag(accepted[0].hashes[0]);if(!eintrag?.nachlesen&&ohneLesbarenText(eintrag))e.ohneText++;
  }catch{e.failed++;offen.push(m);}
  hole?.fertig(n+1);
  if((n+1)%ZWISCHENSTAND===0&&n+1<holen.length&&typeof sammlungFertig==='function')sammlungFertig(false);
 }}finally{window.PBSammelt=false;window.removeEventListener('pb-import-abbrechen',abbrechen);lauf?.finish();hole?.ende();if((holen.length||e.nachgetragen)&&typeof sammlungFertig==='function')sammlungFertig();}
 // 6. Index erst quittieren, wenn alle seine Dateien übernommen sind (sonst bleibt er für die nächste Abholung liegen)
 for(const x of indexe){if(!x.index||x.nachtragOffen)continue;try{
  const fehlt=K.fehlende(x.index,(sha,name)=>sha?da.has(sha)||(typeof HASHSET!=='undefined'&&HASHSET.has(sha)):daNamen.has(nameKey(x.m.bezug,name)));
  if(fehlt.length||offen.some(m=>(!m.bezug||m.bezug===x.m.bezug)&&K.steckbriefFuer(x.index,m))){if(!offen.length)e.fehlt+=fehlt.length;continue;}
  const r=await reserve('eingang',z.kennung,x.m);await quittieren(z,x.item,x.m);
  await change(r.id,old=>{if(!old)throw Error(t(23));return{...old,stand:'gespeichert'};});
 }catch{e.failed++;}}
 // Ehrlich sagen, wo nachgesehen wurde: zwei Tresore auf einer Karte sahen sonst beide „leer“ aus.
 const anderer=einmal&&z.kennung===einmal.kennung,ort=z.ort||z.pfad||z.ordner||'';
 if(holen.length&&(anderer||holen.length>=GROSS)){e.karte=true;await schlussmeldung(e,z.kennung,holen.length,ort).catch(()=>{});}
 if(!anderer)leer=!items.length;
 if(!items.length)note=[...(e.unlesbar?zusatz(e):[einmalWort(!anderer&&z.fachDa===false?'keinFach':'nichts')]),einmalWort(anderer?'einmalOrt':'ort',{o:ort})].join(' ');
 else note=(anderer?einmalWort('fertig',{o:ort})+' ':'')+[...(!holen.length&&e.benannt&&!e.failed?[]:[t(25).replace('{n}',String(e.imported)).replace('{f}',String(e.failed))]),...zusatz(e)].join(' ');
 return e;
}
/* Ruhige Frage oder Erklärung mit zwei Knöpfen; Ergebnis true = der erste. */
function einmalFenster(titel,texte,ja){
 return new Promise(resolve=>{const d=make('dialog');d.className='live-dialog';d.dataset.proEinmal='';d.append(make('h2',titel),...texte.map(x=>make('p',x)));let gut=false;
  const b=make('button',ja),a=make('button',einmalWort('abbrechen'));b.type=a.type='button';b.className='primary';b.dataset.einmal='ja';a.dataset.einmal='nein';b.onclick=()=>{gut=true;d.close();};a.onclick=()=>d.close();
  d.append(b,a);document.body.append(d);d.addEventListener('close',()=>{d.remove();resolve(gut);},{once:true});d.showModal();});
}
async function einmalHolen(){
 while(true){
  let x;try{x=await api.tresorEinmal(options());}catch(error){x={grund:'fehler'};}
  if(!x||x.abgebrochen)return;
  if(x.grund){const s=einmalWort(['KEINER','DARIN','DERSELBE','MEHRERE'].includes(x.grund)?x.grund:'fehler',{o:x.ordner||'',l:(x.namen||[]).join(', ')});
   if(await einmalFenster(einmalWort('knopf'),[s,einmalWort('satz')],einmalWort('nochmal')))continue;return;}
  try{
   if(abholung)await abholung.catch(()=>{});   // läuft gerade das eigene Holen, erst das zu Ende
   einmal=x;
   const briefe=Number.isInteger(x.briefe)?x.briefe:x.anzahl; // ohne das Inhaltsverzeichnis
   if(!x.anzahl){const unlesbar=halbesVerzeichnis(x,x.kennung);note=[...(unlesbar?zusatz({unlesbar,verwaist:await verwaiste(x.kennung)}):[einmalWort('nichts')]),einmalWort('einmalOrt',{o:x.ort})].join(' ');return;}
   if(await einmalFenster(briefe===0?einmalWort('namen'):briefe===1?einmalWort('gefunden1'):einmalWort('gefunden',{n:String(briefe)}),[einmalWort('in',{o:x.ort})],einmalWort(briefe===0?'nachtragen':'holen')))await receive(x.kennung);
  }finally{einmal=null;await api.tresorEinmal({aktion:'schliessen'}).catch(()=>{});}
  return;
 }
}
/* Kurze Sätze zum Ergebnis (Kasten und Meldung). Ein Satz je Sachverhalt, nur wenn er zutrifft. */
const EINGANG={
 de:{verwaist1:'1 Datei liegt dort, steht aber nicht im Verzeichnis. Bitte in der anderen App noch einmal weitergeben.',verwaist:'{n} Dateien liegen dort, stehen aber nicht im Verzeichnis. Bitte in der anderen App noch einmal weitergeben.',unlesbar:'Ein Inhaltsverzeichnis in diesem Tresor war unlesbar, benutzt wurde das davor: Der zuletzt abgelegte Brief kann fehlen. Bitte dort noch einmal weitergeben.',benannt1:'1 Brief hat nachträglich seinen Namen bekommen.',benannt:'{n} Briefe haben nachträglich ihren Namen bekommen.',ohneName1:'1 geholter Brief heißt noch wie seine Datei. Den Namen bekommt er beim nächsten Holen, wenn die Familienakte ihn mitschickt; du kannst ihn auch am Stift benennen.',ohneName:'{n} geholte Briefe heißen noch wie ihre Datei. Die Namen bekommen sie beim nächsten Holen, wenn die Familienakte sie mitschickt; du kannst sie auch am Stift benennen.',warten:'{n} warten auf das Inhaltsverzeichnis des Organizers.',ohneText1:'1 Datei ohne lesbaren Text.',ohneText:'{n} Dateien ohne lesbaren Text.',rest:'Abgebrochen, {n} liegen noch im Eingang.',fehlt:'{n} angekündigte Dateien fehlen noch.'},
 en:{verwaist1:'1 file is there but not listed. Please pass it on once more in the other app.',verwaist:'{n} files are there but not listed. Please pass them on once more in the other app.',unlesbar:'A table of contents in this vault was unreadable, the previous one was used: the last letter put in may be missing. Please pass it on there once more.',benannt1:'1 letter got its name afterwards.',benannt:'{n} letters got their names afterwards.',ohneName1:'1 fetched letter still has its file name. It gets its name with the next fetch if Familienakte sends it; you can also name it with the pencil.',ohneName:'{n} fetched letters still have their file names. They get their names with the next fetch if Familienakte sends them; you can also name them with the pencil.',warten:'{n} waiting for the organizer\'s index.',ohneText1:'1 file without readable text.',ohneText:'{n} files without readable text.',rest:'Cancelled, {n} still in the inbox.',fehlt:'{n} announced files are still missing.'},
 ru:{verwaist1:'Там лежит 1 файл, которого нет в оглавлении. Передайте его ещё раз в другом приложении.',verwaist:'Там лежат файлы, которых нет в оглавлении: {n}. Передайте их ещё раз в другом приложении.',unlesbar:'Одно оглавление в этом сейфе не читалось, использовано предыдущее: последнего письма может не хватать. Передайте его там ещё раз.',benannt1:'1 письмо получило название.',benannt:'Писем получили названия: {n}.',ohneName1:'1 письмо пока называется как файл. Название появится при следующем получении, если Familienakte его передаст; можно назвать и вручную.',ohneName:'Писем с именем файла: {n}. Названия появятся при следующем получении, если Familienakte их передаст; можно назвать и вручную.',warten:'Ожидают оглавление органайзера: {n}.',ohneText1:'1 файл без читаемого текста.',ohneText:'Файлов без читаемого текста: {n}.',rest:'Отменено, во входящих осталось: {n}.',fehlt:'Ещё не поступило объявленных файлов: {n}.'},
 pl:{verwaist1:'Leży tam 1 plik, którego nie ma w spisie. Przekaż go jeszcze raz w drugiej aplikacji.',verwaist:'Leżą tam pliki, których nie ma w spisie: {n}. Przekaż je jeszcze raz w drugiej aplikacji.',unlesbar:'Spis treści w tym sejfie był nieczytelny, użyto poprzedniego: ostatniego listu może brakować. Przekaż go tam jeszcze raz.',benannt1:'1 list otrzymał nazwę.',benannt:'Listy, które otrzymały nazwę: {n}.',ohneName1:'1 pobrany list nazywa się jeszcze jak plik. Otrzyma nazwę przy następnym pobraniu, jeśli Familienakte ją przekaże; możesz go też nazwać ołówkiem.',ohneName:'Pobrane listy z nazwą pliku: {n}. Otrzymają nazwy przy następnym pobraniu, jeśli Familienakte je przekaże; możesz je też nazwać ołówkiem.',warten:'Czeka na spis organizera: {n}.',ohneText1:'1 plik bez czytelnego tekstu.',ohneText:'Pliki bez czytelnego tekstu: {n}.',rest:'Anulowano, w skrzynce pozostało: {n}.',fehlt:'Brakuje jeszcze zapowiedzianych plików: {n}.'}
};
const et=(k,n)=>(EINGANG[document.documentElement.lang]||EINGANG.de)[k].replace('{n}',String(n));
/* Ab so vielen Dateien (und immer nach „Briefe aus der Familienakte holen“) bleibt eine Schlussmeldung stehen (native-holen.js); darunter
   genügt der kurze Hinweis. Insgesamt und Doppelte kommen aus den dauerhaften Quittungen, nicht aus diesem einen Lauf. */
const GROSS=5;
/** Geholte Briefe aus einer Akte oder vom Organizer, die noch wie ihre Datei heißen (nicht von dir so gelassen). */
function ohneNamen(alle){
 const da=new Set(alle.filter(r=>r.kind==='eingang'&&r.stand==='gespeichert'&&(['familienakte','private-akte'].includes(r.vertrag.quelle)||String(r.vertrag.bezug||'').startsWith('organizer-'))).map(r=>r.vertrag.sha256));
 return da.size&&typeof CATALOG!=='undefined'?CATALOG.filter(r=>da.has(r.hash)&&!r.mail&&!r.titel&&!r.titelVonHand&&!r.organizer).length:0;
}
async function schlussmeldung(e,vaultId,gesamt,ort){
 const alle=(await receipts()).filter(r=>r.kind==='eingang'&&r.vaultId===vaultId&&r.stand==='gespeichert'&&r.hashes?.length);
 window.PBHolen?.fertigMelden({geholt:e.imported,gesamt,offen:e.failed+e.rest+e.waiting,insgesamt:alle.length,doppelt:alle.length-new Set(alle.map(r=>r.vertrag.sha256)).size,ort,zusatz:zusatz({...e,rest:0})});
}
const zusatz=e=>[e.unlesbar&&et('unlesbar'),e.verwaist&&et(e.verwaist===1?'verwaist1':'verwaist',e.verwaist),e.benannt&&et(e.benannt===1?'benannt1':'benannt',e.benannt),e.waiting&&et('warten',e.waiting),e.ohneText&&et(e.ohneText===1?'ohneText1':'ohneText',e.ohneText),e.rest&&et('rest',e.rest),e.fehlt&&et('fehlt',e.fehlt)].filter(Boolean);
/* Automatisch abholen (Klaus 21.12.2026 über HS5): beim Öffnen der App, beim Zurückholen und nach dem Entsperren – nur wenn der Pro-Tresor
   offen ist und etwas im Eingang liegt; still, außer es wurde etwas übernommen. Der Knopf „Eingang prüfen und übernehmen“ bleibt. */
let autoLaeuft=false,autoZuletzt=0;
async function autoAbholen(grund){
 if(autoLaeuft||busy||abholung||typeof db==='undefined'||!db||Date.now()-autoZuletzt<20000)return null;autoLaeuft=true;autoZuletzt=Date.now();
 try{const z=await api.tresorZustand({});if(!z?.offen||!z.uebergaben)return null;
  const items=(await api.tresorUebergabe({aktion:'eingang',vaultId:z.kennung})).items||[];if(!items.length)return null;
  busy=true;const r=await receive();
  if(r.imported){const eins=r.imported===1,satz=(({de:eins?'1 Datei aus dem Pro-Tresor übernommen (Explorer › Dateien).':'{n} Dateien aus dem Pro-Tresor übernommen (Explorer › Dateien).',en:eins?'1 file taken over from the Pro vault (Explorer › Files).':'{n} files taken over from the Pro vault (Explorer › Files).',ru:'Принято файлов из Pro-сейфа: {n}.',pl:'Przejęto plików z sejfu Pro: {n}.'})[document.documentElement.lang]||'{n} Dateien aus dem Pro-Tresor übernommen.').replace('{n}',String(r.imported))+zusatz({...r,waiting:0,fehlt:0}).map(x=>' '+x).join('');
   try{!r.karte&&typeof toast==='function'?toast(satz):null;}catch{}window.dispatchEvent(new CustomEvent('pb-organizer-eingang',{detail:{...r,grund}}));}
  return r;
 }catch{return null;}finally{busy=false;autoLaeuft=false;void render().catch(()=>{});}
}
/* wahl.bezug: Kennung der Übergabe, zu der diese Datei gehört (Begleitdatei → Mail). wahl.einmal: was schon weitergegeben ist,
   wird nicht noch einmal geschickt (Ergebnis mit schon:true). wahl.vorher: läuft vor dem Weitergeben; false → nichts geht hinaus. */
async function send(file,recordHash,target,wahl={}){
 const z=await active();if(!file||!file.size||file.size>MAX||!['familienakte','workflow-pdf-pro','bookledgerpro'].includes(target))throw Error(t(21));
 const pdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name),image=/^image\//.test(file.type);
 if(target==='workflow-pdf-pro'&&!pdf&&!image||target==='bookledgerpro'&&!pdf&&!image&&!/\.eml$/i.test(file.name))throw Error(t(21));
 const sha=await hash(await file.arrayBuffer()),history=(await receipts()).filter(r=>r.kind==='eingang'&&r.vaultId===z.kennung&&r.hashes?.includes(recordHash)).sort((a,b)=>b.date-a.date);
 const bezug=wahl.bezug||history[0]?.vertrag.id,dokumentId=recordHash||sha;
 const id='pb-'+await textHash([z.kennung,dokumentId,target,file.name,file.type,sha,bezug||'']);
 const m=contract({vertrag:'familienakte-uebergabe/1',id,quelle:APP,ziel:target,dokumentId,name:file.name,mime:file.type,groesse:file.size,sha256:sha,...(bezug?{bezug}:{})},target);
 if(wahl.einmal){const alt=(await receipts()).find(x=>x.kind==='ausgang'&&x.vaultId===z.kennung&&x.vertrag.id===m.id);if(alt?.entryId&&alt.stand!=='offen')return{...alt,schon:true};}
 if(wahl.vorher&&!(await wahl.vorher()))return{ungeprueft:true};
 const r=await reserve('ausgang',z.kennung,m);
 await PBOriginals.storeItem({file,path:file.name,dirId:null});return deliver(r);
}
async function deliver(r){
 const m=contract(r.vertrag,r.vertrag.ziel);await PBOriginals.verifyStored(m.sha256,m.groesse);await active(r.vaultId);
 const result=await api.tresorUebergabe({aktion:'senden',vaultId:r.vaultId,vertrag:m});
 if(!/^[A-Za-z0-9_.-]{1,160}$/.test(result?.id||'')||['.','..'].includes(result.id)||result.sha256!==m.sha256||result.groesse!==m.groesse||result.name!==m.name||result.art!==m.mime||result.schreiber!==APP)throw Error(t(22));
 return change(r.id,old=>{if(!old||JSON.stringify(old.vertrag)!==JSON.stringify(m)||old.vaultId!==r.vaultId)throw Error(t(23));return{...old,entryId:result.id,stand:old.stand==='im-eingang'?'im-eingang':'weitergegeben'};});
}
async function confirm(){const z=await active();for(const r of await receipts()){
 if(r.kind!=='ausgang'||r.vaultId!==z.kennung||!r.entryId||r.stand==='im-eingang')continue;
 const result=await api.tresorUebergabe({aktion:'stand',vaultId:z.kennung,ziel:r.vertrag.ziel,entryId:r.entryId});
 if(result?.bestaetigt===true)await change(r.id,old=>{if(old?.entryId!==r.entryId)throw Error(t(23));return{...old,stand:'im-eingang'};});
}}
const grund=error=>window.PBTresorBefund?.fehler(error)??String(error?.message||'');
async function work(fn){if(busy)return;busy=true;try{await render();await fn();}catch(error){note=t(20)+' '+grund(error);}finally{busy=false;await render().catch(()=>{});}}
function button(host,label,fn){const b=make('button',label);b.type='button';b.disabled=busy;b.onclick=()=>void work(fn);host.append(b);return b;}
async function render(){
 const generation=++renderGeneration,host=document.querySelector('#vaultPlace');if(!host||typeof db==='undefined'||!db)return;
 let z,own={},all;try{z=await api.tresorZustand({});if(z.offen)own=await api.state();all=await receipts();}catch{z={};all=[];note=t(20);}
 if(generation!==renderGeneration)return;
 // Entsperrt (gleich auf welchem Weg): einmal automatisch abholen.
 if(z.offen&&warOffen===false)setTimeout(()=>void autoAbholen('entsperrt'),0);warOffen=!!z.offen;
 if(!panel){panel=make('section');panel.id='pro-verbund';panel.className='note';host.append(panel);}
 // Klaus 15.11.2026 (Punkt B): eine Reihe – Zustand, Knöpfe, seltene Knöpfe hinter „Mehr“, die Erklärung hinter dem i.
 // Klaus 03.12.2026: kein Kasten im Kasten – Überschrift mit ⓘ (Kreis) rechts, die Erklärung klappt darunter auf.
 const kopf=make('div');kopf.className='pv-kopf';const titel=make('h4',t(0));kopf.append(titel);panel.replaceChildren(kopf);
 const status=make('span',z.erreichbar===false?t(9)+(z.ordner||''):z.offen?t(7)+(z.ort||z.ordner||''):z.gewaehlt?t(8)+(z.ort||z.ordner||''):t(6));status.setAttribute('role','status');status.className='pv-zustand';
 const zeile=make('div');zeile.className='pv-zeile';const row=make('div');row.className='btnrow';zeile.append(status,row);
 const mehr=make('details');mehr.className='pv-mehr';const mehrKopf=make('summary',({de:'Mehr',en:'More',ru:'Ещё',pl:'Więcej'})[document.documentElement.lang]||'Mehr');const mehrRow=make('div');mehrRow.className='btnrow';mehr.append(mehrKopf,mehrRow);
 const infoText=make('p',t(1)+(window.PBOrdnerHinweis?' '+PBOrdnerHinweis.hinweis():''));infoText.className='pv-info-text';infoText.hidden=!infoOffen;
 const info=make('button');info.type='button';info.className='pb-help-toggle pv-info';info.setAttribute('aria-expanded',String(infoOffen));info.setAttribute('aria-label',t(0)+': '+(({de:'Erklärung',en:'Explanation',ru:'Пояснение',pl:'Wyjaśnienie'})[document.documentElement.lang]||'Erklärung'));
 info.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-10v.01"/></svg>';
 info.onclick=()=>{infoOffen=infoText.hidden;infoText.hidden=!infoOffen;info.setAttribute('aria-expanded',String(infoOffen));};
 kopf.append(info);panel.append(infoText);
 const connect=async other=>{
  // Gemeinsamer Tresor-Plan (Klaus 2026-11-03): falsch gewählter Ordner → klare Meldung statt Code.
  try{const r=await api.tresorEinziehen({...options(),nurVerbinden:true,...(other?{neuWaehlen:true}:{})});if(!r?.abgebrochen)note='';}
  catch(error){const text=window.PBOrdnerHinweis?.meldung(String(error?.code||error?.message||''));if(!text)throw error;note=text;}
 };
 // Ein Schritt (Klaus 2026-11-04): ohne verbundenen Tresor zuerst „nur Speicher wählen“; der alte Weg bleibt daneben.
 if(!z.gewaehlt&&typeof api.tresorEinrichten==='function'){
  const b=button(row,ein('knopf'),async()=>{
   try{const r=await api.tresorEinrichten(options());if(r?.abgebrochen)return;note=ein('fertig')+(r?.pfad||r?.ordner||r?.hauptordner||'');await window.PBTresorordner?.aktualisieren(true);await window.PBVault?.refresh?.();}
   catch(error){const code=String(error?.code||error?.message||'');const text=(EIN[document.documentElement.lang]||EIN.de)[code]||window.PBOrdnerHinweis?.meldung(code);if(!text)throw error;note=text;}
  });
  b.className='primary';b.dataset.tresorEinrichten='';b.title=ein('info');
 }
 if(!z.offen)button(row,z.gewaehlt?t(4):t(2),()=>connect(false));
 if(z.gewaehlt)button(row,t(3),()=>connect(true));
 if(z.offen){button(row,t(5),()=>api.tresorSperren({}));button(row,t(10),receive);button(mehrRow,t(11),confirm);
 if(own.unlocked&&z.pruefung==='PASST'&&!z.eingezogen)button(mehrRow,t(26),async()=>{await api.tresorEinziehen(options());await window.PBTresorordner?.aktualisieren(true);});}
 const einmalDa=typeof api.tresorEinmal==='function'&&!window.PBAkte?.imRahmen?.(),   // im Rahmen einer Akte holt die Akte selbst
 einmalOben=einmalDa&&(leer||!z.gewaehlt||z.fachDa===false||z.erreichbar===false);
 if(einmalDa&&!einmalOben)button(mehrRow,einmalWort('mehr'),einmalHolen).dataset.proEinmalMehr='';
 if(z.offen&&window.PBTresorBefund){const b=make('button',window.PBTresorBefund.wort('suchen'));b.type='button';b.dataset.tresorBefund='oeffnen';b.onclick=()=>window.PBTresorBefund.oeffnen();mehrRow.append(b);}
 if(mehrRow.childElementCount)row.append(mehr);panel.append(zeile);if(z.offen)window.PBTresorBefund?.zeile(panel);
 const ohneName=ohneNamen(all);if(ohneName){const p=make('p',et(ohneName===1?'ohneName1':'ohneName',ohneName));p.className='hint';p.dataset.proOhneName='';panel.append(p);}
 const notice=make('p',note);notice.className='pv-meldung';notice.setAttribute('role','status');panel.append(notice);
 if(einmalOben){const block=make('div');block.className='pv-einmal';const b=button(block,einmalWort('knopf'),einmalHolen);b.dataset.proEinmalKnopf='';if(leer||z.fachDa===false)b.className='primary';block.append(make('p',einmalWort('satz')));panel.append(block);}
 const out=all.filter(r=>r.kind==='ausgang'&&r.vaultId===z.kennung);
 // Generalprüfung 16.11.2026: die Begleitdatei der Vorsortierung („familienakte-uebergabe.json“) ist Technik und steht nicht
 // mehr als eigene Zeile da. Sie gehört zu ihrer Mail („mit Vorsortierung“); „Erneut weitergeben“ der Mail schickt beide.
 // Eine Begleitdatei ohne ihre Mail in dieser Liste bleibt als eigene Zeile stehen, damit nichts unerreichbar wird.
 const BNAME=window.PBFamilienakteBegleitung?.NAME||'familienakte-uebergabe.json',mit=new Map();
 for(const r of out)if(r.vertrag.name===BNAME&&r.vertrag.bezug&&out.some(x=>x!==r&&x.vertrag.id===r.vertrag.bezug&&x.vertrag.ziel===r.vertrag.ziel))mit.set(r.vertrag.bezug,[...(mit.get(r.vertrag.bezug)||[]),r]);
 const eigen=new Set([...mit.values()].flat());
 if(out.length){panel.append(make('h5',t(27)));const list=make('ul');for(const r of out){
  if(eigen.has(r))continue;
  const dazu=mit.get(r.vertrag.id)||[],fehlt=[r,...dazu].filter(x=>x.stand!=='im-eingang');
  const li=make('li',r.vertrag.name+(dazu.length?' ('+mt('mitVorsortierung')+')':'')+' → '+names[r.vertrag.ziel]+': '+t(r.stand==='im-eingang'?14:r.stand==='weitergegeben'?13:12));li.style.overflowWrap='anywhere';
  if(dazu.length)li.dataset.proMitSortierung=String(dazu.length);
  if(z.offen&&fehlt.length)button(li,more(1),async()=>{for(const x of fehlt)await deliver(x);});
  list.append(li);}panel.append(list);}
}
function choose(entry){
 const dialog=make('dialog');dialog.className='live-dialog';dialog.append(make('h2',t(16)),make('p',t(28)+(entry.titel||entry.name)));
 const label=make('label',t(17)),select=make('select');for(const id of ['familienakte','workflow-pdf-pro','bookledgerpro']){const option=make('option',names[id]);option.value=id;select.append(option);}label.append(select);dialog.append(label);
 const status=make('p');status.setAttribute('role','status');dialog.append(status);
 const go=make('button',t(18)),cancel=make('button',t(19));go.type=cancel.type='button';dialog.append(go,cancel);cancel.onclick=()=>dialog.close();
 let sending=false;dialog.addEventListener('cancel',event=>{if(sending)event.preventDefault();});
 go.onclick=async()=>{if(sending)return;const target=select.value;sending=true;go.disabled=select.disabled=cancel.disabled=true;try{let file=entry.file;if(!(file instanceof File)){const stored=await PBOriginals.verifyStored(file.pbOriginalHash,file.size);file=new File([stored],file.name,{type:file.type});}
  if(target==='familienakte'){const eml=await mailEml(entry.recordHash);if(eml)file=eml;}
  if(entry.teilen&&!/\.eml$/i.test(file.name))file=new File([file],entry.teilen,{type:file.type});   // lesbarer Name, Inhalt unverändert
  await send(file,entry.recordHash,target);status.textContent=t(13);cancel.textContent=more(0);await render();}
 catch(error){status.textContent=t(20)+' '+grund(error);}finally{sending=false;go.disabled=select.disabled=cancel.disabled=false;}};
 document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
}
/* Ein katalogisierter Mail-Eintrag zeigt im Datei-Fenster nur seinen Text (.txt). Für die Familienakte wird, wo es geht,
   die echte .eml mit Anhängen genommen: zuerst vom Anbieter über die App, sonst die eingelesene .eml-Datei. */
async function mailEml(hash){
 const r=hash&&typeof CATALOG!=='undefined'?CATALOG.find(x=>x.hash===hash):null;if(!r||r.mailBody==null)return null;
 const name=emlDatei(r.name),ref=r.mailRemote,device=window.PBMailDevice;
 if(ref&&device?.original&&(!ref.base||ref.base===device.base)){try{const o=await device.original({account:ref.account,folder:ref.folder,validity:ref.validity,uid:ref.uid});if(o?.sourceBase64)return new File([ausB64(o.sourceBase64)],name,{type:'message/rfc822'});}catch{/* weiter mit der Ablage */}}
 const src=r.localSource;
 if(src?.originalHash&&/\.eml$/i.test(src.name||'')){try{const f=await PBOriginals.verifyStored(src.originalHash);return new File([f],name,{type:'message/rfc822'});}catch{/* weiter */}}
 // Nur bei eingelesenen Dateien ist getRaw die ganze Quelle (bei Anbieter-Mails im Ordnermodus nur Kopf und Text).
 if(!ref&&window.PBMail?.getRaw){try{const raw=await PBMail.getRaw(hash);if(raw)return new File([raw],name,{type:'message/rfc822'});}catch{/* .txt wie bisher */}}
 return null;
}
/* liste: true = Mail-Liste (ohne „Normal teilen“); 'unerreichbar' = Ordner gewählt, aber gerade nicht da (Generalprüfung
   16.11.2026: vorher hieß es „Kein Pro-Tresor verbunden“ und Androids Teilen-Liste ging sofort auf). Jetzt der richtige Satz,
   und nichts geht ohne eigene Wahl hinaus. */
function frageGesperrt(liste=false){
 const weg=liste==='unerreichbar';
 return new Promise(resolve=>{const dialog=make('dialog');dialog.className='live-dialog';dialog.dataset.mailFamilienakteFrage=weg?'unerreichbar':'';dialog.append(make('h2',mt('titel')),make('p',mt(weg?'unerreichbarFrage':liste?'gesperrtListe':'gesperrt')));let wahl=null;
  for(const [key,value] of [...(weg?[]:[['entsperren','entsperren']]),...(liste===true?[]:[['teilen','teilen']]),['abbrechen',null]]){const b=make('button',mt(key));b.type='button';b.dataset.wahl=value||'';if(value==='entsperren')b.className='primary';b.onclick=()=>{wahl=value;dialog.close();};dialog.append(b);}
  document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();resolve(wahl);},{once:true});dialog.showModal();});
}
/* Für die Mail-Liste (Klaus 16.11.2026): gibt es einen Pro-Tresor für Übergaben, und ist er offen? */
async function familienakteTresor(){
 try{const z=await api.tresorZustand({});return{vorhanden:Boolean(z?.gewaehlt&&z.uebergaben),offen:Boolean(z?.offen&&z.kennung&&z.uebergaben)};}catch{return{vorhanden:false,offen:false};}
}
/* Vor mehreren Mails einmal fragen, nicht je Mail. true = der Tresor ist offen. */
async function familienakteOeffnen(){
 let z=null;try{z=await api.tresorZustand({});}catch{return false;}
 if(z?.offen&&z.kennung&&z.uebergaben)return true;
 if(!(z?.gewaehlt&&z.uebergaben))return false;
 if(z.erreichbar===false){alert(mt('unerreichbar'));return false;}
 if(await frageGesperrt(true)!=='entsperren')return false;
 try{const r=await api.tresorEinziehen({...options(),nurVerbinden:true});return Boolean(r&&!r.abgebrochen&&r.offen);}catch(error){alert(t(20)+' '+grund(error));return false;}
}
/* Vorsortierung (Klaus 16.11.2026): nach der Mail geht als zweite Übergabe die Begleitdatei „familienakte-uebergabe.json“ ins
   selbe Fach – ein Eintrag mit Name und Prüfsumme der .eml und der Einordnung des Sortier-Kerns; „bezug“ trägt die Kennung der
   Mail-Übergabe. Ohne Einordnung keine Begleitdatei. Ergebnis: 'ja' oder 'keine'; ein Fehler wird geworfen. */
function mailEintrag(rec,meta,bytes){
 let r=rec;
 if(!r){
  let kopf=meta.mail;
  if(!kopf&&window.PBMail?.parseEml){try{const m=PBMail.parseEml(new TextDecoder().decode(bytes.subarray(0,262144)));kopf={from:m.from,subject:m.subject,date:m.date,text:m.body};}catch{/* ohne Kopf keine Einordnung */}}
  if(!kopf)return null;
  const text=String(kopf.text||'').slice(0,24000);
  r={name:String(kopf.subject||meta.name||'mail'),ext:'eml',type:'message/rfc822',size:bytes.length,date:new Date(kopf.date||0).getTime()||0,
   mail:{from:String(kopf.from||''),to:'',subject:String(kopf.subject||''),date:kopf.date||''},snippet:text.slice(0,600),mailBody:text};
 }
 if(r.kern&&!r.kern.fehler)return r;
 try{return window.PBSortierkern?.felder?{...r,kern:PBSortierkern.felder(r,null)}:r.eigeneKategorie?r:null;}catch{return r.eigeneKategorie?r:null;}
}
async function begleitung(mail,rec,meta,bytes){
 const B=window.PBFamilienakteBegleitung,m=mail.vertrag;if(!B)return'keine';
 const r=mailEintrag(rec,meta,bytes);if(!r)return'keine';
 const e=B.eintrag(r,m.name,m.sha256);if(!(e.lebensbereich||e.dokumentart||e.hinweis))return'keine';
 const alt=(await receipts()).find(x=>x.kind==='ausgang'&&x.vaultId===mail.vaultId&&x.vertrag.ziel==='familienakte'&&x.vertrag.name===B.NAME&&x.vertrag.bezug===m.id);
 if(alt){if(alt.entryId&&alt.stand!=='offen')return'ja';try{await deliver(alt);return'ja';}catch{/* neu bauen */}}
 const b=B.begleitdatei([{r,name:m.name,sha256:m.sha256}]);if(!b)return'keine';
 await send(new File([b.text],b.name,{type:'application/json'}),null,'familienakte',{bezug:m.id});return'ja';
}
/* meta.still (Mail-Liste): keine Meldungen und keine Fragen; der Tresor muss offen sein. Ergebnis dann in „ergebnis“:
   'uebergeben' (mit begleit 'ja'|'nein'|'keine'), 'schon' (früher übergeben, nichts geschickt) oder 'fehler' (mit grund).
   meta.pruefen läuft nur für Mails, die wirklich hinausgehen sollen; false → nichts geht hinaus. */
async function mailAnFamilienakte(args,meta={}){
 const device=window.PBMailDevice,name=emlDatei(meta.name),teilen=()=>device.openOriginal({...args,name}),still=meta.still===true;
 let z=null;try{z=await api.tresorZustand({});}catch{/* ohne Tresor: teilen */}
 if(!(z?.offen&&z.kennung&&z.uebergaben)){
  if(still)return{ergebnis:'fehler',grund:'gesperrt'};
  if(z?.gewaehlt&&z.uebergaben&&z.erreichbar!==false){
   const wahl=await frageGesperrt();if(wahl==='teilen')return teilen();if(wahl!=='entsperren')return{abgebrochen:true};
   try{const r=await api.tresorEinziehen({...options(),nurVerbinden:true});if(r?.abgebrochen||!r?.offen)return{abgebrochen:true};}catch(error){alert(t(20)+' '+grund(error));return{fehler:true};}
  }else if(z?.gewaehlt&&z.uebergaben&&z.erreichbar===false){
   // Tresor gewählt, Ordner gerade nicht erreichbar: erst fragen, wie in der Mail-Liste gesagt.
   return await frageGesperrt('unerreichbar')==='teilen'?teilen():{abgebrochen:true};
  }else{alert(mt('ohne'));return teilen();}
 }
 let geladen=false;
 try{
  let base64=typeof meta.sourceBase64==='string'?meta.sourceBase64:'';
  if(!base64)base64=(await device.original(args))?.sourceBase64||'';
  const bytes=ausB64(base64);if(!bytes.length)throw Error(t(21));
  geladen=true;
  if(bytes.length>MAX){if(!still)alert(mt('gross'));return{zuGross:true,ergebnis:'fehler',grund:'zuGross'};}
  const rec=typeof CATALOG!=='undefined'?CATALOG.find(r=>r.mailRemote&&r.mailRemote.account===args.account&&r.mailRemote.folder===args.folder&&String(r.mailRemote.validity)===String(args.validity)&&r.mailRemote.uid===args.uid):null;
  const result=await send(new File([bytes],name,{type:'message/rfc822'}),rec?.hash||null,'familienakte',still?{einmal:true,vorher:meta.pruefen}:{});
  if(result.ungeprueft)return{ergebnis:'fehler',grund:'ungeprueft'};
  if(result.schon)return{...result,ergebnis:'schon'};
  // Scheitert nur die Begleitdatei, gilt die Mail trotzdem als übergeben – und das wird gesagt.
  let begleit='keine';try{begleit=await begleitung(result,rec,meta,bytes);}catch{begleit='nein';}
  if(!still)alert(begleit==='nein'?mt('ohneSortierung'):mt('gesendet')+(begleit==='ja'?' '+mt('mitSortierung'):''));
  void render();return{...result,ergebnis:'uebergeben',begleit};
 }catch(error){const code=String(error?.message||''),gross=/MESSAGE_TOO_LARGE/.test(code);if(!still)alert(gross?mt('gross'):t(20)+' '+grund(error));return{fehler:true,ergebnis:'fehler',grund:gross?'zuGross':geladen?'fehler':'laden',meldung:code};}
}
function viewer(host,entry){let b=host.querySelector('[data-pro-transfer]');if(!b){b=make('button');b.type='button';b.dataset.proTransfer='';host.append(b);}b.textContent=t(15);b.hidden=!entry;b.onclick=()=>entry&&choose(entry);}
// Backup contains only bounded receipts, never a vault key or original bytes. Merge all-or-nothing;
// an existing local receipt is authoritative and a conflicting identity aborts restoration.
async function restore(rows){
 if(!Array.isArray(rows))throw Error(t(22));const checked=[];
 for(const r of rows){
  if(!r||!['eingang','ausgang'].includes(r.kind)||!/^[-A-Za-z0-9]{1,160}$/.test(r.vaultId||'')||!Number.isSafeInteger(r.date)||r.date<0)throw Error(t(22));
  const m=contract(r.vertrag,r.kind==='eingang'?APP:r.vertrag?.ziel);
  if(r.kind==='ausgang'&&(m.quelle!==APP||m.ziel===APP))throw Error(t(22));
  const expected=r.kind+'-'+await textHash([r.vaultId,m.quelle,m.id]);
  if(r.id!==expected||!(r.kind==='eingang'?['offen','gespeichert']:['offen','weitergegeben','im-eingang']).includes(r.stand)||
   r.entryId!==undefined&&(!/^[A-Za-z0-9_.-]{1,160}$/.test(r.entryId)||['.','..'].includes(r.entryId))||
   r.hashes!==undefined&&(!Array.isArray(r.hashes)||r.hashes.length>10000||r.hashes.some(h=>!/^[a-f0-9]{64}$/.test(h))))throw Error(t(22));
  checked.push({id:expected,kind:r.kind,vaultId:r.vaultId,vertrag:m,stand:r.stand,date:r.date,...(r.hashes?{hashes:r.hashes}:{}),...(r.entryId?{entryId:r.entryId}:{})});
 }
 const database=db;await new Promise((resolve,reject)=>{
  const tx=database.transaction('proUebergaben','readwrite'),store=tx.objectStore('proUebergaben');let error;
  tx.oncomplete=resolve;tx.onabort=()=>reject(error||tx.error||Error(t(20)));tx.onerror=()=>{};
  for(const r of checked)store.get(r.id).onsuccess=e=>{try{
   const old=e.target.result;if(db!==database||old&&(JSON.stringify(old.vertrag)!==JSON.stringify(r.vertrag)||old.vaultId!==r.vaultId))throw Error(t(23));
   if(!old)store.add(r);
  }catch(e){error=e;tx.abort();}};
 });
 window.dispatchEvent(new Event('pb-pro-receipts'));
}
/* Für „Dateien ohne Eintrag suchen“ (native-tresor-befund.js): was diese App selbst weitergegeben hat, und denselben Auftrag noch einmal. */
const ausgang=async kennung=>(await receipts()).filter(r=>r.kind==='ausgang'&&r.vaultId===kennung);
const nochmal=async id=>{const r=(await receipts()).find(x=>x.id===id&&x.kind==='ausgang');if(!r)throw Error(t(20));return deliver(r);};
window.PBProVerbund={ausgang,nochmal,receive,einmalHolen,autoAbholen,send,confirm,render,viewer,contract,restore,receipts,mailAnFamilienakte,mailEml,familienakteTresor,familienakteOeffnen};
new MutationObserver(()=>void render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const start=()=>{if(typeof db!=='undefined'&&db&&document.querySelector('#vaultPlace')){void render();setTimeout(()=>void autoAbholen('start'),1500);}else setTimeout(start,300);};start();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){void render();void autoAbholen('zurueck');}});
})();
