import {LEGAL_COUNTRIES} from "./legal-countries.mjs";
import {FIELD_CAPS,DEFAULT_POLICY,validPolicy} from "./translation-policy.mjs";
import {reviewReasons,reviewReason,reviewReasonText} from "./business-review-reasons.mjs";
import {initTheme} from "./theme.mjs";
import {resolveHelsinki,helsinkiDate} from "./helsinki.mjs";
import {disputeAmountLines,disputeEvidencePanel,messengerBubble,messengerSend,translationPreference,setTextPolicy,characterCounter,contractsPanel,contractAdminTitle} from "./order-chat-ui.mjs";
const qaAdminCopy={ru:{clear:"Сбросить",city:"Начните вводить город",filter:"Проверьте даты и ID исполнителя. Начальная дата не может быть позже конечной.",entry:"Укажите положительный номер заказа, сумму в центах больше нуля и основание (до 120 символов).",conflict:"Операция недоступна: проверьте статус заказа и допустимый остаток."},fi:{clear:"Tyhjennä",city:"Kirjoita kaupungin nimi",filter:"Tarkista päivät ja auttajan ID. Alkupäivä ei voi olla loppupäivän jälkeen.",entry:"Anna positiivinen tilausnumero, positiivinen summa sentteinä ja peruste (enintään 120 merkkiä).",conflict:"Tapahtuma ei ole sallittu. Tarkista tilauksen tila ja jäljellä oleva summa."},en:{clear:"Clear",city:"Start typing city",filter:"Check dates and helper ID. The start date cannot follow the end date.",entry:"Enter a positive order ID, a positive amount in cents and a reason (up to 120 characters).",conflict:"Operation unavailable. Check order status and remaining allowed amount."}};
const words = [
  ["Omistajan näkymä", "Панель владельца", "Owner dashboard"],
  ["Rekisteröityneet", "Зарегистрированы", "Registered"],
  ["Vapaat auttajat", "Доступные помощники", "Available helpers"],
  ["Pyynnöt", "Заявки", "Requests"],
  ["Hyväksytyt", "Принятые", "Assigned"],
  ["Valmiit", "Выполненные", "Completed"],
  ["Riidat", "Споры", "Disputed"],
  ["Ansaittu provisio", "Начисленная комиссия", "Accrued commission"],
  ["Kirjatut maksut", "Учтённые оплаты комиссии", "Recorded fee payments"],
  ["Palautukset", "Возвраты", "Refunds"],
  ["Tilitykset", "Выплаты", "Payouts"],
  ["Maksuasetukset", "Настройки оплаты", "Payment settings"],
  ["Perusprosentti", "Базовая ставка, %", "Default rate, %"],
  ["Jaettu maksu", "Раздельная оплата", "Split payment"],
  ["Käteinen ja lasku", "Наличные со счётом", "Cash and invoice"],
  ["Tallenna", "Сохранить", "Save"],
  ["Tapahtumaloki", "Журнал событий", "Event log"],
  ["Taloustapahtumat", "Финансовый реестр", "Financial ledger"],
  ["Ei tapahtumia", "Пока нет записей", "No entries yet"],
  ["Kaupunki", "Город", "City"],
  ["Luokka", "Категория", "Category"],
  ["Auttajan ID", "ID исполнителя", "Helper ID"],
  ["Suodata", "Фильтровать", "Apply filters"],
  ["Luokkien muokkaus", "Редактор категорий", "Category editor"],
  ["Provisio %", "Комиссия, %", "Commission, %"],
  ["Tallennettu", "Сохранено", "Saved"],
  ["Virhe", "Ошибка", "Error"],
  ["Kaikki", "Все", "All"],
  ["Kuluttomat tilaukset", "Без оплаты труда", "Free orders"],
  ["Suoritetut tunnit", "Выполнено часов", "Completed hours"],
  ["Työn arvo", "Оборот выполненных услуг", "Completed labour turnover"],
  ["Testikirjaus", "Тестовая операция", "Test adjustment"],
  ["Tilausnumero", "Номер заказа", "Order ID"],
  ["Summa sentteinä", "Сумма в центах", "Amount in cents"],
  ["Peruste", "Основание", "Reason"],
  ["Lataa CSV", "Скачать CSV", "Download CSV"],
  ["Henkilökohtainen provisio", "Индивидуальная комиссия", "Helper commission"],
  [
    "Maksutiedot ovat testitietoja.",
    "Все финансовые записи тестовые.",
    "All financial entries are simulated.",
  ],
  ["Alkaen", "С даты", "From"],
  ["Asti", "До даты включительно", "Through"],
  ["Aktiiviset (24 h)", "Активные за 24 ч", "Active in 24 h"],
  ["Tarjoukset", "Предложения", "Offers"],
  ["Avatut tarjoukset", "Открытые предложения", "Viewed offers"],
  ["Avoin laskusaldo", "Задолженность по счетам", "Outstanding invoices"],
  ["Laskut", "Счета", "Invoices"],
  [
    "Auttajat: tilaukset / valmiit",
    "Исполнители · принятые / выполненные",
    "Helpers · assigned / completed",
  ],
  ["Perutut", "Отменённые", "Cancelled"],
  ["Määrä", "Сумма", "Amount"],
  ["Tapahtuma", "Операция", "Event"],
  ["Aika", "Время", "Time"],
  ["Tekijä", "Участник", "Actor"],
  ["Saldo", "Остаток", "Balance"],
];
const key = "apukaveri-demo-language",
  langs = ["fi", "ru", "en"],
  el = (id) => document.getElementById(id);
let lang = localStorage.getItem(key) || "fi",
  cats = [],
  filters = new URLSearchParams();
if (!langs.includes(lang)) lang = "fi";
const t = (i) => words[i][langs.indexOf(lang)],
  money = (c) =>
    new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(
      c / 100,
    );
const field = (i, id, type = "text") =>
  type==="checkbox"?'<label class="admin-check"><input id="'+id+'" type="checkbox"><span>'+t(i)+'</span></label>':"<label>" + t(i) + '<input id="' + id + '" type="' + type + '"></label>';
const btn = (i, id) => '<button id="' + id + '">' + t(i) + "</button>";
async function api(path, body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
const customerFeeText = {
  fi: ["Palvelumaksun laskelma", "Työ (€)", "Kulujen korvaus (€)", "Arvio maksunkäsittelyn kuluista (€)", "Laske", "Palvelumaksu", "Asiakas maksaa", "Tekijälle", "Alustalle maksunkäsittelyn jälkeen, ennen muita kuluja ja veroja"],
  ru: ["Расчёт сервисного сбора", "Работа (€)", "Возмещение расходов (€)", "Оценка расходов на обработку платежа (€)", "Рассчитать", "Сервисный сбор", "Заказчик платит", "Исполнителю", "Платформе после обработки платежа, до прочих расходов и налогов"],
  en: ["Service fee estimate", "Labour (€)", "Reimbursement (€)", "Estimated processing cost (€)", "Calculate", "Service fee", "Customer pays", "Helper receives", "Platform after processing, before other costs and taxes"],
};
const paymentStatus = {
  fi: "Verkkomaksu, jaettu maksu ja käteislasku ovat testitiloja. Maksupalvelua ei ole yhdistetty.",
  ru: "Онлайн, раздельная оплата и наличные со счётом доступны для тестовых расчётов. Провайдер ещё не подключён.",
  en: "Online, split and cash with invoice are test modes. The payment provider is pending.",
};
const customerFeeFields = ["labour", "reimbursement", "processing"];
function customerFeePanel() {
  const copy = customerFeeText[lang];
  return '<section><h2>' + copy[0] + '</h2><div class="row">' +
    customerFeeFields.map((name, i) =>
      '<label>' + copy[i + 1] + '<input id="estimate-' + name +
      '" type="number" min="0" max="100000" step="0.01" value="' +
      (i === 0 ? "40" : "0") + '"></label>',
    ).join("") +
    '<button id="customer-fee-preview">' + copy[4] +
    '</button></div><output id="customer-fee-result" aria-live="polite"></output></section>';
}
const terms = {
  accrual: ["Provisio ansaittu", "Начислена комиссия", "Commission accrued"],
  cash_due: ["Laskutettava provisio", "Долг по комиссии", "Commission due"],
  fee_received: ["Provisiomaksu", "Оплата комиссии", "Fee received"],
  paid_dispute_refund: ["Riidan palautus (testi)","Возврат по спору (тест)","Dispute refund (test)"],
  dispute_fee_credit: ["Palvelumaksun oikaisu","Корректировка комиссии","Service fee adjustment"],
  paid_dispute_decision: ["Riidan päätös","Решение по оплаченному заказу","Paid dispute decision"],
  refund: ["Palautus", "Возврат", "Refund"],
  payout: ["Tilitys", "Выплата", "Payout"],
  request_created: ["Pyyntö luotu", "Создана заявка", "Request created"],
  offer_created: ["Tarjous luotu", "Создано предложение", "Offer created"],
  offer_viewed: ["Tarjous avattu", "Открыто предложение", "Offer viewed"],
  offer_accepted: [
    "Tarjous hyväksytty",
    "Предложение принято",
    "Offer accepted",
  ],
  assigned: ["Auttaja nimetty", "Назначен исполнитель", "Helper assigned"],
  cash_claimed: [
    "Käteisilmoitus",
    "Заявление о наличном расчёте",
    "Cash attestation",
  ],
  cash_confirmed: [
    "Käteinen vahvistettu",
    "Обе стороны подтвердили наличные",
    "Cash confirmed by both parties",
  ],
  completion_claimed: [
    "Työ ilmoitettu tehdyksi",
    "Сторона подтвердила работу",
    "Completion claimed",
  ],
  completion_confirmed: [
    "Työ vahvistettu",
    "Обе стороны подтвердили работу",
    "Completion confirmed",
  ],
  cancelled: ["Peruttu", "Отмена", "Cancelled"],
  order_rescheduled: ["Aika muutettu", "Время заказа изменено", "Order rescheduled"],
  change_proposed: ["Muutosehdotus", "Предложено изменение", "Change proposed"],
  change_accepted: ["Muutos hyväksytty", "Изменение согласовано", "Change agreed"],
  change_rejected: ["Muutos hylätty", "Изменение отклонено", "Change declined"],
  change_withdrawn: ["Ehdotus peruttu", "Предложение отозвано", "Proposal withdrawn"],
  change_expired: ["Ehdotus vanhentunut", "Предложение истекло", "Proposal expired"],
  chat_support_requested: ["Tukipyyntö", "Запрос администратору", "Support requested"],
  chat_support_resolved: ["Tukipyyntö suljettu", "Обращение закрыто", "Support request closed"],
  chat_support_viewed: ["Keskustelu tarkistettu", "Переписка просмотрена", "Conversation reviewed"],
  order_deleted: ["Pyyntö poistettu", "Заявка удалена", "Request deleted"],
  order_republished: ["Julkaistu uudelleen", "Заявка опубликована повторно", "Request republished"],
  disputed: ["Riita", "Спор", "Disputed"],
  policy_changed: [
    "Maksuasetus muutettu",
    "Изменена политика оплаты",
    "Payment policy changed",
  ],
  rate_changed: ["Provisio muutettu", "Изменена ставка", "Rate changed"],
  category_changed: [
    "Luokka muokattu",
    "Изменена категория",
    "Category edited",
  ],
  "dual completion": [
    "Molemmat vahvistivat",
    "Подтверждено обеими сторонами",
    "Both parties confirmed",
  ],
  "dual cash and completion": [
    "Työ ja käteinen vahvistettu",
    "Подтверждены работа и наличный расчёт",
    "Work and cash confirmed",
  ],
};
const label = (k) =>
  terms[String(k).replace(/^ledger_/, "")]?.[langs.indexOf(lang)] ?? k;
function table(id, rows, headers) {
  const target = el(id);
  if (!rows.length) {
    target.textContent = t(18);
    return;
  }
  const tab = document.createElement("table"),
    tr = tab.createTHead().insertRow();
  for (const i of headers) {
    const th = document.createElement("th");
    th.textContent = t(i);
    tr.append(th);
  }
  for (const row of rows) {
    const tr = tab.insertRow();
    for (const v of row) tr.insertCell().textContent = v ?? "—";
  }
  target.append(tab);
}
const supportWords={
 ru:{title:"Обращения и споры",new:"Новые",viewed:"Просмотренные",resolved:"Закрытые",empty:"Обращений пока нет",read:"Открыть переписку",more:"Ранее",close:"Закрыть обращение",confirm:"Закрыть обращение? Это не изменяет заказ и не проводит платежи.",push:"Включить уведомления",pushOn:"Уведомления включены",logout:"Выйти из админки",error:"Не удалось выполнить действие",newNotice:"Новое обращение",customer:"Заказчик",helper:"Исполнитель"},
 fi:{title:"Tukipyynnöt ja riidat",new:"Uudet",viewed:"Katsotut",resolved:"Suljetut",empty:"Ei tukipyyntöjä",read:"Avaa keskustelu",more:"Aiemmat",close:"Sulje tukipyyntö",confirm:"Suljetaanko tukipyyntö? Tilaus ja maksut eivät muutu.",push:"Ota ilmoitukset käyttöön",pushOn:"Ilmoitukset käytössä",logout:"Kirjaudu ulos",error:"Toiminto epäonnistui",newNotice:"Uusi tukipyyntö",customer:"Tilaaja",helper:"Auttaja"},
 en:{title:"Support requests and disputes",new:"New",viewed:"Reviewed",resolved:"Closed",empty:"No support requests",read:"Review conversation",more:"Earlier",close:"Close request",confirm:"Close the support request? This does not change the order or payments.",push:"Enable notifications",pushOn:"Notifications enabled",logout:"Sign out of admin",error:"Action failed",newNotice:"New support request",customer:"Customer",helper:"Helper"}
};
const disputeAdminCopy={
 ru:{title:"Рассмотрение спора",reason:"Причина",request:"Желаемый результат",reply:"Сообщение обеим сторонам",send:"Отправить от администрации",decision:"Обоснование решения",resolve:"Подтвердить решение",noMoney:"Без финансовых действий",refund:"Возврат заказчику, €",acceptRequest:"Принять сумму пользователя",acceptLast:"Принять последнее предложение",rounds:"Попыток переговоров",requestedAmount:"Запрошено",lastAmount:"Последнее предложение",helper:"Исполнителю",fee:"Комиссия платформы",total:"Тестовая оплата",returned:"Заказчику",notice:"Расчёт только для зарезервированных тестовых средств. Уже выплаченные средства требуют отдельного рассмотрения.",confirm:"Подтвердить решение? Оно будет видно обеим сторонам. Финансовое распределение необратимо.",not_done:"Работа не выполнена",quality:"Ненадлежащее качество",no_show:"Неявка",payment:"Проблема оплаты",conditions:"Нарушение договорённостей",conduct:"Недопустимое поведение",other:"Другое",full_refund:"Полный возврат",partial_refund:"Частичный возврат",paid:"Оплата выполненной работы",admin:"Администрация",saved:"Решение опубликовано"},
 fi:{title:"Riidan käsittely",reason:"Syy",request:"Toivottu ratkaisu",reply:"Viesti molemmille osapuolille",send:"Lähetä ylläpidon viesti",decision:"Päätöksen perustelut",resolve:"Vahvista päätös",noMoney:"Ei maksutoimia",refund:"Palautus tilaajalle, €",acceptRequest:"Hyväksy pyydetty summa",acceptLast:"Hyväksy viimeinen ehdotus",rounds:"Neuvottelukierrokset",requestedAmount:"Pyydetty",lastAmount:"Viimeinen ehdotus",helper:"Auttajalle",fee:"Palvelumaksu",total:"Testimaksu",returned:"Tilaajalle",notice:"Vain varatut testivarat. Jo maksetut varat käsitellään erikseen.",confirm:"Vahvista päätös? Molemmat näkevät sen. Maksujakoa ei voi perua.",not_done:"Työtä ei tehty",quality:"Puutteellinen laatu",no_show:"Ei saapunut",payment:"Maksuongelma",conditions:"Sopimusta rikottu",conduct:"Sopimaton käytös",other:"Muu",full_refund:"Täysi palautus",partial_refund:"Osittainen palautus",paid:"Maksu tehdystä työstä",admin:"Ylläpito",saved:"Päätös julkaistu"},
 en:{title:"Dispute review",reason:"Reason",request:"Requested outcome",reply:"Message both parties",send:"Send as administration",decision:"Reasoned decision",resolve:"Confirm decision",noMoney:"No financial action",refund:"Customer refund, €",acceptRequest:"Accept requested amount",acceptLast:"Accept last offer",rounds:"Negotiation attempts",requestedAmount:"Requested",lastAmount:"Last offer",helper:"To helper",fee:"Platform fee",total:"Test payment",returned:"To customer",notice:"Only reserved test funds. Already paid funds require separate review.",confirm:"Confirm the decision? Both parties will see it. Settlement cannot be reversed.",not_done:"Work not performed",quality:"Unsatisfactory quality",no_show:"No show",payment:"Payment issue",conditions:"Agreement not followed",conduct:"Inappropriate conduct",other:"Other",full_refund:"Full refund",partial_refund:"Partial refund",paid:"Payment for completed work",admin:"Administration",saved:"Decision published"}
};
let adminPushSync=null,adminPushEnabled=false,adminPushChecked=0;
function paintAdminPush(button=el("adminPush")){if(button){button.textContent=supportWords[lang][adminPushEnabled?"pushOn":"push"];button.setAttribute("aria-pressed",String(adminPushEnabled));}}
async function adminRegistration(){
 const reg=await navigator.serviceWorker.register("/admin-push.js",{scope:"/admin"});
 if(reg.active)return reg;
 const worker=reg.installing||reg.waiting;if(!worker)throw Error("Service worker");
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error("Service worker timeout")),15000);const check=()=>{if(worker.state==="activated"){clearTimeout(timeout);resolve();}else if(worker.state==="redundant"){clearTimeout(timeout);reject(Error("Service worker"));}};worker.addEventListener("statechange",check);check();});
 return reg;
}
async function syncAdminPush(interactive=false){
 if(!("serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window))return false;
 if(interactive&&await Notification.requestPermission()!=="granted")return false;
 if(Notification.permission!=="granted"){adminPushEnabled=false;paintAdminPush();return false;}
 if(adminPushSync)return adminPushSync;
 if(!interactive&&Date.now()-adminPushChecked<60000){paintAdminPush();return adminPushEnabled;}
 adminPushSync=(async()=>{
 const reg=await adminRegistration();let sub=await reg.pushManager.getSubscription();
 if(!sub&&interactive){const {key}=await api("admin/push/key");const bytes=Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(key.length/4)*4,"=")),x=>x.charCodeAt(0));sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
 if(!sub){adminPushEnabled=false;return false;}
 await api("admin/push/subscribe",{endpoint:sub.endpoint});adminPushEnabled=true;adminPushChecked=Date.now();return true;
 })().finally(()=>{adminPushSync=null;paintAdminPush();});
 return adminPushSync;
}
let supportSnapshot="",supportSeen=null,supportBusy=false,supportRefreshQueued=false;
const supportDrafts=new Map();

const adminReviewWords={
 ru:{stage:"Решение администрации",history:"История переговоров",attempt:"Попытка",pending:"Ожидает ответа",accepted:"Принято",rejected:"Отклонено",legacy:"Спор передан администрации по прежним правилам; предложения не записаны.",payment:"Первоначальная тестовая оплата",available:"Доступно для распределения",unavailable:"Автоматический возврат недоступен: средства уже распределены, отсутствуют или заказ закрыт. Не закрывайте спор без проверки обстоятельств.",choose:"Выберите решение",noMoney:"Спор закрывается без возврата и выплаты.",update:"Обновить приложение",version:"Версия приложения",updated:"Проверка версии",latest:"Установлена актуальная версия",install:"Установить новую версию?",draft:"Сначала сохраните незавершённые формы и решения по спорам.",offline:"Не удалось проверить версию. Проверьте подключение.",read:"Переписка сторон",review:"Официальное решение",open:"Ожидается решение администрации",resolved:"Спор разрешён",confirmNoMoney:"Закрыть спор без финансовых действий? Это не возвращает деньги.",refresh:"Обновить данные"},
 fi:{stage:"Ylläpidon päätös",history:"Neuvotteluhistoria",attempt:"Kierros",pending:"Odottaa vastausta",accepted:"Hyväksytty",rejected:"Hylätty",legacy:"Riita siirrettiin aiempien sääntöjen mukaan; ehdotuksia ei tallennettu.",payment:"Alkuperäinen testimaksu",available:"Jaettavissa",unavailable:"Automaattinen palautus ei ole mahdollinen. Varat on jaettu, niitä ei ole tai tilaus on suljettu. Selvitä tilanne ennen riidan sulkemista.",choose:"Valitse päätös",noMoney:"Riita suljetaan ilman palautusta tai maksua.",update:"Päivitä sovellus",version:"Sovellusversio",updated:"Tarkistetaan versio",latest:"Uusin versio on käytössä",install:"Asennetaanko uusi versio?",draft:"Tallenna keskeneräiset lomakkeet ja päätökset ensin.",offline:"Version tarkistus epäonnistui. Tarkista yhteys.",read:"Osapuolten keskustelu",review:"Virallinen päätös",open:"Odottaa ylläpidon päätöstä",resolved:"Riita ratkaistu",confirmNoMoney:"Suljetaanko riita ilman maksutoimia? Maksua ei palauteta.",refresh:"Päivitä tiedot"},
 en:{stage:"Administration decision",history:"Negotiation history",attempt:"Attempt",pending:"Waiting for reply",accepted:"Accepted",rejected:"Declined",legacy:"Dispute escalated under earlier rules; no offers were recorded.",payment:"Original test payment",available:"Available for settlement",unavailable:"Automatic refund is unavailable: funds were distributed, are absent, or the order is closed. Review the circumstances before closing.",choose:"Select a decision",noMoney:"The dispute closes without refund or payout.",update:"Update application",version:"Application version",updated:"Checking version",latest:"Latest version is installed",install:"Install the new version?",draft:"Save unfinished forms and dispute decisions first.",offline:"Could not check version. Check your connection.",read:"Participants’ conversation",review:"Official decision",open:"Waiting for administration decision",resolved:"Dispute resolved",confirmNoMoney:"Close without financial action? No money will be refunded.",refresh:"Refresh data"}
};
function hasAdminDraft(){return !!document.querySelector("#adminLegalPanel")?.hasDraft?.()|| [...document.querySelectorAll("#feedbackAdmin textarea")].some(x=>x.value.trim())||categoryRuleDrafts.size>0||businessReviewDraft()|| [...document.querySelectorAll(".user-card details textarea")].some(x=>x.value.trim())||!!userReason.trim()||dirtyAdminFields.size>0||[...supportDrafts.values()].some(d=>d.reply.trim()||d.reason.trim()||d.amount.trim()||(d.choice&&d.choice!=="")); }
function adminInstalledVersion(){return document.querySelector('meta[name="apukaveri-release"]')?.content||"dev";}
async function checkAdminRelease(button){
 const w=adminReviewWords[lang];if(hasAdminDraft()){supportNotice(w.draft);return;}
 button.disabled=true;const old=button.textContent;button.textContent=w.updated;
 try{
  const r=await fetch("/release.json",{cache:"no-store",credentials:"same-origin"});
  if(!r.ok)throw Error("release");
  const {version}=await r.json();if(!/^[a-f0-9]{20}$/.test(version))throw Error("version");
  if(version===adminInstalledVersion()){supportNotice(w.latest);return;}
  if(hasAdminDraft()){supportNotice(w.draft);return;}
  if(!confirm(w.install))return;
  // Admin SW handles push only; keep the registration, cookies and subscription.
  if("serviceWorker" in navigator){const reg=await navigator.serviceWorker.getRegistration("/admin").catch(()=>null);if(reg&&reg.scope.endsWith("/admin"))await reg.update().catch(()=>{});}
  if(hasAdminDraft()){supportNotice(w.draft);return;}
  const url=new URL(location.href);url.searchParams.set("v",version);location.replace(url.href);
 }catch{supportNotice(w.offline);}finally{button.disabled=false;button.textContent=old;}
}

const paidReview={
 ru:{paid:"Заказ уже оплачен",balance:"Доступный тестовый баланс исполнителя",damage:"Дополнительная компенсация ущерба",reject:"Отказать в возврате",amount:"Сумма решения",returned:"Возвращено в тестовый кошелёк",debt:"Осталось возместить",feeCredit:"Возврат комиссии",helperDebit:"За счёт исполнителя",now:"Возврат сейчас",pending:"Решение принято — возврат ожидается",done:"Возврат выполнен",denied:"В возврате отказано",collect:"Погасить задолженность из тестового баланса",confirmCollect:"Списать доступную часть тестовой задолженности?",note:"Только тестовые средства. При нехватке баланса остаток будет учтён как задолженность. Реальные списания не выполняются.",basis:"Оплата подтверждена. Корректировка будет записана отдельно.",noBasis:"Нет подтверждённых данных для финансовой корректировки.",damageHint:"Компенсация отдельно от стоимости услуги; без пересчёта комиссии.",net:"Комиссия после корректировок"},
 fi:{paid:"Tilaus on jo maksettu",balance:"Auttajan käytettävissä oleva testisaldo",damage:"Lisäkorvaus vahingosta",reject:"Hylkää palautus",amount:"Päätöksen summa",returned:"Palautettu testilompakkoon",debt:"Korvausta jäljellä",feeCredit:"Palvelumaksun palautus",helperDebit:"Auttajan osuus",now:"Palautus nyt",pending:"Päätös tehty – palautus kesken",done:"Palautettu",denied:"Palautus hylätty",collect:"Maksa velkaa testisaldosta",confirmCollect:"Käytetäänkö saatavilla oleva testisaldo velkaan?",note:"Vain testivarat. Puuttuva saldo kirjataan velaksi. Ei oikeita veloituksia.",basis:"Maksu vahvistettu. Oikaisu kirjataan erikseen.",noBasis:"Oikaisuun ei ole vahvistettuja maksutietoja.",damageHint:"Vahingonkorvaus erillään palveluhinnasta; ei palvelumaksun oikaisua.",net:"Palvelumaksu oikaisujen jälkeen"},
 en:{paid:"Order already paid",balance:"Available helper test balance",damage:"Additional damage compensation",reject:"Decline refund",amount:"Decision amount",returned:"Credited to test wallet",debt:"Outstanding compensation",feeCredit:"Service fee refund",helperDebit:"Helper share",now:"Refund now",pending:"Decision recorded — refund outstanding",done:"Refund completed",denied:"Refund declined",collect:"Collect outstanding test balance",confirmCollect:"Collect the available test balance towards the outstanding amount?",note:"Test credits only. Any shortfall is recorded as outstanding. No real debits.",basis:"Payment confirmed. Adjustments are recorded separately.",noBasis:"No confirmed payment data for a financial adjustment.",damageHint:"Damage compensation is separate from service price; no fee adjustment.",net:"Service fee after adjustments"}
};
function disputeControls(item){
 const w=disputeAdminCopy[lang],review=adminReviewWords[lang],pr=paidReview[lang],root=document.createElement("div");root.className="support-dispute";
 const p=(text)=>{const n=document.createElement("p");n.textContent=text;root.append(n);return n;};
 p(item.paid_amount!=null?(item.paid_kind==="reject"?pr.denied:item.paid_debt>0?pr.pending:pr.done):item.dispute_status==="resolved"?review.resolved:review.open);p(w.reason+": "+w[item.dispute_reason]);p(item.dispute_description);p(w.request+": "+w[item.dispute_requested==="payment"?"paid":item.dispute_requested]);
 const money=c=>new Intl.NumberFormat(lang,{style:"currency",currency:"EUR"}).format(c/100);
 for(const line of disputeAmountLines(lang,item.requested_refund_cents,item.negotiation_round?item.last_offer_cents:item.requested_refund_cents,item.paid_amount??item.settlement_refund))p(line);
 if(item.negotiation_round)p(w.rounds+": "+item.negotiation_round+"/3");
 if(item.last_offer_cents!=null)p(w.lastAmount+": "+money(item.last_offer_cents));
 if(item.original_payment_total!=null)p(review.payment+": "+money(item.original_payment_total));
 if(item.order_fee!=null)p(w.fee+": "+money(item.order_fee));
 root.append(disputeEvidencePanel({api,locale:lang,id:item.id,customer:item.customer,provider:item.provider,admin:true}));
 p(review.history);
 let offers=[];try{offers=JSON.parse(item.negotiation_history||"[]");}catch{}
 if(!offers.length)p(review.legacy);
 for(const offer of offers){
  const who=offer.proposer===item.customer?supportWords[lang].customer:offer.proposer===item.provider?supportWords[lang].helper:"#"+offer.proposer;
  const result=review[offer.status]||offer.status;
  const amount=offer.refund_cents==null?w.noMoney:money(offer.refund_cents);
  p(review.attempt+" "+offer.round+"/3 · "+who+" · "+result);
  p(w.refund+": "+amount);p(offer.note);
  if(offer.decided_at)p(new Date(offer.decided_at).toLocaleString(lang,{timeZone:"Europe/Helsinki"}));
 }

 if(item.dispute_status==="resolved"){
  p(item.dispute_resolution||"");
  if(item.paid_amount!=null){
   p(pr.amount+": "+money(item.paid_amount));p(pr.returned+": "+money(item.paid_returned));p(pr.debt+": "+money(item.paid_debt));p(pr.feeCredit+": "+money(item.paid_fee_credit));
   if(item.paid_debt>0){p(pr.balance+": "+money(item.paid_provider_balance));const b=document.createElement("button");b.type="button";b.textContent=pr.collect;b.disabled=!(item.paid_provider_balance>0);
    b.onclick=async e=>{e.stopPropagation();if(!confirm(pr.confirmCollect))return;b.disabled=true;try{await api("admin/disputes/paid-collect",{id:item.id});supportNotice(w.saved);await refreshSupport(true).catch(()=>{});await render().catch(()=>{});}catch{supportNotice(supportWords[lang].error);b.disabled=false;}};root.append(b);}
  }

  if(item.settlement_total!=null)p([w.total+": "+money(item.settlement_total),w.returned+": "+money(item.settlement_refund),w.helper+": "+money(item.settlement_helper),w.fee+": "+money(item.settlement_fee)].join(" · "));
  return root;
 }
 const draft=supportDrafts.get(item.id)||{reply:"",reason:"",choice:"",amount:""};supportDrafts.set(item.id,draft);
 function input(label,key,max){
  const l=document.createElement("label");l.textContent=label;const t=document.createElement("textarea");t.rows=3;t.maxLength=max;t.value=draft[key];t.addEventListener("input",()=>draft[key]=t.value);l.append(t);root.append(l);return t;
 }
 function button(label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=async e=>{e.stopPropagation();b.disabled=true;try{await fn();}catch{supportNotice(supportWords[lang].error);}finally{b.disabled=false;}};root.append(b);return b;}
 p({ru:"Сообщение в переписке не завершает спор и не оформляет возврат. Для завершения подтвердите решение ниже.",fi:"Viesti ei ratkaise riitaa eikä palauta maksua. Vahvista päätös alla.",en:"A chat message does not resolve the dispute or issue a refund. Confirm the decision below."}[lang]);
 const reply=input(w.reply,"reply",2000);
 button(w.send,async()=>{if(!reply.value.trim())return reply.focus();await api("admin/disputes/reply",{id:item.id,text:reply.value.trim()});reply.value=draft.reply="";supportNotice({ru:"Сообщение отправлено",fi:"Viesti lähetetty",en:"Message sent"}[lang]);await refreshSupport(true);});
 p(review.review);const paid=item.paid_basis_total>0;
 if(paid){p(pr.paid);p(pr.basis);p(pr.balance+": "+money(item.paid_provider_balance));p(pr.note);}else{p(w.notice);if(!(item.unsettled_total>0))p(review.unavailable);else p(review.available+": "+money(item.unsettled_total));}
 const reason=input(w.decision,"reason",1200);
 const choice=document.createElement("select");choice.setAttribute("aria-label",review.choose);const placeholder=new Option(review.choose,"");placeholder.disabled=true;choice.add(placeholder);choice.add(new Option(paid?pr.reject:w.noMoney,paid?"reject":"none"));
 const total=paid?item.paid_basis_total:item.unsettled_total,allowed=value=>Number.isSafeInteger(value)&&value>=0&&value<=total&&(paid||!item.expired_hold||value===total);
 if(total>0){
  choice.add(new Option(w.full_refund,"full"));
  if(item.requested_refund_cents!=null&&allowed(item.requested_refund_cents)&&(!paid||item.requested_refund_cents>0))choice.add(new Option(w.acceptRequest+" · "+money(item.requested_refund_cents),"requested"));
  if(item.last_offer_cents!=null&&allowed(item.last_offer_cents)&&(!paid||item.last_offer_cents>0))choice.add(new Option(w.acceptLast+" · "+money(item.last_offer_cents),"last"));
  if(paid||!item.expired_hold){choice.add(new Option(w.partial_refund,"partial"));if(paid)choice.add(new Option(pr.damage,"damage"));else choice.add(new Option(w.paid,"zero"));}
 }
 choice.value=[...choice.options].some(x=>x.value===draft.choice)?draft.choice:"";root.append(choice);
 const label=document.createElement("label");label.textContent=w.refund;const amount=document.createElement("input");amount.type="text";amount.inputMode="decimal";amount.placeholder="0,00";amount.value=draft.amount||"";label.append(amount);root.append(label);
 const summary=p("");
 const parse=value=>{const s=String(value).trim().replace(",",".");if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;const n=Math.round(Number(s)*100);return Number.isSafeInteger(n)?n:null;};
 const calc=()=>{const value=["partial","damage"].includes(choice.value)?parse(amount.value):(choice.value==="none"||choice.value==="")?null:choice.value==="full"?total:choice.value==="requested"?item.requested_refund_cents:choice.value==="last"?item.last_offer_cents:0;
 label.hidden=!["partial","damage"].includes(choice.value);label.firstChild.textContent=choice.value==="damage"?pr.damage:w.refund;draft.choice=choice.value;draft.amount=amount.value;
 if(paid){
  if(choice.value==="reject"){summary.textContent=pr.denied;return 0;}
  if(value===null||value<=0||!Number.isSafeInteger(value)||(choice.value==="damage"?value>10000000:!allowed(value)||choice.value==="partial"&&value>=total)){summary.textContent="";return null;}
  const credit=choice.value==="damage"?0:Math.round(value*item.paid_basis_fee/total),helper=value-credit,available=Math.min(helper,item.paid_provider_balance||0);
  summary.textContent=[pr.amount+": "+money(value),pr.feeCredit+": "+money(credit),pr.helperDebit+": "+money(helper),pr.now+": "+money(available+credit),pr.debt+": "+money(helper-available),choice.value==="damage"?pr.damageHint:""].filter(Boolean).join(" · ");return value;
 }
 if(value===null||!allowed(value)||choice.value==="partial"&&(value<=0||value>=total)){summary.textContent=choice.value==="none"?review.noMoney:"";return null;}
 const fee=Math.round((total-value)*Math.min(item.order_fee,total)/total);summary.textContent=[w.total+": "+money(total),w.returned+": "+money(value),w.helper+": "+money(total-value-fee),w.fee+": "+money(fee)].join(" · ");return value;};
 choice.onchange=calc;amount.oninput=calc;calc();
 button(w.resolve,async()=>{if(!choice.value){choice.focus();return;}if(reason.value.trim().length<3)return reason.focus();const refundCents=calc();if(choice.value!=="none"&&refundCents===null){amount.focus();supportNotice(supportWords[lang].error);return;}if(!confirm((choice.value==="none"?review.confirmNoMoney:w.confirm)+"\n"+summary.textContent))return;if(paid)await api("admin/disputes/paid-decision",{id:item.id,reason:reason.value.trim(),kind:choice.value==="reject"?"reject":choice.value==="damage"?"damage":"refund",amount:refundCents,expectedTotal:total});else await api("admin/disputes/resolve",{id:item.id,reason:reason.value.trim(),refundCents,expectedTotal:total});supportDrafts.delete(item.id);supportNotice(w.saved);await refreshSupport(true).catch(()=>{});await render().catch(()=>{});});
 const clearLabel={ru:"Очистить черновик",fi:"Tyhjennä luonnos",en:"Clear draft"}[lang];
 button(clearLabel,async()=>{if(!confirm(clearLabel+"?"))return;draft.reply="";draft.reason="";draft.amount="";draft.choice="";reply.value="";reason.value="";choice.value="";amount.value="";calc();});
 return root;
}
function supportNotice(text){
 const n=el("adminToast");if(!n)return;n.textContent=text;n.hidden=false;clearTimeout(n.timer);n.timer=setTimeout(()=>{n.hidden=true},5000);
}
async function refreshSupport(force=false){
 const section=el("supportCenter");if(!section)return;if(supportBusy){if(force)supportRefreshQueued=true;return;}
 supportBusy=true;
 try{
 const items=await api("chat/support-list"),w=supportWords[lang],next=JSON.stringify(items);if(section!==el("supportCenter")){supportRefreshQueued=true;return;}adminSupportCount(items);
 const ids=new Set(items.filter(x=>x.status==="new").map(x=>x.seq));
 if(supportSeen&&[...ids].some(x=>!supportSeen.has(x)))supportNotice(w.newNotice);
 supportSeen=ids;
 if(!force&&(next===supportSnapshot&&section.childElementCount>0||section.contains(document.activeElement)&&["TEXTAREA","INPUT","SELECT"].includes(document.activeElement.tagName)))return;
 supportSnapshot=next;
 const previouslyOpen=new Set([...section.querySelectorAll("[data-support-open=true]")].map(x=>x.dataset.order));
 section.replaceChildren();
 const heading=document.createElement("h2");heading.textContent=w.title+" · "+items.filter(x=>x.status!=="resolved").length;section.append(heading);
 const summary=document.createElement("div");summary.className="support-summary";for(const key of ["new","viewed","resolved"]){const tag=document.createElement("span");tag.textContent=w[key]+": "+items.filter(x=>x.status===key).length;summary.append(tag);}section.append(summary);
 if(!items.length){const empty=document.createElement("p");empty.textContent=w.empty;section.append(empty);}
 for(const item of items){
  const row=document.createElement("article");row.className="support-card";row.dataset.order=String(item.id);row.dataset.supportOpen="false";
  const title=document.createElement("strong");title.textContent="#"+item.id+" · "+(cats.find(c=>c.id===item.category)?.[lang]||"")+" · "+item.city;
  const status=document.createElement("span");status.className="support-state "+item.status;status.textContent=item.paid_amount!=null?(item.paid_kind==="reject"?paidReview[lang].denied:item.paid_debt>0?paidReview[lang].pending:paidReview[lang].done):item.dispute_id?(item.dispute_status==="resolved"?adminReviewWords[lang].resolved:adminReviewWords[lang].open):w[item.status];
  const detail=document.createElement("p");detail.textContent=w.customer+": "+item.customer_alias+" · "+w.helper+": "+item.helper_alias+" · "+new Date(item.stamp*1000).toLocaleString(lang,{timeZone:"Europe/Helsinki"});
  const messages=document.createElement("div");messages.className="support-messages";
  const button=document.createElement("button");button.type="button";button.textContent=w.read;
  const load=async(before)=>{
   const rows=await api("chat/support-read",{id:item.id,...(before?{before}:{})});
   const page=document.createElement("div");
   if(rows.length===100){const more=document.createElement("button");more.textContent=w.more;more.onclick=async e=>{e.stopPropagation();try{await load(rows[0].id);more.remove();}catch{supportNotice(w.error);}};page.append(more);}
    page.classList.add("messenger-history");
    for(const m of rows){let text=m.kind==="text"?m.body:m.kind==="proposal"?[m.proposal_kind,m.reason,m.new_start?new Date(m.new_start).toLocaleString(lang):"",m.new_end?new Date(m.new_end).toLocaleString(lang):"",m.status].filter(Boolean).join(" · "):m.body;if(m.revision_id!=null){const labels={ru:["Изменено","Удалено","Исходный текст"],fi:["Muokattu","Poistettu","Alkuperäinen teksti"],en:["Edited","Deleted","Original text"]}[lang];text+=" · "+labels[m.deleted?1:0]+" · "+labels[2]+": "+m.original_body;}const voice=/^\[\[ak-voice:[a-f0-9-]{36}\]\]$/.test(m.body||"")&&!m.deleted;if(voice)text={ru:"Голосовое сообщение",fi:"Ääniviesti",en:"Voice message"}[lang];const bubble=messengerBubble({text,own:!!m.dispute_admin,stamp:m.created,locale:lang,sender:m.dispute_admin?disputeAdminCopy[lang].admin:"#"+m.sender,translate:false});if(voice){const play=document.createElement("button");play.type="button";play.textContent="▶";play.setAttribute("aria-label",text);play.onclick=async()=>{play.disabled=true;try{const data=await api("chat/support-voice",{id:item.id,message:m.id});const audio=document.createElement("audio");audio.controls=true;audio.style.maxWidth="100%";audio.src="data:"+data.mime+";base64,"+data.audio;play.replaceWith(audio);audio.play().catch(()=>{});}catch{play.textContent={ru:"Запись недоступна",fi:"Tallenne ei saatavilla",en:"Recording unavailable"}[lang];}};bubble.append(play);}page.append(bubble);}
   if(before)messages.prepend(page);else messages.replaceChildren(page);
   row.dataset.supportOpen="true";if(item.status==="new"){if(!item.dispute_id)status.textContent=w.viewed;status.className="support-state viewed";}
  };
  button.onclick=async e=>{e.stopPropagation();button.disabled=true;try{await load();}catch{supportNotice(w.error);}finally{button.disabled=false;}};
  const actions=document.createElement("div");actions.className="row";actions.append(button);
  if(item.status!=="resolved"&&!item.dispute_id){const close=document.createElement("button");close.type="button";close.textContent=w.close;close.onclick=async e=>{e.stopPropagation();if(!confirm(w.confirm))return;close.disabled=true;try{await api("chat/support-resolve",{id:item.id,seq:item.seq});await refreshSupport(true);}catch{supportNotice(w.error);close.disabled=false;}};actions.append(close);}
  const disclosure=document.createElement("details"),sum=document.createElement("summary"),body=document.createElement("div");disclosure.className="admin-fold inbox-ticket";sum.append(title,status,detail);body.className="inbox-thread";body.append(actions,messages);if(item.dispute_id)body.append(disputeControls(item));disclosure.append(sum,body);row.append(disclosure);section.append(row);disclosure.open=previouslyOpen.has(String(item.id));disclosure.addEventListener("toggle",()=>{if(!disclosure.open)row.dataset.supportOpen="false";});
  if(previouslyOpen.has(String(item.id))){try{await load();}catch{supportNotice(w.error);}}
 }
 }finally{supportBusy=false;if(supportRefreshQueued){supportRefreshQueued=false;queueMicrotask(()=>refreshSupport(true).catch(()=>{}));}}
}
window.addEventListener("focus",()=>{if(isOwner()){refreshSupport().catch(()=>{});refreshBusinessReviews().catch(()=>{});syncAdminPush().catch(()=>{});}});
setInterval(()=>{if(!document.hidden&&isOwner()){refreshSupport().catch(()=>{});refreshBusinessReviews().catch(()=>{});refreshAdminFeedback().catch(()=>{});invitationRefresh?.();}},5000);
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",event=>{if(isOwner()&&event.data?.type==="apukaveri-changed")refreshSupport().catch(()=>{});if(event.data?.type==="apukaveri-admin-open")goAdmin("disputes")});
const adminNavWords={"ru":["Обзор","Пользователи","Заказы","Споры и поддержка","Финансы","Услуги и категории","Статистика","Журнал событий","Настройки","Ещё","Администратор","Требуют внимания","Активные заказы","Срок истёк","Ожидает исполнителя","Согласован","Выполнен","Отменён","Спор решён","Просмотр аккаунтов. Проверка личности и блокировки — следующий этап.","Обновить данные","Сначала сохраните изменения.","Имя","Роль","Заказчик","Исполнитель","Обе роли"],"fi":["Yleiskatsaus","Käyttäjät","Tilaukset","Riidat ja tuki","Talous","Palvelut ja luokat","Tilastot","Tapahtumaloki","Asetukset","Lisää","Ylläpito","Vaatii huomiota","Aktiiviset tilaukset","Aika päättyi","Odottaa auttajaa","Sovittu","Valmis","Peruttu","Riita ratkaistu","Tilien katselu. Henkilöllisyyden tarkistus ja estot myöhemmin.","Päivitä tiedot","Tallenna muutokset ensin.","Nimi","Rooli","Tilaaja","Auttaja","Molemmat"],"en":["Overview","Users","Orders","Disputes and support","Finance","Services and categories","Analytics","Event log","Settings","More","Administrator","Needs attention","Active orders","Expired","Waiting for helper","Agreed","Completed","Cancelled","Dispute resolved","View accounts. Identity checks and blocking will follow.","Refresh data","Save changes first.","Name","Role","Customer","Helper","Both roles"]};
const adminPages=["overview","users","orders","disputes","finance","services","analytics","logs","settings","business","insurance","contracts","team","legal","chat","backups","mail"],adminGlyph=["⌂","♙","▣","⚖","€","▤","▥","≡","⚙","☰"];
const mailAdminCopy={
 fi:{title:"Sähköposti",open:"Avaa sähköposti",manage:"Hallitse postilaatikoita",newTab:"Avautuu uudessa välilehdessä",protected:"Vaatii sähköpostin ylläpito-oikeudet"},
 en:{title:"Mail",open:"Open mail",manage:"Manage mailboxes",newTab:"Opens in a new tab",protected:"Requires mail administrator access"},
 ru:{title:"Почта",open:"Открыть почту",manage:"Управлять ящиками",newTab:"Открывается в новой вкладке",protected:"Требуются права администратора почты"}
};
function mailAdminPanel(){
 const copy=mailAdminCopy[lang];
 const panel=document.createElement("section");
 const heading=document.createElement("h2");
 heading.textContent="Apukaveri Mail";
 const actions=document.createElement("div");
 actions.className="admin-topic-grid";
 for(const [label,hint,path,newTab] of [[copy.open,copy.newTab,"/",true],[copy.manage,copy.protected,"/admin",false]]){
  const link=document.createElement("a");
  link.className="admin-topic-card";
  link.href="https://mail.apukaveri.com"+path;
  if(newTab){link.target="_blank";link.rel="noopener noreferrer";}
  const title=document.createElement("strong"),description=document.createElement("span");
  title.textContent=label;
  description.textContent=hint;
  link.append(title,description);
  actions.append(link);
 }
 panel.append(heading,actions);
 return panel;
}
const settingsTopics=["update","notifications","translation","jessica","account"];
const settingsCopy={
 fi:{intro:"Valitse asetusten aihe.",back:"Kaikki asetukset",update:["Sivuston päivitys","Versio ja tietojen päivitys"],notifications:["Ilmoitukset","Ylläpidon push-ilmoitukset"],translation:["Käännökset","Kieli, tekstirajat ja AI-kiintiöt"],jessica:["Jessica","Avustaja, käyttörajat ja tukiposti"],account:["Istunto","Kirjaudu ulos"],services:["Palvelut ja kategoriat","Palvelujen saatavuus ja säännöt"],finance:["Maksut ja palkkiot","Maksutavat ja provisiot"],invites:"Ennakkokäytön kutsut",filter:"Suodattimet",orders:"Tilausluettelo",events:"Tapahtumaluettelo",helpers:"Avustajatilastot"},
 en:{intro:"Choose a settings topic.",back:"All settings",update:["Site update","Version and data refresh"],notifications:["Notifications","Administrator push notifications"],translation:["Translation","Languages, text limits and AI quotas"],jessica:["Jessica","Assistant, usage limits and support email"],account:["Session","Sign out"],services:["Services and categories","Availability and service rules"],finance:["Payments and commissions","Payment methods and fees"],invites:"Early-access invitations",filter:"Filters",orders:"Order list",events:"Event list",helpers:"Helper statistics"},
 ru:{intro:"Выберите тему настроек.",back:"Все настройки",update:["Обновление сайта","Версия и обновление данных"],notifications:["Уведомления","Push-уведомления администратора"],translation:["Перевод","Языки, лимиты текста и ИИ"],jessica:["Джессика","Помощник, лимиты и почта поддержки"],account:["Сеанс","Выход из админки"],services:["Услуги и категории","Доступность услуг и правила"],finance:["Оплата и комиссии","Способы оплаты и комиссии"],invites:"Приглашения в ранний доступ",filter:"Фильтры",orders:"Список заказов",events:"Журнал событий",helpers:"Статистика помощников"}
};
const isSettingsTopic=k=>settingsTopics.some(t=>k==="settings-"+t);
const validAdminPage=k=>adminPages.includes(k)||isSettingsTopic(k);
let adminPage=validAdminPage(location.hash.slice(1))?location.hash.slice(1):"overview",adminMore=false;
const expandedAdminGroups=new Set();
function foldAdminSection(section,key,title){
 if(!section)return;
 const d=document.createElement("details"),summary=document.createElement("summary");
 d.className="admin-fold";d.dataset.adminFold=key;
 summary.textContent=title||section.querySelector("h2")?.textContent||key;
 d.open=expandedAdminGroups.has(key);
 d.addEventListener("toggle",()=>{if(d.open)expandedAdminGroups.add(key);else expandedAdminGroups.delete(key);});
 section.before(d);d.append(summary,section);
 const heading=section.querySelector(":scope > h2");if(heading)heading.classList.add("admin-fold-inner-heading");
}
function organizeSettings(page,panels){
 const w=settingsCopy[lang],intro=document.createElement("p"),menu=document.createElement("div");
 intro.className="admin-subtitle";intro.textContent=w.intro;menu.className="admin-topic-grid";menu.dataset.settingsHome="true";menu.append(intro);
 for(const key of [...settingsTopics,"services","finance","insurance"]){
  const button=document.createElement("button"),title=document.createElement("strong"),sub=document.createElement("span"),arrow=document.createElement("span");
  button.type="button";button.className="admin-topic-card";button.dataset.settingsTopic=key;title.textContent=key==="insurance"?insuranceCopy[lang].title:w[key][0];sub.textContent=key==="insurance"?insuranceCopy[lang].subtitle:w[key][1];arrow.className="admin-topic-arrow";arrow.textContent="›";arrow.setAttribute("aria-hidden","true");button.append(title,sub,arrow);
  button.onclick=()=>goAdmin(settingsTopics.includes(key)?"settings-"+key:key);menu.append(button);
 }
 page.append(menu);
 for(const key of settingsTopics){
  const topic=document.createElement("div"),back=document.createElement("button"),heading=document.createElement("h2");
  topic.dataset.settingsPanel=key;topic.hidden=true;back.type="button";back.className="admin-topic-back";back.textContent="‹ "+w.back;back.onclick=()=>goAdmin("settings");heading.textContent=w[key][0];heading.className="admin-topic-heading";topic.append(back,heading,panels[key]);page.append(topic);
 }
}
const adminTheme=initTheme({select:el("adminTheme")});
const compactCopy={
  fi:{language:"Kieli",theme:"Ulkoasu",auto:"Automaattinen",light:"Vaalea",dark:"Tumma"},
  en:{language:"Language",theme:"Appearance",auto:"Automatic",light:"Light",dark:"Dark"},
  ru:{language:"Язык",theme:"Оформление",auto:"Автоматически",light:"Светлая",dark:"Тёмная"}
};
const compactSettings=[["theme","themeButton","themeMenu","adminTheme"],["language","languageButton","languageMenu","lang"]];
function closeCompactMenus(){
  for(const [,buttonId,menuId] of compactSettings){
    el(menuId).hidden=true;el(buttonId).setAttribute("aria-expanded","false");
  }
}
function renderCompactSettings(){
  const copy=compactCopy[lang]||compactCopy.fi;
  const langButton=el("languageButton"),themeButton=el("themeButton");
  langButton.textContent=lang.toUpperCase();
  langButton.setAttribute("aria-label",copy.language+" · "+lang.toUpperCase());
  const mode=el("adminTheme").value;
  themeButton.setAttribute("aria-label",copy.theme+" · "+copy[mode]);
  for(const [kind,,menuId,selectId] of compactSettings){
    const menu=el(menuId),current=el(selectId).value;
    const options=kind==="theme"?[["auto","◐ "+copy.auto],["light","☀ "+copy.light],["dark","☾ "+copy.dark]]:[["fi","FI · Suomi"],["en","EN · English"],["ru","RU · Русский"]];
    menu.setAttribute("aria-label",copy[kind]);
    menu.replaceChildren(...options.map(([value,label])=>{
      const button=document.createElement("button");button.type="button";button.dataset.settingValue=value;
      button.setAttribute("aria-pressed",String(current===value));
      const title=document.createElement("span");title.textContent=label;
      const check=document.createElement("span");check.className="setting-check";check.setAttribute("aria-hidden","true");check.textContent=current===value?"✓":"";
      button.append(title,check);return button;
    }));
  }
}
for(const [,buttonId,menuId,selectId] of compactSettings){
  const button=el(buttonId),menu=el(menuId);
  button.addEventListener("click",()=>{
    const opening=menu.hidden;
    closeCompactMenus();
    if(opening){renderCompactSettings();menu.hidden=false;button.setAttribute("aria-expanded","true");}
  });
  menu.addEventListener("click",event=>{
    const choice=event.target.closest("button[data-setting-value]");
    if(!choice)return;
    const select=el(selectId),value=choice.dataset.settingValue;
    closeCompactMenus();
    if(select.value!==value){
      select.value=value;
      select.dispatchEvent(new Event("change",{bubbles:true}));
    }
    renderCompactSettings();
    button.focus();
  });
}

document.addEventListener("click",event=>{if(!event.target.closest(".header-settings"))closeCompactMenus();});
document.addEventListener("keydown",event=>{if(event.key==="Escape"){const open=compactSettings.find(([, ,menuId])=>!el(menuId).hidden);if(open){closeCompactMenus();el(open[1]).focus();}}});
window.addEventListener("storage",()=>renderCompactSettings());

let lastAdminUsers=null,dirtyAdminFields=new Map(),lastSupportCount=0;

const managementCopy={
 ru:{subtitle:"Управление аккаунтами и правами доступа",search:"Поиск по имени, городу или ID",all:"Все",active:"Активные",blocked:"Заблокированные",deleted:"Архив",team:"Команда",owner:"Владелец",admin:"Администратор",moderator:"Модератор",none:"Пользователь",activeState:"Активен",blockedState:"Заблокирован",deletedState:"Удалён из приложения",block:"Заблокировать",unblock:"Разблокировать",delete:"Удалить аккаунт",assignAdmin:"Назначить администратором",assignModerator:"Назначить модератором",removeRole:"Снять полномочия",manage:"Управление",close:"Закрыть",reason:"Причина действия",apply:"Подтвердить",cancel:"Отмена",choose:"Выберите действие",orders:"Заказы",open:"Незавершённые",saved:"Изменения сохранены",obligations:"Удаление недоступно, пока имеются незавершённые заказы, остаток средств или задолженность. Сначала урегулируйте их.",archiveHint:"Вход будет закрыт. История заказов и финансовые записи останутся в архиве. Отменить удаление через админку нельзя.",blockHint:"Доступ и активные сессии будут отключены, анкета скрыта. Заказы и деньги не удаляются.",roleHint:"Сотрудник войдёт в админку со своим email и паролем. Финансовые решения остаются у владельца.",roleRemovedHint:"Доступ к админке будет отозван.",empty:"Пользователи не найдены",staffHint:"Доступ к финансам, настройкам платформы и назначению сотрудников предоставляется только владельцу.",confirm:"Подтвердить действие?",invalid:"Укажите причину (3–500 символов).",error:"Не удалось выполнить действие. Проверьте права и актуальность данных."},
 fi:{subtitle:"Tilien ja käyttöoikeuksien hallinta",search:"Hae nimellä, kaupungilla tai ID:llä",all:"Kaikki",active:"Aktiiviset",blocked:"Estetyt",deleted:"Arkisto",team:"Tiimi",owner:"Omistaja",admin:"Ylläpitäjä",moderator:"Moderaattori",none:"Käyttäjä",activeState:"Aktiivinen",blockedState:"Estetty",deletedState:"Poistettu sovelluksesta",block:"Estä",unblock:"Poista esto",delete:"Poista tili",assignAdmin:"Nimeä ylläpitäjäksi",assignModerator:"Nimeä moderaattoriksi",removeRole:"Poista käyttöoikeudet",manage:"Hallinta",close:"Sulje",reason:"Toimenpiteen peruste",apply:"Vahvista",cancel:"Peruuta",choose:"Valitse toimenpide",orders:"Tilaukset",open:"Keskeneräiset",saved:"Muutokset tallennettu",obligations:"Poisto ei ole mahdollista, jos tilauksia, saldoa tai velkaa on avoinna. Selvitä ne ensin.",archiveHint:"Kirjautuminen estetään. Tilaus- ja maksuhistoria säilytetään. Poistoa ei voi perua hallintapaneelista.",blockHint:"Istunnot suljetaan ja profiili piilotetaan. Tilauksia ja varoja ei poisteta.",roleHint:"Työntekijä kirjautuu omalla sähköpostilla ja salasanalla. Talouspäätökset kuuluvat omistajalle.",roleRemovedHint:"Hallintapaneelin käyttöoikeus poistetaan.",empty:"Käyttäjiä ei löytynyt",staffHint:"Talous, alustan asetukset ja henkilöstön nimeäminen kuuluvat omistajalle.",confirm:"Vahvistetaanko toimenpide?",invalid:"Anna peruste (3–500 merkkiä).",error:"Toimenpide epäonnistui. Tarkista käyttöoikeudet ja tiedot."},
 en:{subtitle:"Manage accounts and access permissions",search:"Search by name, city or ID",all:"All",active:"Active",blocked:"Blocked",deleted:"Archive",team:"Team",owner:"Owner",admin:"Administrator",moderator:"Moderator",none:"User",activeState:"Active",blockedState:"Blocked",deletedState:"Removed from application",block:"Block account",unblock:"Unblock account",delete:"Delete account",assignAdmin:"Assign administrator",assignModerator:"Assign moderator",removeRole:"Remove staff access",manage:"Manage",close:"Close",reason:"Reason for action",apply:"Confirm",cancel:"Cancel",choose:"Select action",orders:"Orders",open:"Unfinished",saved:"Changes saved",obligations:"Deletion is unavailable while orders, funds or debts remain outstanding. Resolve them first.",archiveHint:"Sign-in will be disabled. Order and financial history is retained. Deletion cannot be undone in the admin panel.",blockHint:"Access and active sessions will be revoked and the profile hidden. Orders and money are retained.",roleHint:"Staff use their own email and password. Financial decisions remain with the owner.",roleRemovedHint:"Administration access will be revoked.",empty:"No users found",staffHint:"Finances, platform settings and staff appointments are restricted to the owner.",confirm:"Confirm this action?",invalid:"Enter a reason (3–500 characters).",error:"Action failed. Check permissions and current data."}
};
const managementIcons={mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',overview:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8"/><circle cx="9.5" cy="7" r="4"/>',orders:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM9 12h6m-6 4h6"/>',disputes:'<path d="M12 3v17m-7 1h14M4 7h16M7 7 3 15h8L7 7Zm10 0-4 8h8l-4-8Z"/>',finance:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-5 5h2"/>',services:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>',analytics:'<path d="M4 20V4m0 16h16M9 15v-4m5 4V7m5 8v-6"/>',logs:'<path d="M7 5h14M7 12h14M7 19h14M3 5h.01M3 12h.01M3 19h.01"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',more:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>'};
Object.assign(managementIcons,{userPlus:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M19 8v8m-4-4h8"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',share:'<path d="M12 16V3m-4 4 4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/>'});
function adminIcon(key){if(key==="business"||key==="insurance")key="shield";const span=document.createElement("span");span.className="admin-nav-icon";span.setAttribute("aria-hidden","true");span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(managementIcons[key]||managementIcons.user)+'</svg>';return span;}
let adminAccess={role:"owner"},userSearch="",userFilter="all",openedUser=null,userAction="",userReason="";
const isOwner=()=>adminAccess.role==="owner";
const canManage=u=>!u.named_team&&u.account_state!=="deleted"&&u.id!==adminAccess.id&&(isOwner()||u.staff_role==="none");
function userManagement(container,users){
 const w=managementCopy[lang],nav=adminNavWords[lang],node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const subtitle=node("p",w.subtitle,"admin-subtitle"),counts=node("div",null,"user-counts"),tools=node("div",null,"user-toolbar"),list=node("div",null,"user-list");
 for(const [label,count,cls] of [[w.active,users.filter(u=>u.account_state==="active").length,"active"],[w.blocked,users.filter(u=>u.account_state==="blocked").length,"blocked"],[w.team,users.filter(u=>u.staff_role!=="none").length,"staff"]]){
  const c=node("div",null,"user-count "+cls);c.append(node("span",label),node("strong",String(count)));counts.append(c);
 }
 const search=node("input");search.type="search";search.placeholder=w.search;search.setAttribute("aria-label",w.search);search.value=userSearch;search.oninput=()=>{userSearch=search.value;draw();};
 const tabs=node("div",null,"user-filters");
 for(const k of ["all","active","blocked","team","deleted"]){const b=node("button",w[k]);b.type="button";b.dataset.userFilter=k;b.onclick=()=>{userFilter=k;draw();};tabs.append(b);}
 tools.append(search,tabs);container.append(subtitle,counts,tools,list);
 function draw(){
  for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.userFilter===userFilter));
  list.replaceChildren();
  const q=userSearch.trim().toLowerCase();
  const filtered=users.filter(u=>(userFilter==="all"||userFilter==="team"&&u.staff_role!=="none"||u.account_state===userFilter)&&[u.alias,u.city,u.id,"#"+u.id].some(v=>String(v??"").toLowerCase().includes(q)));
  if(!filtered.length){list.append(node("p",w.empty,"user-empty"));return;}
  for(const u of filtered){
   const card=node("article",null,"user-card"),top=node("div",null,"user-card-top"),avatar=node("div",null,"user-avatar");avatar.append(adminIcon(u.staff_role==="none"?"user":"shield"));
   const names=node("div",null,"user-names");names.append(node("strong",u.alias||"#"+u.id),node("small","#"+u.id+" · "+(u.city||"—")+" · "+(u.named_team?teamWords[lang].team:nav[u.pilot_role==="customer"?24:u.pilot_role==="helper"?25:26])));
   const status=node("span",w[u.account_state+"State"],"user-state "+u.account_state);
   top.append(avatar,names,status);card.append(top);
   const info=node("div",null,"user-meta");info.append(node("span",(u.staff_role==="owner"?teamWords[lang].owner:w[u.staff_role]),"user-role "+u.staff_role),node("span",w.orders+" "+u.orders_count),node("span",w.open+" "+u.active_orders));card.append(info);
   const identityWords={ru:{linked:"Связанный кабинет",link:"Связать кабинеты",choose:"Выберите аккаунт того же человека",reason:"На каком основании подтверждена принадлежность обоих аккаунтов?",confirm:"Подтверждаете, что оба кабинета принадлежат одному человеку? Связь постоянная в пилоте; существующие взаимные заказы или переписка не допускаются.",fail:"Связь не создана. Проверьте роли, активность аккаунтов и отсутствие взаимных заказов и переписки."},fi:{linked:"Yhdistetty tili",link:"Yhdistä tilit",choose:"Valitse saman henkilön tili",reason:"Miten tilien omistajuus on varmistettu?",confirm:"Vahvistatko, että tilit kuuluvat samalle henkilölle? Pilotissa yhteys on pysyvä; keskinäisiä tilauksia tai viestejä ei sallita.",fail:"Yhdistäminen epäonnistui. Tarkista roolit, tilit ja keskinäiset tilaukset ja viestit."},en:{linked:"Linked workspace",link:"Link workspaces",choose:"Choose the same person's other account",reason:"How was ownership of both accounts verified?",confirm:"Confirm both accounts belong to the same person. The pilot link is permanent; existing mutual orders or messages are not allowed.",fail:"Link failed. Check roles, active accounts and mutual orders or messages."}}[lang];
   if(u.linked_account)card.append(node("p",identityWords.linked+" #"+u.linked_account,"user-reason"));
   else if(isOwner()&&u.account_state==="active"&&u.verified&&["customer","helper"].includes(u.pilot_role)){
    const candidates=users.filter(x=>x.id!==u.id&&x.account_state==="active"&&x.verified&&!x.linked_account&&x.pilot_role===(u.pilot_role==="customer"?"helper":"customer"));
    if(candidates.length){const details=node("details",null,"user-action-form"),summary=node("summary",identityWords.link),select=node("select"),reason=node("textarea"),apply=node("button",identityWords.link,"user-confirm");
     select.add(new Option(identityWords.choose,""));for(const x of candidates)select.add(new Option("#"+x.id+" · "+(x.alias||"—"),String(x.id)));
     select.setAttribute("aria-label",identityWords.choose);reason.rows=2;reason.maxLength=500;reason.placeholder=identityWords.reason;reason.setAttribute("aria-label",identityWords.reason);apply.type="button";apply.disabled=true;
     const update=()=>{apply.disabled=!select.value||reason.value.trim().length<3;};select.onchange=reason.oninput=update;
     apply.onclick=async()=>{if(apply.disabled||!confirm(identityWords.confirm))return;apply.disabled=true;try{const other=Number(select.value);await api("admin/users/link-identity",{customer:u.pilot_role==="customer"?u.id:other,helper:u.pilot_role==="helper"?u.id:other,reason:reason.value.trim(),confirmed:true});supportNotice(w.saved);const fresh=await api("admin/users");lastAdminUsers=fresh;container.replaceChildren();userManagement(container,fresh);}catch{supportNotice(identityWords.fail);update();}};
     details.append(summary,select,reason,apply);card.append(details);}
   }
   if(u.moderation_reason)card.append(node("p",w.reason+": "+u.moderation_reason,"user-reason"));
   if(canManage(u)){
    const toggle=node("button",openedUser===u.id?w.close:w.manage,"user-manage");toggle.type="button";toggle.setAttribute("aria-expanded",String(openedUser===u.id));toggle.onclick=()=>{if(openedUser!==u.id&&userReason.trim()&&!confirm(w.cancel+"?"))return;openedUser=openedUser===u.id?null:u.id;userAction="";userReason="";draw();};card.append(toggle);
    if(openedUser===u.id){
     const form=node("div",null,"user-action-form"),select=node("select");select.setAttribute("aria-label",w.choose);select.add(new Option(w.choose,""));
     select.add(new Option(u.account_state==="active"?w.block:w.unblock,u.account_state==="active"?"block":"unblock"));
     if(isOwner()||adminAccess.role==="admin")select.add(new Option(w.delete,"delete"));
     if(isOwner()&&u.account_state==="active"&&u.verified&&u.pilot_role){if(u.staff_role!=="admin")select.add(new Option(w.assignAdmin,"admin"));if(u.staff_role!=="moderator")select.add(new Option(w.assignModerator,"moderator"));if(u.staff_role!=="none")select.add(new Option(w.removeRole,"none"));}
     select.value=userAction;const reason=node("textarea");reason.rows=2;reason.maxLength=500;reason.placeholder=w.reason;reason.setAttribute("aria-label",w.reason);reason.value=userReason;
     const explanation=node("p","","user-action-hint"),apply=node("button",w.apply,"user-confirm"),cancel=node("button",w.cancel,"user-cancel"),actions=node("div",null,"user-action-buttons");
     const update=()=>{userAction=select.value;userReason=reason.value;explanation.textContent=select.value==="delete"?w.archiveHint:select.value==="block"?w.blockHint:select.value==="none"?w.roleRemovedHint:["admin","moderator"].includes(select.value)?w.roleHint:"";apply.disabled=!select.value||reason.value.trim().length<3;apply.classList.toggle("danger",select.value==="delete"||select.value==="block");};
     select.onchange=update;reason.oninput=update;update();
     apply.type=cancel.type="button";cancel.onclick=()=>{openedUser=null;userAction="";userReason="";draw();};
     apply.onclick=async()=>{if(!select.value||reason.value.trim().length<3)return;const label=select.options[select.selectedIndex]?.text||"";if(!confirm(label+" — #"+u.id+"?\n"+explanation.textContent))return;apply.disabled=true;cancel.disabled=true;select.disabled=reason.disabled=true;try{await api("admin/users/manage",{id:u.id,action:select.value,reason:reason.value.trim()});openedUser=null;userAction="";userReason="";supportNotice(w.saved);const fresh=await api("admin/users");lastAdminUsers=fresh;container.replaceChildren();userManagement(container,fresh);}catch(err){supportNotice(err.message==="409"?w.obligations:w.error);cancel.disabled=select.disabled=reason.disabled=false;update();}};
     actions.append(cancel,apply);form.append(select,reason,explanation,actions);card.append(form);
    }
   }
   list.append(card);
  }
 }
 draw();
}
// Administrative workspace draft. Legal revisions are NOT published to customers.
const teamWords={
 ru:{team:"Команда",legal:"Юридические документы",chat:"Переписка администрации",name:"Имя",login:"Логин",pass:"Новый пароль (16+ символов)",repeat:"Повторите пароль",ownerSetup:"Настроить личный вход владельца",warn:"После настройки прежний общий пароль перестанет работать, все старые сессии владельца будут закрыты. Сохраните новый пароль в менеджере паролей.",confirm:"Подтверждаю переход на личный вход",invite:"Создать приглашение администратору",copy:"Копировать ссылку",revoke:"Отозвать доступ",refresh:"Обновить",error:"Не удалось выполнить действие. Проверьте данные, права или обновите страницу.",done:"Сохранено",owner:"Владелец",admin:"Администратор",active:"Активен",disabled:"Доступ отозван",pending:"Приглашён",expired:"Истёк",self:"Вы",noPeer:"Нет второго активного участника.",send:"Отправить",text:"Сообщение",docs:["Пользовательское соглашение","Политика конфиденциальности","Договор заказа","Учебное страхование","Отмена и неявка","Споры и компенсации","Условия раннего доступа","Льгота тестировщиков","Условия помощи с животными","Условия помощи на дому","Ограниченные услуги","Бесплатная помощь","Согласие на учебную оплату"],title:"Заголовок",body:"Текст документа",consent:"Текст согласия рядом с галочкой",save:"Сохранить новую редакцию",preview:"Предпросмотр",history:"История редакций",draft:"Черновик — не показан пользователям",source:"Текущий исходный текст",publish:"Утвердить и опубликовать (следующий этап)",leave:"Отбросить несохранённые изменения?",note:"Сохранение не изменяет ранее принятые или текущие пользовательские условия. Публикация будет подключена только после проверки связей документов и согласия."},
 fi:{team:"Tiimi",legal:"Oikeudelliset asiakirjat",chat:"Ylläpidon viestit",name:"Nimi",login:"Tunnus",pass:"Uusi salasana (16+ merkkiä)",repeat:"Toista salasana",ownerSetup:"Määritä omistajan oma tunnus",warn:"Vanha yhteinen salasana ja istunnot poistuvat käytöstä. Tallenna uusi salasana salasananhallintaan.",confirm:"Vahvistan henkilökohtaisen tunnuksen",invite:"Kutsu ylläpitäjä",copy:"Kopioi linkki",revoke:"Peru käyttöoikeus",refresh:"Päivitä",error:"Toiminto epäonnistui. Tarkista tiedot tai käyttöoikeudet.",done:"Tallennettu",owner:"Omistaja",admin:"Ylläpitäjä",active:"Aktiivinen",disabled:"Peruttu",pending:"Kutsuttu",expired:"Vanhentunut",self:"Sinä",noPeer:"Ei toista aktiivista jäsentä.",send:"Lähetä",text:"Viesti",docs:["Käyttöehdot","Tietosuoja","Tilaussopimus","Vakuutusharjoitus","Peruutus ja poissaolo","Riidat ja korvaukset","Ennakkokäytön ehdot","Testaajan etu","Eläinten hoito","Kotiapu","Rajoitetut palvelut","Maksuton apu","Testimaksun hyväksyntä"],title:"Otsikko",body:"Asiakirjan teksti",consent:"Hyväksyntäruudun teksti",save:"Tallenna uusi versio",preview:"Esikatselu",history:"Versiohistoria",draft:"Luonnos – ei näy käyttäjille",source:"Nykyinen lähdeteksti",publish:"Hyväksy ja julkaise (seuraava vaihe)",leave:"Hylätäänkö tallentamattomat muutokset?",note:"Tallennus ei muuta aiemmin hyväksyttyjä eikä nykyisiä käyttöehtoja. Julkaisu kytketään vasta hyväksyntäprosessin tarkistuksen jälkeen."},
 en:{team:"Team",legal:"Legal documents",chat:"Administration messages",name:"Name",login:"Username",pass:"New password (16+ characters)",repeat:"Repeat password",ownerSetup:"Set up personal owner login",warn:"The old shared password and owner sessions will be revoked. Store the new password in a password manager.",confirm:"Confirm personal login setup",invite:"Invite administrator",copy:"Copy link",revoke:"Revoke access",refresh:"Refresh",error:"Action failed. Check the details or permissions and refresh.",done:"Saved",owner:"Owner",admin:"Administrator",active:"Active",disabled:"Revoked",pending:"Invited",expired:"Expired",self:"You",noPeer:"No second active member.",send:"Send",text:"Message",docs:["User agreement","Privacy notice","Order agreement","Insurance exercise","Cancellation and no-show","Disputes and compensation","Early-access terms","Tester benefit","Animal assistance","Home assistance","Restricted services","Free assistance","Simulated payment consent"],title:"Title",body:"Document text",consent:"Consent checkbox text",save:"Save new revision",preview:"Preview",history:"Revision history",draft:"Draft – not visible to users",source:"Current source text",publish:"Approve and publish (next phase)",leave:"Discard unsaved changes?",note:"Saving does not alter current or previously accepted user terms. Publication will be connected after document and consent integration is verified."}
};
const legalKeys=["terms","privacy","order","insurance","cancellation","disputes","tester_terms","tester_benefit","order_animal","order_home","order_restricted","order_free","insurance_payment"];
const teamNode=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e;};
const teamInput=(type="text")=>{const e=teamNode(type==="textarea"?"textarea":"input");if(type!=="textarea")e.type=type;return e;};
let teamPasswordSequence=0;
function teamLabel(text,input){
 const e=teamNode("label",text);
 if(input.type!=="password"){e.append(input);return e;}
 const field=teamNode("div"),row=teamNode("div"),button=teamNode("button");
 input.id=input.id||"admin-password-"+(++teamPasswordSequence);e.htmlFor=input.id;
 row.style.cssText="display:flex;align-items:center;gap:6px;min-width:0";
 input.style.cssText="flex:1 1 0;min-width:0;width:100%";
 button.type="button";button.className="password-visibility";button.style.cssText="flex:0 0 44px;width:44px;height:44px;min-height:44px;padding:0;display:grid;place-items:center";
 button.setAttribute("aria-controls",input.id);
 const words={ru:["Показать пароль","Скрыть пароль"],fi:["Näytä salasana","Piilota salasana"],en:["Show password","Hide password"]}[lang]||["Show password","Hide password"];
 const render=()=>{const shown=input.type==="text";button.setAttribute("aria-pressed",String(shown));button.setAttribute("aria-label",words[shown?1:0]);button.title=words[shown?1:0];button.innerHTML=shown?"<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m3 3 18 18M10.6 5.1A12 12 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.4 6.4C3.6 8.5 2 12 2 12s3.5 7 10 7a11 11 0 0 0 4.1-.8\"/><path d=\"M10 10a3 3 0 0 0 4 4\"/></svg>":"<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>";};
 button.addEventListener("click",()=>{input.type=input.type==="password"?"text":"password";render();});
 render();row.append(input,button);field.append(e,row);return field;
}
function teamButton(text,fn,status){const b=teamNode("button",text);b.type="button";b.onclick=async()=>{b.disabled=true;try{await fn();}catch{status.textContent=teamWords[lang].error;}finally{if(b.isConnected)b.disabled=false;}};return b;}
const testRoleWords={
 ru:{title:"Быстрый вход для тестирования",customer:"Открыть как заказчик",helper:"Открыть как исполнитель",hint:"У вас свои два учебных профиля. Открывается новая вкладка без ввода пароля. Админка остаётся открытой. На одном браузерном профиле одновременно активна только одна пользовательская роль.",first:"При первом входе создаются два учебных профиля и начисляется 200 условных евро заказчику.",setup:"Сначала настройте персональный административный вход.",blocked:"Разрешите открытие новой вкладки в браузере.",terms:"Принимаю условия использования учебных профилей",privacy:"Ознакомился с информацией о конфиденциальности",ready:"Согласие необходимо только при первом создании профилей.",failed:"Не удалось открыть учебный профиль. Проверьте сессию и попробуйте ещё раз."},
 fi:{title:"Nopea testikirjautuminen",customer:"Avaa tilaajana",helper:"Avaa auttajana",hint:"Sinulla on kaksi omaa testiprofiilia. Uusi välilehti avautuu ilman salasanaa. Ylläpito pysyy auki. Yhdessä selainprofiilissa voi olla vain yksi käyttäjärooli aktiivisena kerrallaan.",first:"Ensimmäisellä kerralla luodaan kaksi testiprofiilia ja tilaaja saa 200 kuvitteellista euroa.",setup:"Määritä ensin henkilökohtainen ylläpitotunnus.",blocked:"Salli uuden välilehden avaaminen selaimessa.",terms:"Hyväksyn testiprofiilien käyttöehdot",privacy:"Olen tutustunut tietosuojatietoihin",ready:"Hyväksyntä tarvitaan vain profiileja luotaessa.",failed:"Testiprofiilia ei voitu avata. Tarkista istunto ja yritä uudelleen."},
 en:{title:"Quick test access",customer:"Open as customer",helper:"Open as helper",hint:"You have two personal test profiles. A new tab opens without entering a password. Administration stays open. Only one user role can be active per browser profile at a time.",first:"On first use, two test profiles are created and the customer receives 200 simulated euros.",setup:"Set up your personal administration login first.",blocked:"Allow a new tab in your browser.",terms:"I accept the test-profile terms",privacy:"I acknowledge the privacy notice",ready:"Consent is only needed when the profiles are first created.",failed:"Could not open the test profile. Check your session and try again."}
};
function testRolePanel(data,status){
 const w=testRoleWords[lang],root=teamNode("section"),terms=teamInput("checkbox"),privacy=teamInput("checkbox"),actions=teamNode("div");
 const extra={ru:{check:"Отметьте оба согласия, чтобы открыть личный тестовый кабинет.",same:"Открыть в этой вкладке",loading:"Подключаем личный тестовый кабинет…",success:"Кабинет открыт. Вернуться в админку можно по прежней ссылке.",blocked:"Браузер заблокировал новую вкладку. Выберите вход в этой вкладке.",expired:"Сессия истекла. Войдите в админку заново.",denied:"Нет доступа к личному тестовому кабинету. Проверьте персональный вход и статус обоих профилей.",conflict:"Сервер не смог подготовить тестовый кабинет. Обновите раздел «Команда» и повторите.",network:"Не удалось связаться с сервером. Проверьте сеть и повторите.",setup:"Войдите под персональным административным логином."},fi:{check:"Hyväksy molemmat ehdot ennen testiprofiilin avaamista.",same:"Avaa tässä välilehdessä",loading:"Avataan oma testiprofiili…",success:"Profiili avattu. Palaa ylläpitoon entisellä osoitteella.",blocked:"Selain esti uuden välilehden. Valitse avaaminen tässä välilehdessä.",expired:"Istunto vanheni. Kirjaudu uudelleen ylläpitoon.",denied:"Ei käyttöoikeutta. Tarkista henkilökohtainen kirjautuminen ja profiilien tila.",conflict:"Testiprofiilia ei voitu valmistella. Päivitä tiiminäkymä ja yritä uudelleen.",network:"Yhteys epäonnistui. Tarkista verkko ja yritä uudelleen.",setup:"Kirjaudu henkilökohtaisella ylläpitotunnuksella."},en:{check:"Accept both acknowledgements before opening your personal test profile.",same:"Open in this tab",loading:"Opening your personal test profile…",success:"Profile opened. Return to administration using the usual link.",blocked:"The browser blocked a new tab. Choose to open in this tab.",expired:"Session expired. Sign in to administration again.",denied:"Access denied. Check personal sign-in and both profile states.",conflict:"Could not prepare the test profile. Refresh Team and retry.",network:"Could not reach the server. Check your connection and retry.",setup:"Sign in with your personal administration credentials."}}[lang];
 const local=teamNode("p");local.id="adminTestRoleStatus";local.setAttribute("role","status");local.setAttribute("aria-live","polite");local.style.cssText="overflow-wrap:anywhere;min-height:1.5em;margin:.5rem 0";
 root.id="adminTestRoles";root.append(teamNode("h2",w.title),teamNode("p",w.hint));
 if(!adminAccess.team&&!data.named_owner){root.append(teamNode("p",w.setup));return root;}
 if(!data.test_pair){
  const copy=data.test_terms.registrationCopy[lang],doc=teamNode("details");doc.append(teamNode("summary",copy.termsTitle),...copy.terms.map(t=>teamNode("p",t)),teamNode("h3",copy.privacyTitle),teamNode("p",copy.privacy));
  root.append(teamNode("p",w.first),doc,teamLabel(copy.accept,terms),teamLabel(copy.acknowledge,privacy),teamNode("p",w.ready));
 }
 let busy=false;
 const same=teamInput("checkbox");same.id="adminTestSameTab";root.append(teamLabel(extra.same,same));
 function report(message){local.textContent=message;}
 function update(){const ready=!!data.test_pair||terms.checked&&privacy.checked;for(const x of actions.querySelectorAll("button"))x.disabled=busy||!ready;if(!busy&&!ready)report(extra.check);else if(local.textContent===extra.check)report("");}
 terms.addEventListener("change",update);privacy.addEventListener("change",update);
 for(const role of ["customer","helper"]){
  const b=teamNode("button",w[role]);b.type="button";b.dataset.testRole=role;
  b.onclick=async()=>{
   if(busy)return;if(!data.test_pair&&(!terms.checked||!privacy.checked)){report(extra.check);return;}
   const current=same.checked;
   let tab=null;
   if(!current){try{tab=window.open("about:blank","_blank");}catch{}if(!tab){report(extra.blocked);return;}try{tab.opener=null;}catch{}}
   busy=true;update();report(extra.loading);
   try{
    const result=await api("admin/team/test-role",{role,language:lang,acceptTerms:terms.checked,ackPrivacy:privacy.checked,termsVersion:data.test_terms.termsVersion,privacyVersion:data.test_terms.privacyVersion});
    if(!result.ok||result.role!==role)throw Error("unexpected");
    // Login is complete. Refreshing the team list must never close a valid user tab.
    data.test_pair=data.test_pair||{};terms.disabled=privacy.disabled=true;
    if(current){location.assign(location.origin+"/");return;}
    if(tab.closed){report(extra.blocked);return;}
    tab.location.replace(location.origin+"/");report(extra.success);
   }catch(err){try{tab?.close();}catch{}report(err.message==="401"?extra.expired:err.message==="403"?extra.denied:err.message==="409"?extra.conflict:extra.network);}
   finally{busy=false;update();}
  };actions.append(b);
 }
 root.append(actions,local);update();return root;
}
const recoveryWords={ru:{title:"Резервный код владельца",hint:"Сохраните этот код отдельно от пароля, лучше в менеджере паролей. Для восстановления понадобятся прежний общий пароль и этот код. Не передавайте код администратору.",saved:"Я сохранил резервный код",change:"Создать новый резервный код",current:"Действующий личный пароль",ready:"Резервный код настроен"},fi:{title:"Omistajan palautuskoodi",hint:"Tallenna koodi erillään salasanasta. Palautukseen tarvitaan vanha yhteinen salasana ja tämä koodi. Älä jaa koodia ylläpitäjälle.",saved:"Olen tallentanut palautuskoodin",change:"Luo uusi palautuskoodi",current:"Nykyinen henkilökohtainen salasana",ready:"Palautuskoodi on määritetty"},en:{title:"Owner recovery code",hint:"Store this code separately from your password. Recovery requires the old shared password and this code. Never share the code with an administrator.",saved:"I have saved the recovery code",change:"Create new recovery code",current:"Current personal password",ready:"Recovery code configured"}};
function recoveryControls(){const w=recoveryWords[lang],code=teamInput(),saved=teamInput("checkbox"),box=teamNode("section");code.readOnly=true;code.value=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,"0")).join("");box.append(teamNode("h3",w.title),teamNode("p",w.hint),code,teamLabel(w.saved,saved));return {box,code,saved};}
const incidentWords={
 ru:{reset:"Восстановить вход администратора",explain:"Старый пароль и все сессии будут отключены. Передайте новую одноразовую ссылку лично после проверки личности. Она действует 1 час.",password:"Ваш личный пароль владельца",confirm:"Отключить старый доступ и создать ссылку",copy:"Копировать ссылку восстановления",cancel:"Отозвать ссылку и оставить доступ заблокированным"},
 fi:{reset:"Palauta ylläpitäjän käyttöoikeus",explain:"Vanha salasana ja istunnot poistetaan käytöstä. Anna kertakäyttöinen linkki henkilöllisyyden varmistamisen jälkeen. Linkki on voimassa tunnin.",password:"Omistajan henkilökohtainen salasana",confirm:"Sulje vanha käyttöoikeus ja luo linkki",copy:"Kopioi palautuslinkki",cancel:"Peru linkki ja pidä käyttöoikeus suljettuna"},
 en:{reset:"Recover administrator access",explain:"The old password and all sessions will be disabled. Share the one-time link privately after verifying identity. It expires in one hour.",password:"Your personal owner password",confirm:"Disable old access and create link",copy:"Copy recovery link",cancel:"Revoke link and keep access disabled"}
};
function incidentControls(m,status,refresh){
 const w=incidentWords[lang],details=teamNode("details"),pass=teamInput("password"),link=teamInput(),check=teamInput("checkbox");
 pass.autocomplete="current-password";link.readOnly=true;link.hidden=true;
 const copy=teamButton(w.copy,()=>navigator.clipboard.writeText(link.value),status);copy.hidden=true;
 details.append(teamNode("summary",w.reset),teamNode("p",w.explain),teamLabel(w.password,pass),teamLabel(w.confirm,check),teamButton(w.confirm,async()=>{
  if(!check.checked||pass.value.length<16)throw Error("confirmation");
  const r=await api("admin/team/reset",{login:m.login,password:pass.value,confirm:true});pass.value="";check.checked=false;
  link.value=location.origin+"/admin#team-invite="+r.token;link.hidden=copy.hidden=false;status.textContent=w.explain;
 },status),link,copy,teamButton(w.cancel,async()=>{if(confirm(w.cancel+"?")){await api("admin/team/revoke",{login:m.login});link.value="";await refresh();}},status));return details;
}
function teamPanel(){
 const w=teamWords[lang],root=teamNode("section"),status=teamNode("p"),content=teamNode("div");root.id="adminTeamPanel";root.className="team-workspace";status.setAttribute("role","status");root.append(status,content);
 async function load(){
  const data=await api("admin/team/list");content.replaceChildren();
  content.append(testRolePanel(data,status));
  for(const m of data.members){const card=teamNode("section"),role=w[m.role];card.append(teamNode("strong",m.display_name+" · "+role+(m.id===data.self?" · "+w.self:"")),teamNode("p",(m.login||"—")+" · "+(m.enabled?w.active:w.disabled)));if(isOwner()&&m.role==="admin"&&m.enabled)card.append(teamButton(w.revoke,async()=>{if(confirm(w.revoke+" "+m.display_name+"?")){await api("admin/team/revoke",{login:m.login});await load();}},status));if(isOwner()&&m.role==="admin"&&m.login)card.append(incidentControls(m,status,load));content.append(card);}
  if(!isOwner())return;
  if(!data.named_owner){
   const form=teamNode("section"),login=teamInput(),name=teamInput(),pass=teamInput("password"),repeat=teamInput("password"),check=teamInput("checkbox");
   const rec=recoveryControls();login.autocomplete="username";pass.autocomplete=repeat.autocomplete="new-password";login.placeholder="owner";form.append(teamNode("h2",w.ownerSetup),teamNode("p",w.warn),teamLabel(w.name,name),teamLabel(w.login,login),teamLabel(w.pass,pass),teamLabel(w.repeat,repeat),rec.box,teamLabel(w.confirm,check),teamButton(w.ownerSetup,async()=>{if(!check.checked||!rec.saved.checked||pass.value!==repeat.value||pass.value.length<16)throw Error("password");await api("admin/team/owner",{login:login.value.trim().toLowerCase(),display_name:name.value.trim(),password:pass.value,confirm:true,recovery_code:rec.code.value,recovery_saved:true});pass.value=repeat.value=rec.code.value="";status.textContent=w.done;await load();},status));content.append(form);return;
  }
  const rw=recoveryWords[lang],recovery=teamNode("details"),rec=recoveryControls(),current=teamInput("password");current.autocomplete="current-password";recovery.append(teamNode("summary",data.recovery_configured?rw.ready:rw.title),rec.box,teamLabel(rw.current,current),teamButton(rw.change,async()=>{if(!rec.saved.checked)throw Error("save recovery code");await api("admin/team/recovery",{password:current.value,recovery_code:rec.code.value,recovery_saved:true});current.value=rec.code.value="";status.textContent=w.done;await load();},status));content.append(recovery);
  for(const i of data.invites.filter(i=>!i.used_at&&!i.revoked_at)){const row=teamNode("section");row.append(teamNode("strong",i.display_name+" · "+i.login),teamNode("p",(i.expires>Date.now()?w.pending:w.expired)+" · "+new Date(i.expires).toLocaleString(lang)),teamButton(w.revoke,async()=>{await api("admin/team/revoke",{login:i.login});await load();},status));content.append(row);}
  const form=teamNode("section"),login=teamInput(),name=teamInput(),result=teamInput(),copy=teamButton(w.copy,()=>navigator.clipboard.writeText(result.value),status);result.readOnly=true;result.hidden=copy.hidden=true;login.placeholder="nail";
  form.append(teamNode("h2",w.invite),teamLabel(w.name,name),teamLabel(w.login,login),teamButton(w.invite,async()=>{const r=await api("admin/team/invite",{login:login.value.trim().toLowerCase(),display_name:name.value.trim()});result.value=location.origin+"/admin#team-invite="+r.token;result.hidden=copy.hidden=false;status.textContent=w.done;},status),result,copy);content.append(form);
 }
 root.prepend(teamButton(w.refresh,load,status));root.load=()=>load().catch(()=>status.textContent=w.error);return root;
}
function teamChatPanel(){
 const w=teamWords[lang],root=teamNode("section"),status=teamNode("p"),peer=teamNode("select"),history=teamNode("div"),input=teamInput("textarea");root.className="team-workspace";root.id="adminTeamChat";input.maxLength=2000;let self,request=0;
 const read=async()=>{const id=Number(peer.value);if(!id)return;const req=++request,r=await api("admin/team/messages?recipient="+id);if(req!==request)return;history.replaceChildren();for(const m of r.items){const p=teamNode("section");p.append(teamNode("strong",(m.sender===self?w.self:peer.selectedOptions[0]?.textContent)+" · "+new Date(m.created).toLocaleString(lang)),teamNode("p",m.body));history.append(p);}};
 root.append(status,peer,teamButton(w.refresh,read,status),history,teamLabel(w.text,input),teamButton(w.send,async()=>{const id=Number(peer.value);if(!id||!input.value.trim())return;await api("admin/team/messages",{recipient:id,body:input.value});input.value="";await read();},status));peer.onchange=()=>read().catch(()=>status.textContent=w.error);
 root.load=async()=>{try{const data=await api("admin/team/list");self=data.self;peer.replaceChildren(...data.members.filter(m=>m.id!==self&&m.enabled).map(m=>new Option(m.display_name,m.id)));if(!peer.options.length){status.textContent=w.noPeer;return;}status.textContent="";await read();}catch{status.textContent=w.error;}};return root;
}
const legalMarketWords={
 ru:{country:"Страна",document:"Документ",language:"Язык документа",empty:"Для этой страны и языка пока нет черновика.",loading:"Загрузка…",unsaved:"Не сохранено",retry:"Загрузить заново",discard:"Загрузить сохранённую версию и сбросить правки в этом документе?",conflict:"Этот черновик изменился или не прошёл проверку. Ваш текст пока остался в редакторе.",required:"Заполните заголовок и текст."},
 fi:{country:"Maa",document:"Asiakirja",language:"Asiakirjan kieli",empty:"Tälle maalle ja kielelle ei vielä ole luonnosta.",loading:"Ladataan…",unsaved:"Ei tallennettu",retry:"Lataa uudelleen",discard:"Ladataanko tallennettu versio ja hylätäänkö tämän asiakirjan muutokset?",conflict:"Luonnos on muuttunut tai tarkistus epäonnistui. Tekstisi on yhä editorissa.",required:"Täytä otsikko ja teksti."},
 en:{country:"Country",document:"Document",language:"Document language",empty:"There is no draft for this country and language yet.",loading:"Loading…",unsaved:"Not saved",retry:"Reload",discard:"Load the saved version and discard edits to this document?",conflict:"This draft changed or could not be validated. Your text remains in the editor.",required:"Enter a title and body."}
};
function legalPanel(){
 const w=teamWords[lang],mw=legalMarketWords[lang],root=teamNode("section"),status=teamNode("p"),country=teamNode("select"),kind=teamNode("select"),language=teamNode("select"),title=teamInput(),body=teamInput("textarea"),consent=teamInput(),preview=teamNode("section"),archive=teamNode("div");
 root.id="adminLegalPanel";root.className="team-workspace";status.setAttribute("role","status");body.rows=14;title.maxLength=200;body.maxLength=12000;consent.maxLength=500;
 const names=typeof Intl.DisplayNames==="function"?new Intl.DisplayNames([lang],{type:"region"}):null;
 country.replaceChildren(...LEGAL_COUNTRIES.map(c=>[c,names?.of(c)||c]).sort((a,b)=>a[1].localeCompare(b[1],lang)).map(([c,label])=>new Option(label,c)));
 country.value="FI";kind.replaceChildren(...legalKeys.map((k,i)=>new Option(w.docs[i],k)));language.replaceChildren(...["fi","ru","en"].map(k=>new Option(k.toUpperCase(),k)));language.value=lang;
 const fields=[title,body,consent],selectors=[country,kind,language],pending=new Map();
 let active=null,request=0,saving=false;
 const paint=()=>{preview.replaceChildren(teamNode("h2",title.value),teamNode("p",body.value));if(consent.value){const check=teamInput("checkbox");check.disabled=true;preview.append(teamLabel(consent.value,check));}};
 const setEditable=enabled=>{for(const f of fields)f.disabled=!enabled;save.disabled=!enabled;};
 const tuple=()=>({country:country.value,key:kind.value,language:language.value});
 const id=({country,key,language})=>[country,key,language].join(":");
 for(const field of fields)field.oninput=()=>{
  if(!active)return;
  pending.set(active.id,{expected:active.expected,title:title.value,body:body.value,consent_label:consent.value});
  status.textContent=mw.unsaved;paint();
 };
 async function read(){
  if(saving)return;
  const req=++request,scope=tuple(),slot=id(scope);
  active=null;setEditable(false);retry.hidden=true;status.textContent=mw.loading;
  for(const field of fields)field.value="";
  archive.replaceChildren();paint();
  try{
   const r=await api("admin/legal-drafts?"+new URLSearchParams(scope));
   if(req!==request)return;
   if(r.country!==scope.country||r.key!==scope.key||r.language!==scope.language)throw Error("scope");
   const revision=r.drafts[0]?.revision??0,local=pending.get(slot);
   const v=local||r.drafts[0]||r.source||{};
   active={...scope,id:slot,expected:local?.expected??revision};title.value=v.title??w.docs[legalKeys.indexOf(scope.key)];body.value=v.body??"";consent.value=v.consent_label??"";
   const stale=!!local&&local.expected!==revision;
   status.textContent=stale?mw.conflict:local?mw.unsaved:revision?w.draft+" · v"+revision:r.source?w.source+(r.source.version?" · "+r.source.version:""):mw.empty;
   retry.hidden=!stale;
   for(const item of r.drafts){const d=teamNode("details");d.append(teamNode("summary","v"+item.revision+" · "+new Date(item.created).toLocaleString(lang)+" · #"+item.author),teamNode("h3",item.title),teamNode("p",item.body),teamNode("p",item.consent_label),teamNode("small",item.document_hash));archive.append(d);}
   paint();setEditable(true);if(stale)save.disabled=true;
  }catch{if(req===request){status.textContent=w.error;retry.hidden=false;}}
 }
 const save=teamNode("button",w.save);save.type="button";
 save.onclick=async()=>{
  if(!active||saving)return;
  const {id:slot,...scope}=active;
  if(!title.value.trim()||!body.value.trim()){status.textContent=mw.required;return;}
  saving=true;setEditable(false);for(const select of selectors)select.disabled=true;
  try{
   const r=await api("admin/legal-drafts",{...scope,title:title.value,body:body.value,consent_label:consent.value});
   if(id(r)!==slot||r.revision!==scope.expected+1||r.published!==false)throw Error("save");
   pending.delete(slot);
  }catch(err){
   setEditable(true);status.textContent=err.message==="409"?mw.conflict:w.error;retry.hidden=false;
   if(err.message==="409")save.disabled=true;
   return;
  }finally{saving=false;for(const select of selectors)select.disabled=false;}
  await read();
 };
 const retry=teamNode("button",mw.retry);retry.type="button";retry.hidden=true;retry.onclick=()=>{
  const slot=id(tuple());
  // If a load failed while switching, retry without throwing away buffered edits.
  if(active&&pending.has(slot)){if(!confirm(mw.discard))return;pending.delete(slot);}
  void read();
 };
 for(const selector of selectors)selector.onchange=read;
 const publish=teamNode("button",w.publish);publish.type="button";publish.disabled=true;
 root.append(teamLabel(mw.country,country),teamNode("p",w.note),teamLabel(mw.document,kind),teamLabel(mw.language,language),status,retry,teamLabel(w.title,title),teamLabel(w.body,body),teamLabel(w.consent,consent),save,teamNode("h2",w.preview),preview,teamNode("h2",w.history),archive,publish);
 setEditable(false);root.load=read;root.hasDraft=()=>pending.size>0||saving;return root;
}
const backupWords={ru:{title:"Резервные копии",create:"Создать резервную копию",refresh:"Обновить список",warning:"Экспорт базы может временно остановить запросы. Запускайте в период низкой нагрузки. Восстановление сначала в отдельную базу; рабочая база не перезаписывается из этого меню.",off:"Хранилище и служба резервного копирования ещё не подключены.",empty:"Нет подтверждённых резервных копий.",queued:"Запрошена копия:",status:"Проверить статус",verify:"Восстановление не проверено",version:"Версия кода",unknown:"Не зафиксирована",error:"Операция недоступна. Проверьте конфигурацию Cloudflare.",lock:"Экспорт заблокирован текущей операцией.",confirm:"Создать резервную копию? Возможна временная недоступность базы.",restore:"Восстановление — инструкция владельца",guide:"Создайте отдельную D1, импортируйте архив и проверьте данные, версии и ключи. Переключение рабочей базы только после отдельного подтверждения."},fi:{title:"Varmuuskopiot",create:"Luo varmuuskopio",refresh:"Päivitä luettelo",warning:"Vienti voi estää tietokantakyselyt hetkeksi. Käytä hiljaisena aikana. Palauta ensin erilliseen tietokantaan.",off:"Varmuuskopiointipalvelua ja tallennustilaa ei ole kytketty.",empty:"Ei vahvistettuja varmuuskopioita.",queued:"Kopio pyydetty:",status:"Tarkista tila",verify:"Palautusta ei ole tarkistettu",version:"Koodiversio",unknown:"Ei tallennettu",error:"Toiminto ei ole käytettävissä. Tarkista Cloudflare-asetukset.",lock:"Vienti on lukittu.",confirm:"Luodaanko kopio? Tietokanta voi olla hetken poissa käytöstä.",restore:"Omistajan palautusohje",guide:"Luo erillinen D1, tuo arkisto ja tarkista tiedot, versiot ja avaimet. Vaihda tuotantotietokanta vasta erillisen hyväksynnän jälkeen."},en:{title:"Backups",create:"Create backup",refresh:"Refresh list",warning:"Export may temporarily block database queries. Run during low traffic. Restore into a separate database first; this menu never overwrites the active database.",off:"Backup service and storage are not connected.",empty:"No confirmed backups.",queued:"Backup requested:",status:"Check status",verify:"Restore not verified",version:"Source revision",unknown:"Not recorded",error:"Operation unavailable. Check Cloudflare configuration.",lock:"An export lock is active.",confirm:"Create a backup? Database access may be temporarily interrupted.",restore:"Owner recovery instructions",guide:"Create a separate D1, import the archive, verify data, versions and keys. Switch the live database only after separate approval."}};
function backupPanel(){
 const w=backupWords[lang],root=teamNode("section"),status=teamNode("p"),items=teamNode("div"),jobStatus=teamNode("p");root.className="team-workspace";root.id="adminBackups";status.setAttribute("role","status");let job=null;
 const create=teamButton(w.create,async()=>{if(!confirm(w.confirm))return;const r=await api("admin/backups/create",{confirm:true});job=r.id;jobStatus.textContent=w.queued+" "+job;check.hidden=false;},status);create.hidden=true;
 const check=teamButton(w.status,async()=>{if(!job)return;const r=await api("admin/backups/status?id="+encodeURIComponent(job));jobStatus.textContent=job+" · "+r.state;if(r.state==="saved")await load();},status);check.hidden=true;
 async function load(){try{const r=await api("admin/backups");create.hidden=!r.configured;create.disabled=!!r.locked;status.textContent=r.locked?w.lock:"";items.replaceChildren();if(!r.items.length)items.append(teamNode("p",w.empty));for(const b of r.items){const e=teamNode("section");e.append(teamNode("strong",b.id),teamNode("p",new Date(b.created_at).toLocaleString(lang)+" · "+(b.database_bytes/1048576).toFixed(2)+" MB"),teamNode("p",w.version+": "+(b.source_revision||w.unknown)),teamNode("p",w.verify));items.append(e);}}catch{create.hidden=true;status.textContent=w.off;}}
 root.append(teamNode("p",w.warning),status,teamButton(w.refresh,load,status),create,jobStatus,check,items,teamNode("h2",w.restore),teamNode("p",w.guide));root.load=load;return root;
}
function teamPage(key,panel){
 const page=teamNode("div");page.dataset.adminScreen=key;page.hidden=true;page.append(teamNode("h1",teamWords[lang][key]),panel);return page;
}
const isTeamAdmin=()=>adminAccess.role==="owner"||adminAccess.team===true;
const staffPages=()=>isTeamAdmin()?["users","team","legal","chat","settings"]:["users","settings"];
function renderStaff(users){
 const panel=el("panel"),w=managementCopy[lang],page=document.createElement("div");page.dataset.adminScreen="users";const h=document.createElement("h1");h.textContent=adminNavWords[lang][1];const content=document.createElement("div");userManagement(content,users);page.append(h,content);
 const settings=document.createElement("div");settings.dataset.adminScreen="settings";const sh=document.createElement("h1");sh.textContent=adminNavWords[lang][8];const note=document.createElement("p");note.textContent=w.staffHint;note.className="admin-subtitle";const box=document.createElement("section");
 for(const [label,action] of [[adminReviewWords[lang].update,b=>checkAdminRelease(b)],[supportWords[lang].logout,async()=>{await api("admin/logout",{});location.replace("/admin");}]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>action(b).catch(()=>supportNotice(w.error));box.append(b);}
 settings.append(sh,note,box);const status=document.createElement("output");status.id="status";panel.replaceChildren(page,...(isTeamAdmin()?[teamPage("team",teamPanel()),teamPage("legal",legalPanel()),teamPage("chat",teamChatPanel())]:[]),settings,status);drawAdminNavigation();goAdmin(staffPages().includes(adminPage)?adminPage:"users",false);
}

function goAdmin(key,changeHash=true){
 if(!isOwner()&&!staffPages().includes(key))key="users";if(!validAdminPage(key))key="overview";adminPage=key;adminMore=false;el("adminMore").hidden=true;
 const mainKey=isSettingsTopic(key)?"settings":key;
 for(const page of document.querySelectorAll("[data-admin-screen]"))page.hidden=page.dataset.adminScreen!==mainKey;
 for(const menu of document.querySelectorAll("[data-settings-home]"))menu.hidden=key!=="settings";
 for(const topic of document.querySelectorAll("[data-settings-panel]"))topic.hidden=key!=="settings-"+topic.dataset.settingsPanel;
 for(const b of document.querySelectorAll("[data-admin-page]")){if(b.dataset.adminPage===mainKey)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");if(b.dataset.adminPage==="more")b.setAttribute("aria-expanded","false");}
 if(changeHash&&location.hash!=="#"+key)history.pushState(null,"","#"+key);window.scrollTo(0,0);if(key==="contracts")document.querySelector('[data-admin-screen="contracts"] .contracts-panel')?.load?.();if(["team","legal","chat","backups"].includes(key))document.querySelector('[data-admin-screen="'+key+'"] .team-workspace')?.load?.();
}
function adminSupportCount(items){
 lastSupportCount=items.filter(x=>x.status!=="resolved").length;paintFeedbackCount();
 for(const b of document.querySelectorAll(".admin-nav-badge:not(.business-badge),[data-open-disputes]")){b.textContent=String(lastSupportCount+feedbackAdminCount);if(b.classList.contains("admin-nav-badge"))b.hidden=!(lastSupportCount+feedbackAdminCount);}
}
function drawAdminNavigation(){
 const w=adminNavWords[lang];
 const make=key=>{const i=key==="more"?9:adminPages.indexOf(key),b=document.createElement("button");b.type="button";b.dataset.adminPage=key;const icon=adminIcon(key);const name=document.createElement("span");name.textContent=(key==="mail"?mailAdminCopy[lang].title:key==="backups"?backupWords[lang].title:teamWords[lang][key])|| (key==="contracts"?contractAdminTitle(lang):key==="insurance"?insuranceCopy[lang].title:key==="business"?businessReviewCopy[lang].title:w[i]);b.append(icon,name);if(key==="business"||key==="more"){const badge=document.createElement("span");badge.className="admin-nav-badge business-badge";badge.textContent=String(lastBusinessCount);badge.hidden=!lastBusinessCount;b.append(badge);}if(key==="disputes"){const badge=document.createElement("span");badge.className="admin-nav-badge";badge.textContent=String(lastSupportCount);badge.hidden=!lastSupportCount;b.append(badge);}b.onclick=()=>{if(key==="more"){adminMore=!adminMore;el("adminMore").hidden=!adminMore;b.setAttribute("aria-expanded",String(adminMore));}else goAdmin(key);};return b;};
 for(const [id,keys] of isOwner()?[["adminSidebar",adminPages],["adminBottom",["overview","orders","disputes","finance","more"]],["adminMore",["mail","business","users","services","insurance","contracts","team","legal","chat","backups","analytics","logs","settings"]]]:[["adminSidebar",staffPages()],["adminBottom",staffPages()],["adminMore",[]]])el(id).replaceChildren(...keys.map(make));
 el("adminRole").textContent=(managementCopy[lang][adminAccess.role]||w[10])+(adminAccess.display_name?" · "+adminAccess.display_name:"");document.body.classList.toggle("staff-mode",!isOwner());document.body.classList.toggle("team-mode",isTeamAdmin());adminTheme.translate(lang);renderCompactSettings();
}
function adminTable(rows,headers){
 const section=document.createElement("section"),scroll=document.createElement("div");scroll.className="scroll";const table=document.createElement("table"),tr=table.createTHead().insertRow();for(const h of headers){const th=document.createElement("th");th.textContent=h;tr.append(th);}for(const row of rows){const tr=table.insertRow();for(const v of row)tr.insertCell().textContent=v??"—";}if(!rows.length){const p=document.createElement("p");p.textContent=t(18);section.append(p);}else{scroll.append(table);section.append(scroll);}return section;
}
const categoryRuleDrafts=new Map();
function helperAccessPanel(){
 const section=document.createElement("section"),w={
 ru:{title:"Допуск к услугам",free:"Бесплатная помощь",paid:"Платно: проверенный бизнес",save:"Сохранить",limit:"Проект лимита частного исполнителя, €/месяц",limitHint:"Платные услуги без Y-tunnus отключены. Это внутренний проект лимита, а не налоговая льгота.",business:"Проверка исполнителей",note:"Проверьте Y-tunnus, право представлять предприятие, необходимые реестры и разрешения в YTJ. Тестовый допуск не означает проверку бизнеса.",reason:"Основание решения",approved:"Подтвердить бизнес",rejected:"Отклонить / отозвать",test:"Только тестовый допуск",error:"Не удалось сохранить.",saved:"Сохранено"},
 fi:{title:"Palveluoikeudet",free:"Maksuton apu",paid:"Maksullinen: tarkistettu yritys",save:"Tallenna",limit:"Yksityisen tekijän suunniteltu kuukausiraja, €",limitHint:"Maksullinen yksityistyö ei ole käytössä. Raja on luonnos, ei verovapaus.",business:"Auttajien tarkistus",note:"Tarkista YTJ, edustusoikeus, rekisterit ja luvat. Testilupa ei ole yrityksen tarkistus.",reason:"Peruste",approved:"Hyväksy yritys",rejected:"Hylkää / peru",test:"Vain testilupa",error:"Tallennus epäonnistui.",saved:"Tallennettu"},
 en:{title:"Service eligibility",free:"Free help",paid:"Paid: verified business",save:"Save",limit:"Proposed private helper limit, €/month",limitHint:"Paid private work is disabled. This is a draft internal limit, not a tax exemption.",business:"Helper verification",note:"Check YTJ, authority to represent the business, registrations and licences. Test permission is not business verification.",reason:"Reason for decision",approved:"Approve business",rejected:"Reject / revoke",test:"Test permission only",error:"Save failed.",saved:"Saved"}
 }[lang];
 const c={
 ru:{active:"Категория доступна на сайте",enabled:"Активна",disabled:"Отключена",search:"Найти категорию",all:"Все",onlyActive:"Активные",onlyInactive:"Отключённые",confirm:"Включить ранее ограниченную категорию в закрытом тестовом режиме? Проверьте требования к разрешениям, квалификации и страхованию до реального запуска.",locked:"Ранее ограниченная категория. Включение допускается только для закрытого пилота после подтверждения владельцем.",volunteer:"Волонтёрство — только бесплатно.",empty:"Категории не найдены",pilot:"Тестовый режим: платные заказы только имитируются."},
 fi:{active:"Palvelu näkyy sivustolla",enabled:"Käytössä",disabled:"Pois käytöstä",search:"Etsi palvelu",all:"Kaikki",onlyActive:"Käytössä",onlyInactive:"Pois käytöstä",confirm:"Otetaanko aiemmin rajoitettu palvelu käyttöön suljetussa pilotissa? Tarkista luvat, pätevyys ja vakuutukset ennen oikeaa käyttöönottoa.",locked:"Aiemmin rajoitettu palvelu. Käyttöönotto vain suljetussa pilotissa omistajan vahvistuksella.",volunteer:"Vapaaehtoistoiminta on aina maksutonta.",empty:"Palveluita ei löytynyt",pilot:"Testitila: maksulliset tilaukset ovat simulaatioita."},
 en:{active:"Category available on site",enabled:"Active",disabled:"Disabled",search:"Find a category",all:"All",onlyActive:"Active",onlyInactive:"Disabled",confirm:"Enable this previously restricted category in the closed pilot? Verify licensing, qualifications and insurance before real launch.",locked:"Previously restricted category. Enable only in the closed pilot with owner confirmation.",volunteer:"Volunteering is always free.",empty:"No categories found",pilot:"Test mode: paid orders are simulated only."}
 }[lang];
 const n=(tag,text)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;return x;};
 section.id="helperAccessPanel";section.append(n("h2",w.title),n("p",w.note));const content=n("div");section.append(content);
 async function load(){
  const data=await api("admin/helper-access");content.replaceChildren();
  const limit=n("input");limit.type="number";limit.min="0";limit.max="10000";limit.step=".01";limit.value=data.policy.proposed_monthly_cents/100;const ll=n("label",w.limit);ll.append(limit);
  const lb=n("button",w.save);lb.type="button";lb.onclick=async()=>{try{if(!limit.reportValidity())return;await api("admin/helper-access",{action:"draft-limit",cents:Math.round(Number(limit.value)*100)});supportNotice(w.saved);}catch{supportNotice(w.error);}};
  content.append(ll,n("p",w.limitHint),lb);
  const toolbar=n("div");toolbar.className="service-rule-toolbar";
  const search=n("input");search.type="search";search.placeholder=c.search;search.setAttribute("aria-label",c.search);
  const filter=n("select");filter.setAttribute("aria-label",c.search);for(const [v,t] of [["all",c.all],["active",c.onlyActive],["inactive",c.onlyInactive]])filter.add(new Option(t,v));
  toolbar.append(search,filter);const grid=n("div");grid.className="service-rule-grid";const empty=n("p",c.empty);empty.hidden=true;content.append(toolbar,grid,empty);
  const cards=[];
  function applyFilter(){let count=0;for(const card of cards){const match=card.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())&&(filter.value==="all"||(filter.value==="active")===card.saved.active);card.item.hidden=!match;if(match)count++;}empty.hidden=count>0;}
  search.oninput=filter.onchange=applyFilter;
  for(const row of data.rules){
   const item=n("article");item.className="service-rule-card";item.dataset.serviceRule=String(row.id);
   const head=n("div");head.className="service-rule-head";const title=n("strong",row[lang]),state=n("span");state.className="service-rule-state";head.append(title,state);
   const card={item,name:row[lang],saved:{active:!row.restricted,free:!row.restricted&&!!row.free_allowed,paid:!row.restricted&&!!row.business_paid&&row.id!==13}};
   const draft=categoryRuleDrafts.get(row.id)||card.saved;
   function field(key,label){const l=n("label"),input=n("input");input.type="checkbox";input.checked=draft[key];input.dataset.ruleField=key;l.className="service-rule-option";l.append(input,n("span",label));return [l,input];}
   const [al,active]=field("active",c.active),[fl,free]=field("free",w.free),[pl,paid]=field("paid",w.paid);
   const hint=n("small",row.id===13?c.volunteer:c.locked);hint.className="service-rule-hint";
   const save=n("button",w.save);save.type="button";save.className="service-rule-save";let busy=false;
   const value=()=>({active:active.checked,free:active.checked&&free.checked,paid:active.checked&&paid.checked&&row.id!==13});
   function sync(){const v=value(),changed=Object.keys(v).some(k=>v[k]!==card.saved[k]);if(changed)categoryRuleDrafts.set(row.id,v);else categoryRuleDrafts.delete(row.id);active.disabled=busy;free.disabled=busy||!v.active;paid.disabled=busy||!v.active||row.id===13;save.disabled=busy||!changed;state.textContent=v.active?c.enabled:c.disabled;state.classList.toggle("active",v.active);hint.hidden=row.id!==13&&card.saved.active;}
   active.onchange=()=>{if(!active.checked){free.checked=false;paid.checked=false;}sync();};free.onchange=paid.onchange=sync;
   save.onclick=async()=>{const v=value(),opening=!card.saved.active&&v.active;if(opening&&!confirm(c.confirm))return;busy=true;sync();try{await api("admin/helper-access",{action:"rule",category:row.id,...v,confirmRestricted:opening});card.saved=v;categoryRuleDrafts.delete(row.id);supportNotice(w.saved);applyFilter();}catch{supportNotice(w.error);}finally{busy=false;sync();}};
   item.append(head,al,fl,pl,hint,save);grid.append(item);cards.push(card);sync();
  }
  applyFilter();

 }
 load().catch(()=>{content.textContent=w.error;});return section;
}
const ytjCopy={
 ru:{copy:"Скопировать Y-tunnus",check:"Копировать и открыть YTJ",copied:"Y-tunnus скопирован. Вставьте его в поле поиска YTJ.",manual:"Не удалось скопировать автоматически. Выделите номер и скопируйте вручную."},
 fi:{copy:"Kopioi Y-tunnus",check:"Kopioi ja avaa YTJ",copied:"Y-tunnus kopioitu. Liitä se YTJ:n hakukenttään.",manual:"Automaattinen kopiointi ei onnistunut. Kopioi valittu tunnus käsin."},
 en:{copy:"Copy Business ID",check:"Copy and open YTJ",copied:"Business ID copied. Paste it into the YTJ search field.",manual:"Automatic copying failed. Copy the selected number manually."}
};
async function copyBusinessId(field){
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(field.value);return true;}}catch{}
 try{field.focus();field.select();field.setSelectionRange(0,field.value.length);return document.execCommand("copy");}catch{return false;}
}
const reviewFormCopy={ru:{choose:"Выберите основание решения",comment:"Дополнительный комментарий (необязательно, кроме другой причины)",more:"Запросить уточнение",save:"Сохранить решение"},fi:{choose:"Valitse päätöksen peruste",comment:"Lisäkommentti (valinnainen, paitsi muu peruste)",more:"Pyydä lisätietoja",save:"Tallenna päätös"},en:{choose:"Choose a decision reason",comment:"Additional comment (optional except other reason)",more:"Request clarification",save:"Save decision"}};
function businessReviewDraft(root=document){const panel=root===document?el("businessReviewPanel"):root;return !!panel&&[...panel.querySelectorAll("textarea,select.business-reason-select")].some(x=>x.value.trim());}
const businessReviewCopy={
 ru:{title:"Проверка предприятий",pending:"Ожидают проверки",approved:"Подтверждены",rejected:"Отклонены",test_approved:"Тестовый допуск",none:"Без заявки",all:"Все",refresh:"Обновить",empty:"В этой группе нет заявок.",reason:"Основание решения",approve:"Подтвердить",reject:"Отклонить / отозвать",test:"Только тестовый допуск",check:"Проверить в YTJ",note:"Проверьте регистрацию, полномочия представителя, необходимые разрешения и страхование. Тестовый допуск не означает проверку предприятия.",saved:"Решение сохранено",error:"Не удалось загрузить или сохранить. Обновите очередь.",new:"Новая заявка на проверку предприятия",confirm:"Подтвердить решение?",search:"Поиск по названию, имени или Y-tunnus",helper:"Исполнитель",draft:"Сначала завершите редактирование решения."},
 fi:{title:"Yritysten tarkistus",pending:"Odottaa tarkistusta",approved:"Hyväksytty",rejected:"Hylätty",test_approved:"Testilupa",none:"Ei hakemusta",all:"Kaikki",refresh:"Päivitä",empty:"Ei hakemuksia tässä ryhmässä.",reason:"Päätöksen peruste",approve:"Hyväksy",reject:"Hylkää / peru",test:"Vain testilupa",check:"Tarkista YTJ:stä",note:"Tarkista rekisteröinti, edustusoikeus, luvat ja vakuutus. Testilupa ei ole yrityksen tarkistus.",saved:"Päätös tallennettu",error:"Lataus tai tallennus epäonnistui. Päivitä jono.",new:"Uusi yrityksen tarkistuspyyntö",confirm:"Vahvista päätös?",search:"Hae nimellä tai Y-tunnuksella",helper:"Auttaja",draft:"Viimeistele päätös ensin."},
 en:{title:"Business verification",pending:"Pending review",approved:"Approved",rejected:"Rejected",test_approved:"Test permission",none:"No application",all:"All",refresh:"Refresh",empty:"No applications in this group.",reason:"Reason for decision",approve:"Approve",reject:"Reject / revoke",test:"Test permission only",check:"Check in YTJ",note:"Verify registration, authority to represent, licences and insurance. Test permission is not business verification.",saved:"Decision saved",error:"Could not load or save. Refresh the queue.",new:"New business verification request",confirm:"Confirm decision?",search:"Search by name or Business ID",helper:"Helper",draft:"Finish editing the decision first."}
};
let lastBusinessCount=0,businessSeen=null,businessFilter="pending",businessSearch="",businessRows=[],businessLoading=false;
function businessCount(rows){
 const pending=rows.filter(x=>x.status==="pending"),keys=new Set(pending.map(x=>JSON.stringify([x.id,x.business_id,x.business_name])));
 if(businessSeen&&pending.some(x=>!businessSeen.has(JSON.stringify([x.id,x.business_id,x.business_name]))))supportNotice(businessReviewCopy[lang].new);
 businessSeen=keys;lastBusinessCount=pending.length;
 for(const b of document.querySelectorAll(".business-badge,[data-open-business]")){b.textContent=String(lastBusinessCount);if(b.classList.contains("business-badge"))b.hidden=!lastBusinessCount;}
}
async function refreshBusinessReviews(force=false){
 if(!isOwner()||businessLoading)return;
 const panel=el("businessReviewPanel");if(!panel)return;
 businessLoading=true;try{
 const rows=await api("admin/business-reviews");businessCount(rows);
 const changed=JSON.stringify(rows)!==JSON.stringify(businessRows);businessRows=rows;
 if((changed||force)&&!businessReviewDraft(panel))drawBusinessReviews(panel);
 }catch{if(force)panel.querySelector(".business-review-error").textContent=businessReviewCopy[lang].error;}finally{businessLoading=false;}
}
function drawBusinessReviews(panel){
 const w=businessReviewCopy[lang],n=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
 const counters=panel.querySelector(".business-review-counts"),holder=panel.querySelector(".business-review-list");counters.replaceChildren();holder.replaceChildren();
 for(const key of ["pending","approved","rejected"]){const b=n("button",null,"admin-kpi");b.type="button";b.dataset.businessFilter=key;b.setAttribute("aria-pressed",String(businessFilter===key));b.append(n("span",w[key]),n("strong",String(businessRows.filter(x=>x.status===key).length)));b.onclick=()=>filter(key);counters.append(b);}
 function filter(key){if(businessReviewDraft(holder))return supportNotice(w.draft);businessFilter=key;drawBusinessReviews(panel);}
 for(const b of panel.querySelectorAll("[data-business-extra-filter]"))b.setAttribute("aria-pressed",String(b.dataset.businessExtraFilter===businessFilter));
 const rows=businessRows.filter(x=>(businessFilter==="all"||x.status===businessFilter)&&[x.business_id,x.business_name,x.alias,String(x.id)].some(v=>String(v??"").toLocaleLowerCase().includes(businessSearch.toLocaleLowerCase()))).sort((a,b)=>Number(b.status==="pending")-Number(a.status==="pending")||b.id-a.id);
 for(const row of rows){
 const card=n("article",null,"business-review-card");card.dataset.businessId=String(row.id);const head=n("div",null,"business-review-head");head.append(n("strong",row.business_name&&row.business_id!=="0000000-0"?row.business_name:row.alias||"#"+row.id),n("span",w[row.status],"business-review-status "+row.status));card.append(head,n("p",w.helper+" #"+row.id+" · "+(row.alias||"—")));
 if(row.business_id&&row.business_id!=="0000000-0"){
 const c=ytjCopy[lang],tools=n("div",null,"business-ytj-actions"),number=n("input");
 number.type="text";number.value=row.business_id;number.readOnly=true;number.setAttribute("aria-label","Y-tunnus");number.className="business-number";number.addEventListener("click",()=>number.select());
 const copy=n("button",c.copy);copy.type="button";copy.dataset.copyYtj="1";
 const status=n("p",null,"business-copy-status");status.setAttribute("role","status");
 const copyId=async()=>{const ok=await copyBusinessId(number);status.textContent=ok?c.copied:c.manual;if(!ok)number.select();return ok;};
 copy.onclick=()=>{void copyId();};
 const link=n("a",c.check);link.href="https://www.ytj.fi/index.html";link.target="_blank";link.rel="noopener noreferrer";link.addEventListener("click",()=>{void copyId();});
 tools.append(copy,link);card.append(number,tools,status);
 }
 if(row.review_reason)card.append(n("p",w.reason+": "+reviewReasonText(row.review_reason,lang)));
 const choices=row.status==="pending"?["approved","pending","rejected"]:row.status==="approved"||row.status==="test_approved"?["rejected"]:row.status==="none"?["test_approved"]:[];
 if(choices.length){
 const c=reviewFormCopy[lang],label=n("label",w.reason),select=n("select"),reason=n("textarea"),actions=n("div",null,"business-review-actions");
 select.className="business-reason-select";select.setAttribute("aria-label",w.reason);select.add(new Option(c.choose,""));
 for(const status of choices){const group=n("optgroup");group.label=status==="approved"?w.approve:status==="rejected"?w.reject:status==="pending"?c.more:w.test;
 for(const [code,entry] of Object.entries(reviewReasons)){if(entry.status!==status)continue;if(status==="rejected"&&row.status==="pending"&&code==="revoked")continue;group.append(new Option(entry[lang],code));}select.append(group);}
 label.append(select);reason.placeholder=c.comment;reason.setAttribute("aria-label",c.comment);reason.maxLength=500;reason.rows=2;
 const button=n("button",c.save);button.type="button";button.disabled=true;actions.append(button);
 const sync=()=>{const entry=reviewReason(select.value),required=select.value.startsWith("other_");button.disabled=!entry||(required&&reason.value.trim().length<3);button.textContent=entry?(entry.status==="approved"?w.approve:entry.status==="rejected"?w.reject:entry.status==="pending"?c.more:w.test):c.save;button.classList.toggle("reject-business",entry?.status==="rejected");reason.required=required;};
 select.onchange=sync;reason.oninput=sync;
 button.onclick=async()=>{const entry=reviewReason(select.value);if(!entry||button.disabled||!confirm(w.confirm+" "+entry[lang]))return;button.disabled=true;select.disabled=true;reason.disabled=true;try{await api("admin/helper-access",{action:"review",id:row.id,status:entry.status,reasonCode:select.value,reason:reason.value.trim(),expectedStatus:row.status,expectedBusinessId:row.business_id??null,expectedBusinessName:row.business_name??null,expectedReason:row.review_reason??null});select.value="";reason.value="";supportNotice(w.saved);await refreshBusinessReviews(true);}catch{supportNotice(w.error);}finally{select.disabled=false;reason.disabled=false;sync();}};
 card.append(label,reason,actions);
 }holder.append(card);
 }
 if(!rows.length)holder.append(n("p",w.empty));
}
function businessReviewPanel(){
 const w=businessReviewCopy[lang],n=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
 const panel=n("section",null,"business-review-panel");panel.id="businessReviewPanel";panel.append(n("p",w.note),n("div",null,"business-review-counts"));
 const filters=n("div",null,"business-review-filters");for(const key of ["all","test_approved","none"]){const b=n("button",w[key]);b.type="button";b.dataset.businessExtraFilter=key;b.onclick=()=>{if(businessReviewDraft(panel))return supportNotice(w.draft);businessFilter=key;drawBusinessReviews(panel);};filters.append(b);}
 const search=n("input");search.type="search";search.value=businessSearch;search.placeholder=w.search;search.setAttribute("aria-label",w.search);search.oninput=()=>{if(businessReviewDraft(panel)){search.value=businessSearch;return supportNotice(w.draft);}businessSearch=search.value;drawBusinessReviews(panel);};
 const c=ytjCopy[lang],short={ru:{copy:"Копировать",check:"Копировать и открыть"},fi:{copy:"Kopioi",check:"Kopioi ja avaa"},en:{copy:"Copy",check:"Copy and open"}}[lang],manualTools=n("div",null,"business-ytj-actions"),manualStatus=n("p",null,"business-copy-status");
 manualTools.dataset.manualYtj="1";manualStatus.setAttribute("role","status");
 const manualCopy=n("button",short.copy);manualCopy.setAttribute("aria-label",c.copy);manualCopy.type="button";manualCopy.dataset.manualCopyYtj="1";
 const manualLink=n("a",short.check);manualLink.href="https://www.ytj.fi/index.html";manualLink.target="_blank";manualLink.rel="noopener noreferrer";manualLink.dataset.manualOpenYtj="1";
 const validNumber=()=>/^\d{7}-\d$/.test(search.value);
 const syncManual=()=>{manualCopy.disabled=!validNumber();manualStatus.textContent="";manualLink.textContent=validNumber()?short.check:w.check;manualLink.setAttribute("aria-label",validNumber()?c.check:w.check);};
 const copyManual=async()=>{if(!validNumber())return;const ok=await copyBusinessId(search);manualStatus.textContent=ok?c.copied:c.manual;if(!ok)search.select();};
 manualCopy.onclick=()=>{void copyManual();};manualLink.addEventListener("click",()=>{void copyManual();});search.addEventListener("input",syncManual);syncManual();
 manualTools.append(manualCopy,manualLink);
 const refresh=n("button",w.refresh);refresh.type="button";refresh.onclick=()=>refreshBusinessReviews(true);panel.append(filters,search,manualTools,manualStatus,refresh,n("p",null,"business-review-error"),n("div",null,"business-review-list"));
 drawBusinessReviews(panel);queueMicrotask(()=>refreshBusinessReviews(true));return panel;
}
const invitationCopy={
 ru:{title:"Пригласить участника",note:"Одноразовые ссылки действуют 7 дней и сохраняются до регистрации, отзыва или окончания срока. Все платежи тестовые.",create:"Создать приглашение",copy:"Копировать ссылку",copied:"Ссылка скопирована",revokeAll:"Отозвать все неиспользованные приглашения",confirmAll:"Отозвать все неиспользованные приглашения?",revoke:"Отозвать",confirm:"Отозвать это приглашение?",revoked:"Приглашение отозвано",allRevoked:"Приглашения отозваны",ready:"Приглашение создано.",pending:"Создаём приглашение…",expires:"Действует до",created:"Создано",count:"Неиспользованные приглашения",share:"Поделиться",failed:"Не удалось выполнить действие",session:"Войдите в админку заново",reload:"Обновите сайт и попробуйте снова",network:"Проверьте соединение и повторите попытку",select:"Ссылка выделена. Скопируйте её вручную.",label:"Имя приглашённого",placeholder:"Например: Виктория или Александр",nameRequired:"Укажите имя приглашённого",empty:"Нет действующих приглашений",legacy:"Старое приглашение: исходная ссылка не сохранилась. Если она у получателя, она ещё действует.",refresh:"Обновить список",active:"Действует"},
 fi:{title:"Kutsu osallistuja",note:"Kertakäyttöiset linkit ovat voimassa 7 päivää ja säilyvät rekisteröintiin, perumiseen tai vanhenemiseen asti. Vain testimaksut.",create:"Luo kutsu",copy:"Kopioi linkki",copied:"Linkki kopioitu",revokeAll:"Peru kaikki käyttämättömät kutsut",confirmAll:"Perutaanko kaikki käyttämättömät kutsut?",revoke:"Peru",confirm:"Perutaanko tämä kutsu?",revoked:"Kutsu peruttu",allRevoked:"Kutsut peruttu",ready:"Kutsu luotu.",pending:"Luodaan kutsua…",expires:"Voimassa asti",created:"Luotu",count:"Käyttämättömät kutsut",share:"Jaa",failed:"Toiminto epäonnistui",session:"Kirjaudu uudelleen ylläpitoon",reload:"Päivitä sivu ja yritä uudelleen",network:"Tarkista yhteys ja yritä uudelleen",select:"Linkki valittu. Kopioi se käsin.",label:"Kutsuttavan nimi",placeholder:"Esim. Victoria tai Aleksanteri",nameRequired:"Anna kutsuttavan nimi",empty:"Ei voimassa olevia kutsuja",legacy:"Vanha kutsu: alkuperäistä linkkiä ei ole tallennettu. Vastaanottajan linkki toimii vielä.",refresh:"Päivitä lista",active:"Voimassa"},
 en:{title:"Invite a participant",note:"Single-use links last 7 days and are retained until registration, revocation or expiry. All payments are simulated.",create:"Create invitation",copy:"Copy link",copied:"Link copied",revokeAll:"Revoke all unused invitations",confirmAll:"Revoke all unused invitations?",revoke:"Revoke",confirm:"Revoke this invitation?",revoked:"Invitation revoked",allRevoked:"Invitations revoked",ready:"Invitation created.",pending:"Creating invitation…",expires:"Valid until",created:"Created",count:"Unused invitations",share:"Share",failed:"Action failed",session:"Sign in to admin again",reload:"Refresh the site and try again",network:"Check your connection and retry",select:"Link selected. Copy it manually.",label:"Invitee name",placeholder:"For example: Victoria or Alexander",nameRequired:"Enter the invitee’s name",empty:"No active invitations",legacy:"Older invitation: original link was not saved. The recipient's link still works.",refresh:"Refresh list",active:"Active"}
};
let invitationRefresh=null;
function inviteTesterPanel(){
 const w=invitationCopy[lang],n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const section=n("section");section.id="pilotInvitations";const create=n("button",w.create),revokeAll=n("button",w.revokeAll),refresh=n("button",w.refresh),note=n("input"),label=n("label",w.label),actions=n("div"),status=n("p"),count=n("p"),list=n("div");
 create.id="createPilotInvitation";revokeAll.id="revokeAllPilotInvitations";status.id="pilotInviteStatus";count.id="pilotInviteCount";list.id="pilotInviteList";note.id="pilotInviteName";note.type="text";note.required=true;note.maxLength=80;note.placeholder=w.placeholder;note.autocomplete="off";label.append(note);
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");actions.className="pilot-invite-actions";for(const b of [create,revokeAll,refresh])b.type="button";
 let busy=false,snapshot="",rows=[],loadSequence=0;
 const show=(message,error=false)=>{status.textContent=message;status.classList.toggle("invite-error",error);};
 const describe=e=>{const code=e.message;return w.failed+" — "+(["401","403"].includes(code)?w.session:code==="404"?w.reload:/^\d{3}$/.test(code)?"HTTP "+code+". "+w.reload:w.network);};
 const time=value=>new Date(value).toLocaleString(lang,{timeZone:"Europe/Helsinki"});
 const lock=()=>{create.disabled=busy||!note.value.trim();refresh.disabled=busy;revokeAll.disabled=busy||!rows.length;for(const b of list.querySelectorAll("[data-invite-revoke]"))b.disabled=busy;};
 function draw(){
  count.textContent=w.count+": "+rows.length;
  list.replaceChildren();
  if(!rows.length)list.append(n("p",w.empty));
  for(const row of rows){
   const card=n("div");card.className="pilot-invite-result";card.dataset.inviteId=row.id;
   const title=n("strong",row.note||w.active),dates=n("small","#"+row.id.slice(0,6).toUpperCase()+" · "+w.expires+": "+time(row.expires)),buttons=n("div");dates.title=w.created+": "+time(row.created);
   buttons.className="pilot-invite-actions";const head=n("div");head.className="pilot-invite-head";const state=n("span",w.active);state.className="pilot-invite-state";head.append(adminIcon("user"),title,state);card.append(head,dates);
   if(row.token){
    const link=n("input"),copy=n("button",w.copy),share=n("button",w.share);link.type="text";link.readOnly=true;link.className="pilot-invite-link";link.value=location.origin+"/#invite="+row.token;link.setAttribute("aria-label",w.copy);link.autocomplete="off";link.hidden=true;copy.type=share.type="button";copy.dataset.inviteCopy="1";copy.className=share.className="admin-icon-action";copy.prepend(adminIcon("copy"));share.prepend(adminIcon("share"));share.hidden=typeof navigator.share!=="function";
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(link.value);show(w.copied);}catch{link.hidden=false;link.focus();link.select();link.setSelectionRange(0,link.value.length);show(w.select);}};
    share.onclick=async()=>{try{await navigator.share({title:"Apukaveri",url:link.value});}catch(e){if(e.name!=="AbortError"){link.hidden=false;link.focus();link.select();show(w.select);}}};
    card.append(link);buttons.append(copy,share);
   }else card.append(n("p",w.legacy));
   const revoke=n("button",w.revoke);revoke.type="button";revoke.dataset.inviteRevoke="1";revoke.onclick=()=>{if(confirm(w.confirm+"\n"+title.textContent+" · #"+row.id.slice(0,6).toUpperCase()))act({action:"revoke",id:row.id},w.revoked);};buttons.append(revoke);card.append(buttons);list.append(card);
  }
  lock();
 }
 async function load(force=false){
  if(busy&&!force)return;
  const seq=++loadSequence;
  const data=await api("admin/invitations");
  if(!Array.isArray(data.invitations))throw Error("502");
  if(!section.isConnected||seq!==loadSequence)return;
  const next=JSON.stringify(data.invitations);if(next!==snapshot){snapshot=next;rows=data.invitations;draw();}
 }
 async function act(body,message){
  if(busy)return;busy=true;loadSequence++;lock();try{await api("admin/invitations",body);if(body.action==="create"){note.value="";dirtyAdminFields.delete(note.id);}show(message);await load(true);}catch(e){show(describe(e),true);}finally{busy=false;lock();}
 }
 create.onclick=()=>{const name=note.value.trim();if(!name){show(w.nameRequired,true);note.focus();return;}show(w.pending);act({action:"create",note:name},w.ready);};
 revokeAll.onclick=()=>{if(confirm(w.confirmAll))act({action:"revoke"},w.allRevoked);};
 refresh.onclick=()=>load().catch(e=>show(describe(e),true));
 note.addEventListener("input",lock);
 const heading=n("h2");heading.append(adminIcon("userPlus"),n("span",w.title));actions.className="pilot-invite-tools";actions.append(refresh,revokeAll);section.append(heading,n("p",w.note),label,create,status,count,list,actions);lock();
 invitationRefresh=()=>{if(section.isConnected&&!section.closest("[hidden]"))load().catch(()=>{});};
 queueMicrotask(()=>load().catch(e=>show(describe(e),true)));
 return section;
}
const feedbackWords={
ru:{title:"Написать в поддержку",adminTitle:"Отзывы о сайте",hint:"Сообщите об ошибке, предложите улучшение или задайте вопрос. Не указывайте личные, банковские и медицинские данные.",type:"Тип обращения",bug:"Ошибка",idea:"Предложение",question:"Вопрос",other:"Другое",message:"Ваше сообщение",send:"Отправить",history:"Мои обращения",empty:"Пока нет обращений",new:"Ожидает ответа",answered:"Есть ответ",closed:"Закрыто",reply:"Ответить",close:"Закрыть обращение",confirm:"Закрыть обращение?",admin:"Поддержка",you:"Вы",sent:"Сообщение отправлено",error:"Не удалось выполнить действие. Попробуйте снова.",refresh:"Обновить",notice:"Новый ответ поддержки"},
fi:{title:"Ota yhteyttä tukeen",adminTitle:"Sivustopalaute",hint:"Ilmoita virheestä, ehdota parannusta tai kysy. Älä anna henkilötietoja, pankki- tai terveystietoja.",type:"Aihe",bug:"Virhe",idea:"Kehitysehdotus",question:"Kysymys",other:"Muu",message:"Viestisi",send:"Lähetä",history:"Omat tukipyynnöt",empty:"Ei tukipyyntöjä",new:"Odottaa vastausta",answered:"Vastattu",closed:"Suljettu",reply:"Vastaa",close:"Sulje pyyntö",confirm:"Suljetaanko tukipyyntö?",admin:"Tuki",you:"Sinä",sent:"Viesti lähetetty",error:"Toiminto epäonnistui. Yritä uudelleen.",refresh:"Päivitä",notice:"Uusi vastaus tuelta"},
en:{title:"Contact support",adminTitle:"Website feedback",hint:"Report a bug, suggest an improvement or ask a question. Do not include personal, banking or medical information.",type:"Request type",bug:"Bug",idea:"Suggestion",question:"Question",other:"Other",message:"Your message",send:"Send",history:"My requests",empty:"No requests yet",new:"Awaiting response",answered:"Answered",closed:"Closed",reply:"Reply",close:"Close request",confirm:"Close this request?",admin:"Support",you:"You",sent:"Message sent",error:"Action failed. Try again.",refresh:"Refresh",notice:"New support reply"}
};
const inboxWords={
 ru:{inbox:"Входящие",archive:"Архив",trash:"Корзина",all:"Все",state:"Статус",previous:"Назад",next:"Далее",restore:"Вернуть во входящие",move:"В архив",remove:"Удалить в корзину",confirmTrash:"Переместить закрытое обращение в корзину? История пользователя сохранится.",confirmArchive:"Перенести обращение в архив? Новый ответ вернёт его во входящие.",older:"Предыдущие сообщения",loading:"Загрузка…",support:"Обращения в поддержку",disputes:"Споры по заказам"},
 fi:{inbox:"Saapuneet",archive:"Arkisto",trash:"Roskakori",all:"Kaikki",state:"Tila",previous:"Edellinen",next:"Seuraava",restore:"Palauta saapuneisiin",move:"Arkistoi",remove:"Siirrä roskakoriin",confirmTrash:"Siirretäänkö suljettu pyyntö roskakoriin? Käyttäjän historia säilyy.",confirmArchive:"Arkistoidaanko pyyntö? Uusi vastaus palauttaa sen saapuneisiin.",older:"Aiemmat viestit",loading:"Ladataan…",support:"Tukipyynnöt",disputes:"Tilausriidat"},
 en:{inbox:"Inbox",archive:"Archive",trash:"Trash",all:"All",state:"Status",previous:"Previous",next:"Next",restore:"Restore to inbox",move:"Archive",remove:"Move to trash",confirmTrash:"Move this closed request to trash? The user's history will remain.",confirmArchive:"Archive this request? A new reply returns it to the inbox.",older:"Earlier messages",loading:"Loading…",support:"Support requests",disputes:"Order disputes"}
};
let feedbackAdminSnapshot="",feedbackAdminBusy=false,feedbackAdminSeen=null,feedbackAdminCount=0,feedbackBox="inbox",feedbackType="all",feedbackState="all",feedbackPage=0,feedbackQueued=false,feedbackOpen=null,adminDisputeTab="support";
function feedbackAdminPanel(){const p=document.createElement("section");p.id="feedbackAdmin";queueMicrotask(()=>refreshAdminFeedback(true).catch(()=>{}));return p;}
function paintFeedbackCount(){for(const b of document.querySelectorAll(".admin-nav-badge:not(.business-badge),[data-open-disputes]")){const count=lastSupportCount+feedbackAdminCount;b.textContent=String(count);if(b.classList.contains("admin-nav-badge"))b.hidden=!count;}const a=el("supportTab"),d=el("disputesTab");if(a)a.textContent=inboxWords[lang].support+" · "+feedbackAdminCount;if(d)d.textContent=inboxWords[lang].disputes+" · "+lastSupportCount;}
function drawDisputeTabs(page){
 const tabs=document.createElement("div");tabs.className="inbox-tabs";
 for(const key of ["support","disputes"]){const b=document.createElement("button");b.type="button";b.id=key+"Tab";b.onclick=()=>{adminDisputeTab=key;paint();};tabs.append(b);}
 function paint(){for(const key of ["support","disputes"]){el(key+"Tab")?.setAttribute("aria-pressed",String(adminDisputeTab===key));}const a=el("feedbackAdmin"),d=el("supportCenter");if(a)a.hidden=adminDisputeTab!=="support";if(d)d.hidden=adminDisputeTab!=="disputes";paintFeedbackCount();}
 page.prepend(tabs);queueMicrotask(paint);
}
async function refreshAdminFeedback(force=false){
 const root=el("feedbackAdmin");if(!root||!isOwner())return;if(feedbackAdminBusy){if(force)feedbackQueued=true;return;}feedbackAdminBusy=true;
 try{
  const query=new URLSearchParams({inbox:"1",box:feedbackBox,type:feedbackType,state:feedbackState,page:String(feedbackPage)});
  const data=await api("admin/site-feedback?"+query);if(root!==el("feedbackAdmin")){feedbackQueued=true;return;}
  if(data.page!==feedbackPage||query.get("box")!==feedbackBox||query.get("type")!==feedbackType||query.get("state")!==feedbackState){feedbackQueued=true;return;}
  const {items,total,stats}=data,w=feedbackWords[lang],v=inboxWords[lang],snapshot=JSON.stringify([lang,data,feedbackBox,feedbackType,feedbackState]);feedbackAdminCount=stats.pending;paintFeedbackCount();
  if(feedbackAdminSeen!==null&&stats.latest>feedbackAdminSeen)supportNotice(w.adminTitle);feedbackAdminSeen=stats.latest;
  if(!force&&(snapshot===feedbackAdminSnapshot&&root.childElementCount||root.querySelector("details[open]")||[...root.querySelectorAll("textarea")].some(x=>x.value.trim())))return;
  if(!items.length&&feedbackPage>0){feedbackPage--;feedbackQueued=true;return;}
  feedbackAdminSnapshot=snapshot;
  const n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
  const button=(label,action)=>{const b=n("button",label);b.type="button";b.onclick=action;return b;};
  const draft=()=>[...root.querySelectorAll("textarea")].some(x=>x.value.trim());
  const change=fn=>{if(draft()){supportNotice(adminReviewWords[lang].draft);return;}fn();feedbackOpen=null;refreshAdminFeedback(true).catch(()=>supportNotice(w.error));};
  const tabs=n("div");tabs.className="inbox-tabs";for(const box of ["inbox","archive","trash"]){const b=button(v[box]+" · "+stats[box],()=>change(()=>{feedbackBox=box;feedbackPage=0;}));b.dataset.inboxBox=box;b.setAttribute("aria-pressed",String(box===feedbackBox));tabs.append(b);}
  const filters=n("div");filters.className="inbox-filters";
  for(const [key,values,current,label] of [["type",["all","bug","idea","question","other"],feedbackType,w.type],["state",["all","new","answered","closed"],feedbackState,v.state]]){
   const select=n("select"),l=n("label",label);select.dataset.inboxFilter=key;for(const value of values)select.add(new Option(value==="all"?v.all:w[value],value));select.value=current;
   select.onchange=()=>{const chosen=select.value;if(draft()){select.value=current;supportNotice(adminReviewWords[lang].draft);return;}change(()=>{if(key==="type")feedbackType=chosen;else feedbackState=chosen;feedbackPage=0;});};l.append(select);filters.append(l);
  }
  const refresh=button(w.refresh,()=>{if(draft())return supportNotice(adminReviewWords[lang].draft);refreshAdminFeedback(true).catch(()=>supportNotice(w.error));});
  root.replaceChildren(n("h2",v.support),tabs,filters,refresh);
  if(!items.length)root.append(n("p",w.empty));
  for(const t of items){
   const card=n("details");card.className="admin-fold inbox-ticket";card.dataset.feedbackTicket=String(t.id);
   const summary=n("summary"),title=n("strong","#"+t.id+" · "+t.alias+" · "+w[t.type]),meta=n("span",w[t.status]+" · "+new Date(t.stamp*1000).toLocaleDateString(lang,{timeZone:"Europe/Helsinki"})),preview=n("span",t.preview);meta.className="inbox-meta";preview.className="inbox-preview";summary.append(title,meta,preview);
   const body=n("div");body.className="inbox-thread";card.append(summary,body);root.append(card);
   let loaded=false,loading=false;
   const move=async(action,confirmText)=>{if(draft())return supportNotice(adminReviewWords[lang].draft);if(confirmText&&!confirm(confirmText))return;try{await api("admin/site-feedback",{action,id:t.id});feedbackOpen=null;await refreshAdminFeedback(true);}catch{supportNotice(w.error);}};
   async function load(){
    if(loaded||loading)return;loading=true;body.textContent=v.loading;
    try{
     const detail=await api("admin/site-feedback?inbox=1&ticket="+t.id);const history=n("div");history.className="messenger-history";
     const bubble=m=>messengerBubble({text:m.text,own:m.kind==="site_feedback_admin",stamp:m.stamp*1000,locale:lang,sender:m.kind==="site_feedback_admin"?undefined:t.alias});
     const first=bubble({text:detail.text,stamp:detail.stamp});history.append(first);
     const messages=n("div");messages.className="inbox-messages";for(const m of detail.messages)messages.append(bubble(m));
     if(detail.more){const older=button(v.older,async()=>{older.disabled=true;try{const d=await api("admin/site-feedback?inbox=1&ticket="+t.id+"&before="+older.dataset.before);const fragment=document.createDocumentFragment();for(const m of d.messages)fragment.append(bubble(m));messages.prepend(fragment);if(d.more)older.dataset.before=String(d.messages[0].id);else older.remove();}catch{supportNotice(w.error);}finally{older.disabled=false;}});older.dataset.before=String(detail.messages[0].id);history.append(older);}
     history.append(messages);body.replaceChildren(history);
     if(detail.box!=="trash"&&detail.status!=="closed"){
      const reply=n("textarea"),send=button(w.reply,async()=>{send.disabled=close.disabled=true;try{await api("admin/site-feedback",{action:"reply",id:t.id,text:reply.value.trim()});reply.value="";await refreshAdminFeedback(true);supportNotice(w.sent);}catch{supportNotice(w.error);}finally{send.disabled=reply.value.trim().length<3;close.disabled=false;}}),close=button(w.close,async()=>{if(!confirm(w.confirm))return;close.disabled=true;try{await api("admin/site-feedback",{action:"close",id:t.id});await refreshAdminFeedback(true);}catch{supportNotice(w.error);close.disabled=false;}});
      reply.rows=3;reply.maxLength=2000;reply.placeholder=w.message;reply.style.width="100%";send.disabled=true;reply.oninput=()=>send.disabled=reply.value.trim().length<3;const composer=n("div");composer.className="messenger-compose";composer.append(reply,messengerSend(send,w.reply));body.append(composer,close);const counter=characterCounter(reply,"support",lang);if(counter)composer.after(counter);
     }
     const actions=n("div");actions.className="row inbox-actions";
     if(detail.box==="inbox")actions.append(button(v.move,()=>move("archive",v.confirmArchive)));
     else actions.append(button(v.restore,()=>move("restore")));
     if(detail.status==="closed"&&detail.box!=="trash")actions.append(button(v.remove,()=>move("trash",v.confirmTrash)));
     body.append(actions);loaded=true;
    }catch{body.replaceChildren(n("p",w.error),button(w.refresh,()=>load()));}finally{loading=false;}
   }
   card.addEventListener("toggle",()=>{if(card.open){feedbackOpen=t.id;load();}else if(feedbackOpen===t.id)feedbackOpen=null;});
   if(feedbackOpen===t.id)card.open=true;
  }
  const nav=n("div");nav.className="row inbox-pagination";const prev=button(v.previous,()=>change(()=>feedbackPage--)),next=button(v.next,()=>change(()=>feedbackPage++));prev.disabled=feedbackPage===0;next.disabled=(feedbackPage+1)*20>=total;nav.append(prev,n("span",(total?feedbackPage*20+1:0)+"–"+Math.min((feedbackPage+1)*20,total)+" / "+total),next);root.append(nav);
 }finally{feedbackAdminBusy=false;if(feedbackQueued){feedbackQueued=false;queueMicrotask(()=>refreshAdminFeedback(true).catch(()=>{}));}}
}
function translationAdminPanel(){
 const w={
 ru:{title:"Перевод и лимиты текста",enable:"Разрешить перевод в закрытом пилоте",ready:"Бесплатный режим подтверждён",notReady:"Нужно подключить AI и подтвердить бесплатный тариф Cloudflare",used:"Сегодня (UTC)",month:"В этом месяце",requests:"Запросы",chars:"Символы на входе",output:"Символы перевода",perAccount:"На аккаунт",site:"На весь сайт",write:"Ввод",translate:"Перевод",fields:"Ограничения по полям",save:"Сохранить лимиты",refresh:"Обновить статистику",saved:"Лимиты сохранены",error:"Проверьте значения или подключение",hint:"Переписка и заказы переводятся по запросу. Ноль в столбце перевода отключает новые переводы поля. Символы считаются при обращении к AI, включая неудачные запросы. Кэш не расходует квоту.",users:"Расход по аккаунтам",names:["Чат","Описание заказа","О себе","Опыт","Квалификация","Рекомендации","Поддержка","Предложение по заказу","Спор"]},
 fi:{title:"Käännös ja tekstirajat",enable:"Salli käännös suljetussa pilotissa",ready:"Maksuton tila vahvistettu",notReady:"AI-sidos ja maksuttoman Cloudflare-tilan vahvistus tarvitaan",used:"Tänään (UTC)",month:"Tässä kuussa",requests:"Pyynnöt",chars:"Syötemerkit",output:"Käännösmerkit",perAccount:"Tiliä kohti",site:"Koko sivusto",write:"Syöte",translate:"Käännös",fields:"Kenttäkohtaiset rajat",save:"Tallenna rajat",refresh:"Päivitä tilastot",saved:"Rajat tallennettu",error:"Tarkista arvot tai yhteys",hint:"Viestit ja tilaukset käännetään pyynnöstä. Nolla estää kentän uudet käännökset. Myös epäonnistuneet AI-pyynnöt lasketaan. Välimuisti ei kuluta kiintiötä.",users:"Tilikohtainen käyttö",names:["Keskustelu","Tilauksen kuvaus","Esittely","Kokemus","Pätevyys","Suositukset","Tuki","Tilausehdotus","Riita"]},
 en:{title:"Translation and text limits",enable:"Allow translation in the closed pilot",ready:"Free mode confirmed",notReady:"AI binding and Cloudflare Free plan confirmation required",used:"Today (UTC)",month:"This month",requests:"Requests",chars:"Input characters",output:"Translated characters",perAccount:"Per account",site:"Whole site",write:"Input",translate:"Translation",fields:"Limits by field",save:"Save limits",refresh:"Refresh statistics",saved:"Limits saved",error:"Check values or connection",hint:"Chats and orders translate on demand. Zero disables new translations of a field. AI attempts, including failures, count; cache hits do not.",users:"Usage by account",names:["Chat","Order description","Bio","Experience","Qualifications","References","Support","Order proposal","Dispute"]}
 }[lang];
 const n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const root=n("section"),state=n("p"),status=n("p"),stats=n("div"),form=n("div"),save=n("button",w.save),refresh=n("button",w.refresh),input=n("input"),label=n("label");
 root.id="translationAdmin";root.classList.add("translation-admin");form.className="translation-settings-grid";stats.className="translation-stats";status.setAttribute("role","status");input.type="checkbox";input.disabled=true;label.className="admin-check";label.append(input,n("span",w.enable));save.type=refresh.type="button";save.disabled=true;
 const fields=Object.keys(FIELD_CAPS),controls=new Map();let dirty=false,busy=false;
 const numeric=(key,min,max)=>{const e=n("input");e.id="translation-limit-"+key.replace(".","-");e.type="number";e.min=min;e.max=max;e.step=1;e.required=true;e.setAttribute("aria-label",key);controls.set(key,e);e.oninput=()=>{dirty=true;save.disabled=busy;};return e;};
 const grid=n("div");grid.className="translation-limit-table";grid.append(n("strong",""),n("strong",w.site),n("strong",w.perAccount),n("span",w.requests),numeric("requests",1,30),numeric("accountRequests",1,30),n("span",w.chars),numeric("chars",100,60000),numeric("accountChars",100,60000));
 const table=n("div");table.className="translation-limit-table";table.append(n("strong",w.fields),n("strong",w.write),n("strong",w.translate));
 fields.forEach((k,i)=>table.append(n("span",w.names[i]),numeric("write."+k,k==="bio"?30:k==="order"||k==="experience"?10:3,FIELD_CAPS[k]),numeric("translate."+k,0,FIELD_CAPS[k])));
 const warningLabel=n("label",({ru:"Предупреждать о большом объёме чата (символов в сутки; 0 — выключено)",fi:"Varoitus pitkästä keskustelusta (merkkiä päivässä; 0 = pois)",en:"Chat usage warning (characters per day; 0 = off)"}[lang]));warningLabel.append(numeric("chatWarning",0,100000));form.append(grid,table,warningLabel,save);root.append(n("h2",w.title),state,label,n("p",w.hint),form,status,stats,refresh,translationPreference(lang,"owner",true));
 const format=v=>Number(v||0).toLocaleString(lang);
 const paint=data=>{
  state.textContent=data.ready?w.ready:w.notReady;input.checked=data.enabled;input.disabled=!data.ready||busy;
  if(!dirty){for(const [k,e] of controls){const [a,b]=k.split(".");e.value=b?data.policy[a][b]:data.policy[a];}setTextPolicy(data.policy);}
  const t=data.totals;stats.replaceChildren();
  for(const [key,title] of [["today",w.used],["month",w.month]]){const card=n("div");card.className="translation-stat-card";card.append(n("strong",title),n("p",w.requests+": "+format(t[key+"_requests"])+(key==="today"?" / "+format(data.policy.requests):"")),n("p",w.chars+": "+format(t[key+"_chars"])+(key==="today"?" / "+format(data.policy.chars):"")),n("p",w.output+": "+format(t[key+"_output"])));stats.append(card);}
  const users=n("div");users.className="translation-accounts";users.append(n("h3",w.users));
  for(const a of data.accounts){const card=n("div");card.className="translation-stat-card";card.append(n("strong",a.alias+" · #"+a.account),n("p",w.used+": "+format(a.today_chars)+" / "+format(data.policy.accountChars)+" · "+format(a.today_requests)+" / "+format(data.policy.accountRequests)),n("p",w.month+": "+format(a.month_chars)+" · "+format(a.month_requests)+" "+w.requests.toLowerCase()));users.append(card);}stats.append(users);
 };
 const load=async()=>{try{paint(await api("admin/translation"));}catch{state.textContent=w.error;}};
 save.onclick=async()=>{const p=structuredClone(DEFAULT_POLICY);for(const [k,e] of controls){const [a,b]=k.split(".");if(b)p[a][b]=Number(e.value);else p[a]=Number(e.value);}if(!validPolicy(p)){status.textContent=w.error;return;}busy=true;save.disabled=true;try{const data=await api("admin/translation",{policy:p});dirty=false;for(const e of controls.values())dirtyAdminFields.delete(e.id);paint(data);status.textContent=w.saved;}catch{status.textContent=w.error;}finally{busy=false;save.disabled=!dirty;await load();}};
 input.onchange=async()=>{busy=true;input.disabled=true;try{paint(await api("admin/translation",{enabled:input.checked}));}catch{status.textContent=w.error;}finally{busy=false;await load();}};
 refresh.onclick=load;load();return root;
}
function jessicaAdminPanel(){
 const w={ru:{title:"Джессика · AI и уведомления",enabled:"Разрешить уточнение темы через AI",requests:"Запросов Джессики в сутки на сайт (0–10)",accountRequests:"Запросов на аккаунт (0–3)",chars:"Максимум символов вопроса (50–300)",typing:"Печатать ответ постепенно",speed:"Скорость печати",slow:"Медленно",fast:"Быстро",speedUnit:"мс на символ",animation:"Анимация портрета",email:"Почтовые уведомления администратору",save:"Сохранить",ready:"AI готов",notReady:"Бесплатный AI не подтверждён",mailReady:"Resend настроен",mailMissing:"Resend не настроен: нужны секрет и адреса Cloudflare",used:"Запросы сегодня",mail:"Письма за 24 часа: принято / попыток",error:"Не удалось сохранить или загрузить настройки",saved:"Настройки сохранены",hint:"Локальные ответы не расходуют AI. AI только определяет тему; общая квота с переводчиком. Письма не содержат текст обращения."},fi:{title:"Jessica · AI ja ilmoitukset",enabled:"Salli aiheen tunnistaminen AI:lla",requests:"Jessica-pyyntöjä päivässä (0–10)",accountRequests:"Pyyntöjä tilille (0–3)",chars:"Kysymyksen enimmäispituus (50–300)",typing:"Kirjoita vastaus asteittain",speed:"Kirjoitusnopeus",slow:"Hitaasti",fast:"Nopeasti",speedUnit:"ms / merkki",animation:"Muotokuvan animaatio",email:"Sähköposti-ilmoitukset ylläpidolle",save:"Tallenna",ready:"AI valmis",notReady:"Maksutonta AI:ta ei vahvistettu",mailReady:"Resend määritetty",mailMissing:"Resend ei ole määritetty",used:"Pyyntöjä tänään",mail:"Viestit 24 h: hyväksytyt / yritykset",error:"Asetuksia ei voitu ladata tai tallentaa",saved:"Asetukset tallennettu",hint:"Paikalliset vastaukset eivät käytä AI:ta. AI tunnistaa aiheen, sama kiintiö kuin käännöksillä. Sähköposti ei sisällä tukiviestiä."},en:{title:"Jessica · AI and notifications",enabled:"Allow AI topic matching",requests:"Jessica requests per day (0–10)",accountRequests:"Requests per account (0–3)",chars:"Maximum question characters (50–300)",typing:"Type answers gradually",speed:"Typing speed",slow:"Slow",fast:"Fast",speedUnit:"ms per character",animation:"Portrait animation",email:"Email notifications to admin",save:"Save",ready:"AI ready",notReady:"Free AI not confirmed",mailReady:"Resend configured",mailMissing:"Resend not configured: Cloudflare secret and addresses required",used:"Requests today",mail:"Emails in 24 h: accepted / attempts",error:"Could not load or save settings",saved:"Settings saved",hint:"Local replies use no AI. AI only matches topics, sharing the translation budget. Emails omit ticket text."}}[lang];
 const speedInterval=value=>68-Number(value);const n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;},root=n("section"),status=n("p"),form=n("div"),save=n("button",w.save),controls={};root.id="jessicaAdmin";root.className="translation-admin";status.setAttribute("role","status");save.type="button";save.disabled=true;
 for(const [k,min,max] of [["enabled"],["requests",0,10],["accountRequests",0,3],["chars",50,300],["typing"],["speed",8,60],["animation"],["email"]]){const label=n("label"),input=n("input");input.id="jessica-"+k;input.type=min===undefined?"checkbox":"number";if(min!==undefined){input.min=min;input.max=max;input.step=1;}else label.className="admin-check";input.disabled=true;controls[k]=input;
 if(k==="speed"){
  input.type="range";label.className="jessica-speed-control";const heading=n("span",w.speed),ends=n("span"),value=n("output");
  value.id="jessica-speed-value";value.setAttribute("for",input.id);ends.className="jessica-speed-ends";ends.append(n("span",w.slow),value,n("span",w.fast));label.append(heading,input,ends);
  const sync=()=>{const t=speedInterval(input.value)+" "+w.speedUnit;value.textContent=t;input.setAttribute("aria-valuetext",t);};input.setAttribute("aria-label",w.speed);input.addEventListener("input",sync);input.addEventListener("change",sync);input.syncJessicaSpeed=sync;sync();
 }else label.append(input,n("span",w[k]));form.append(label);}
 let ready=false;
 const paint=data=>{ready=data.ready;for(const [k,input] of Object.entries(controls)){input.disabled=k==="enabled"&&!ready;if(input.type==="checkbox")input.checked=k==="enabled"&&!ready?false:data.settings[k];else input.value=k==="speed"?speedInterval(data.settings[k]):data.settings[k];input.syncJessicaSpeed?.();}status.textContent=(ready?w.ready:w.notReady)+" · "+(data.emailReady?w.mailReady:w.mailMissing)+" · "+w.used+": "+data.totals.requests+" / "+data.settings.requests+" · "+w.mail+": "+data.mail.accepted+" / "+data.mail.attempts+" (max "+data.mail.limit+")";save.disabled=false;};
 save.onclick=async()=>{save.disabled=true;try{const settings=Object.fromEntries(Object.entries(controls).map(([k,e])=>[k,e.type==="checkbox"?e.checked:k==="speed"?speedInterval(e.value):Number(e.value)]));paint(await api("admin/jessica",{settings}));status.textContent=w.saved+" · "+status.textContent;for(const e of Object.values(controls))dirtyAdminFields.delete(e.id);}catch{status.textContent=w.error;save.disabled=false;}};
 root.append(n("h2",w.title),n("p",w.hint),form,save,status);api("admin/jessica").then(paint).catch(()=>status.textContent=w.error);return root;
}
const insuranceSwitchCopy={ru:{label:"Включить страхование",off:"Выключено",on:"Включено",blocked:"Включение доступно после подключения и проверки реального страховщика.",failed:"Не удалось изменить состояние страхования."},fi:{label:"Ota vakuutus käyttöön",off:"Pois käytöstä",on:"Käytössä",blocked:"Käyttöönotto on mahdollista, kun vakuuttajan integraatio on vahvistettu.",failed:"Vakuutuksen tilaa ei voitu muuttaa."},en:{label:"Enable insurance",off:"Disabled",on:"Enabled",blocked:"Activation requires a verified insurer integration.",failed:"Could not change insurance status."}};
const insuranceCopy={
 ru:{title:"Страхование",subtitle:"Страховые взносы и подключение партнёра",status:"Страхование не подключено",warning:"Это черновик для закрытого тестирования. Полисы не выдаются, страховые взносы не списываются, реального покрытия нет.",partner:"Потенциальный партнёр",none:"Не выбран",tariff:"Модель расчёта",percentage:"Процент от стоимости работы",fixed:"Фиксированная сумма",provider:"Тариф по API страховщика (не подключён)",rate:"Ставка, %",fixedFee:"Фиксированная сумма, €",minimum:"Минимальный взнос, €",save:"Сохранить черновик",saved:"Черновик сохранён",reload:"Загрузить сохранённое",estimate:"Тестовый расчёт заказа",category:"Категория",labour:"Работа, €",expenses:"Возмещение расходов, €",calculate:"Рассчитать",helper:"Исполнителю",platform:"Комиссия Apukaveri",premium:"Расчётный страховой взнос (не взимается)",total:"Условная итоговая стоимость",actual:"Реально начисляемый страховой взнос",unknown:"Требуется ответ страховщика",error:"Не удалось выполнить операцию. Проверьте сумму или загрузите актуальный черновик.",loading:"Загрузка…",later:"До реального запуска",next:"Необходимы подтверждённый страховой продукт, договор с партнёром, отдельные полисы по заказам, правила возврата взносов, страховые заявления и проверка доказательств. Для бесплатной помощи нужна отдельная модель финансирования."},
 fi:{title:"Vakuutukset",subtitle:"Vakuutusmaksut ja kumppanin liittäminen",status:"Vakuutusta ei ole liitetty",warning:"Luonnos suljettuun testiin. Vakuutuksia ei myönnetä, vakuutusmaksuja ei veloiteta eikä vakuutusturvaa ole.",partner:"Mahdollinen kumppani",none:"Ei valittu",tariff:"Laskentatapa",percentage:"Prosentti työn hinnasta",fixed:"Kiinteä summa",provider:"Vakuuttajan API-hinta (ei liitetty)",rate:"Prosentti, %",fixedFee:"Kiinteä summa, €",minimum:"Vähimmäismaksu, €",save:"Tallenna luonnos",saved:"Luonnos tallennettu",reload:"Lataa tallennettu",estimate:"Tilauksen testilaskelma",category:"Palveluluokka",labour:"Työ, €",expenses:"Kulujen korvaus, €",calculate:"Laske",helper:"Auttajalle",platform:"Apukaverin palvelumaksu",premium:"Arvioitu vakuutusmaksu (ei veloiteta)",total:"Laskennallinen kokonaishinta",actual:"Veloitettava vakuutusmaksu",unknown:"Vakuuttajan vastaus tarvitaan",error:"Toiminto epäonnistui. Tarkista summa tai lataa ajantasainen luonnos.",loading:"Ladataan…",later:"Ennen käyttöönottoa",next:"Tarvitaan vahvistettu vakuutustuote, kumppanisopimus, tilauskohtaiset vakuutukset, palautussäännöt, vahinkoilmoitukset ja todisteiden tarkistus. Maksuton apu tarvitsee oman rahoitusmallin."},
 en:{title:"Insurance",subtitle:"Premium estimates and partner integration",status:"Insurance not connected",warning:"Closed-pilot draft only. No policies are issued, no premiums are charged and no actual coverage exists.",partner:"Potential partner",none:"Not selected",tariff:"Calculation method",percentage:"Percentage of labour price",fixed:"Fixed amount",provider:"Insurer API price (not connected)",rate:"Rate, %",fixedFee:"Fixed amount, €",minimum:"Minimum premium, €",save:"Save draft",saved:"Draft saved",reload:"Load saved draft",estimate:"Order test estimate",category:"Category",labour:"Labour, €",expenses:"Reimbursement, €",calculate:"Calculate",helper:"Helper receives",platform:"Apukaveri service fee",premium:"Estimated premium (not charged)",total:"Illustrative total",actual:"Actual premium charged",unknown:"Insurer response required",error:"Operation failed. Check the amount or reload the current draft.",loading:"Loading…",later:"Before live launch",next:"A confirmed product, partner agreement, per-order policies, premium refund rules, claim submission and evidence review are required. Free assistance needs its own funding model."}
};
function insuranceExerciseAdmin(){
 const words={ru:{title:"Учебное страхование",label:"Разрешить имитацию страхования",notice:"Отдельно от реального страхования. Условные полисы и оплата взноса не создают покрытия и не списывают деньги даже из тестового кошелька.",count:"Оформлено учебных документов",error:"Не удалось сохранить настройку. Обновите раздел.",refresh:"Обновить"},fi:{title:"Vakuutusharjoitus",label:"Salli vakuutuksen simulointi",notice:"Erillään oikeasta vakuutuksesta. Kuvitteellinen vakuutus ja maksu eivät anna turvaa eivätkä veloita edes testisaldoa.",count:"Valmiit harjoitusasiakirjat",error:"Asetusta ei voitu tallentaa. Päivitä näkymä.",refresh:"Päivitä"},en:{title:"Insurance exercise",label:"Enable insurance simulation",notice:"Separate from real insurance. Fictional policies and premium payments provide no cover and do not debit even the test wallet.",count:"Issued exercise documents",error:"Could not save setting. Refresh the section.",refresh:"Refresh"}}[lang];
 const n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const root=n("section"),label=n("label"),toggle=n("input"),status=n("p"),refresh=n("button",words.refresh);root.id="insuranceExerciseAdmin";root.className="insurance-activation";toggle.type="checkbox";toggle.id="insurance-demo-enabled";toggle.setAttribute("role","switch");toggle.disabled=true;refresh.type="button";status.setAttribute("role","status");label.append(toggle,n("span",words.label));root.append(n("h2",words.title),n("p",words.notice),label,status,refresh);
 let state=null,busy=false;
 const paint=r=>{state=r;toggle.checked=r.enabled===true;status.textContent=words.count+": "+r.issued_count;};
 const run=async(change)=>{if(busy)return;busy=true;toggle.disabled=refresh.disabled=true;try{paint(await api("admin/insurance/demo",change));}catch{if(state)toggle.checked=state.enabled;status.textContent=words.error;}finally{busy=false;toggle.disabled=!state;refresh.disabled=false;}};
 refresh.onclick=()=>run();toggle.onchange=()=>run({enabled:toggle.checked,version:state.version});run();return root;
}
function insuranceAdminPanel(){
 const w=insuranceCopy[lang],sw=insuranceSwitchCopy[lang],n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const root=n("section"),status=n("p",w.loading),warning=n("p",w.warning),head=n("h2",w.status),controls=n("div"),quote=n("section"),result=n("output");
 root.id="insuranceAdmin";status.setAttribute("role","status");result.setAttribute("aria-live","polite");warning.className="notice";
 const field=(title,input)=>{const l=n("label",title);l.append(input);return l;};
 const select=(pairs,id)=>{const e=n("select");if(id)e.id=id;for(const [v,label] of pairs)e.append(new Option(label,v));return e;};
 const number=(id,max,value)=>{const e=n("input");if(id)e.id=id;e.type="number";e.min="0";e.max=String(max);e.step=".01";e.required=true;e.value=String(value);e.inputMode="decimal";return e;};
 const provider=select([["none",w.none],["qover","Qover"],["cachet","Cachet"],["onsi","Onsi"],["lahitapiola","LähiTapiola"],["pohjola","Pohjola"],["if","If"],["covergenius","Cover Genius"]],"insurance-provider");
 const mode=select(["percentage","fixed","provider"].map(x=>[x,w[x]]),"insurance-mode");
 const rate=number("insurance-rate",100,0),fixed=number("insurance-fixed",100000,0),minimum=number("insurance-minimum",100000,0);
 const config=[provider,mode,rate,fixed,minimum];
 const activation=n("div"),toggle=n("input"),toggleLabel=n("label"),toggleState=n("strong",sw.off),toggleHint=n("p",sw.blocked);
 activation.className="insurance-activation";toggle.type="checkbox";toggle.id="insurance-enabled";toggle.setAttribute("role","switch");toggle.disabled=true;
 toggleHint.id="insurance-switch-hint";toggle.setAttribute("aria-describedby",toggleHint.id);
 toggleLabel.append(toggle,n("span",sw.label));activation.append(toggleLabel,toggleState,toggleHint);
 const save=n("button",w.save),reload=n("button",w.reload),calc=n("button",w.calculate);
 for(const b of [save,reload,calc])b.type="button";
 const category=select(cats.map(c=>[c.id,c[lang]])),labour=number(null,100000,50),expenses=number(null,100000,0);
 controls.append(field(w.partner,provider),field(w.tariff,mode),field(w.rate,rate),field(w.fixedFee,fixed),field(w.minimum,minimum),save,reload);
 quote.append(n("h2",w.estimate),field(w.category,category),field(w.labour,labour),field(w.expenses,expenses),calc,result);
 root.append(head,activation,warning,controls,status,quote,insuranceExerciseAdmin(),n("h2",w.later),n("p",w.next));
 let version=null,busy=false,integrationReady=false,enabled=false;
 const cents=e=>{if(!e.value||!e.checkValidity())throw Error("invalid");return Math.round(Number(e.value)*100);};
 const readDraft=()=>({provider:provider.value,mode:mode.value,bps:cents(rate),fixed_cents:cents(fixed),min_cents:cents(minimum),version});
 const clearDraft=()=>{for(const e of config)dirtyAdminFields.delete(e.id);};
 const lock=()=>{for(const e of config)e.disabled=busy||version===null;save.disabled=calc.disabled=busy||version===null;reload.disabled=busy;toggle.disabled=busy||version===null||(!integrationReady&&!enabled);};
 const paint=data=>{const d=data.draft;version=d.version;integrationReady=data.integration_ready===true;enabled=data.enabled===true;toggle.checked=enabled;toggleState.textContent=enabled?sw.on:sw.off;toggleHint.hidden=integrationReady;provider.value=d.provider;mode.value=d.mode;rate.value=d.bps/100;fixed.value=d.fixed_cents/100;minimum.value=d.min_cents/100;};
 const load=async()=>{if(busy)return;busy=true;lock();try{paint(await api("admin/insurance"));clearDraft();status.textContent=w.status;result.replaceChildren();}catch{status.textContent=w.error;}finally{busy=false;lock();}};
 const clearQuote=()=>result.replaceChildren();
 for(const e of [...config,category,labour,expenses])e.addEventListener("input",clearQuote);
 reload.onclick=load;
 toggle.onchange=async()=>{if(busy)return;const requested=toggle.checked;busy=true;lock();
 try{paint(await api("admin/insurance/enabled",{enabled:requested,version}));status.textContent=enabled?sw.on:sw.off;clearQuote();}
 catch{toggle.checked=enabled;status.textContent=sw.failed;}
 finally{dirtyAdminFields.delete(toggle.id);busy=false;lock();}};
 save.onclick=async()=>{if(busy)return;busy=true;lock();try{paint(await api("admin/insurance",readDraft()));clearDraft();status.textContent=w.saved;clearQuote();}catch{status.textContent=w.error;}finally{busy=false;lock();}};
 calc.onclick=async()=>{if(busy)return;busy=true;lock();try{
   const a=cents(labour),r=cents(expenses),draft=readDraft(),cat=Number(category.value);
   if(cat===13&&(a||r))throw Error("volunteer");
   const [q,f]=await Promise.all([api("admin/insurance/estimate",{category:cat,labour:a,reimbursement:r,draft}),api("admin/customer-fee-preview",{labour:a,reimbursement:r,processing:0})]);
   const rows=[[w.helper,money(f.helperTotal)],[w.platform,money(f.serviceFee)],[w.premium,q.estimated_cents===null?w.unknown:money(q.estimated_cents)],[w.total,q.estimated_cents===null?w.unknown:money(f.customerTotal+q.estimated_cents)],[w.actual,money(q.charged_cents)]];
   const list=n("dl");for(const [label,value] of rows)list.append(n("dt",label),n("dd",value));result.replaceChildren(list);
 }catch{result.textContent=w.error;}finally{busy=false;lock();}};
 lock();load();return root;
}

function organizeAdmin(r,review){
 const panel=el("panel"),w=adminNavWords[lang],sections=Object.fromEntries(adminPages.map((key,i)=>{const page=document.createElement("div");page.dataset.adminScreen=key;page.hidden=true;const h=document.createElement("h1");h.textContent=(key==="mail"?mailAdminCopy[lang].title:key==="backups"?backupWords[lang].title:teamWords[lang][key])|| (key==="contracts"?contractAdminTitle(lang):key==="insurance"?insuranceCopy[lang].title:key==="business"?businessReviewCopy[lang].title:w[i]);page.append(h);return [key,page];}));
 const keep=(id,key)=>{const target=el(id);if(target){const section=target.closest("section");if(section)sections[key].append(section);}};
 const overview=document.createElement("div");overview.className="cards";
 for(const [key,label,value] of [["disputes",w[11],lastSupportCount],["business",businessReviewCopy[lang].title,lastBusinessCount],["users",w[1],r.users.registered],["orders",w[12],r.orders.filter(x=>x.provider&&!x.cancelled&&!x.completed&&!x.disputed).length],["finance",t(7),money(r.totals.net_accrual??r.totals.accrual??0)]]){const card=document.createElement("button");card.type="button";card.className="admin-kpi";const title=document.createElement("span");title.textContent=label;const amount=document.createElement("strong");amount.textContent=String(value);if(key==="disputes")amount.dataset.openDisputes="1";if(key==="business")amount.dataset.openBusiness="1";card.append(title,amount);card.onclick=()=>goAdmin(key);overview.append(card);}sections.overview.append(overview);
 if(isOwner())sections.users.append(inviteTesterPanel());
 const hint=document.createElement("p");hint.textContent=w[19];sections.users.append(hint);
 if(lastAdminUsers){hint.remove();const content=document.createElement("div");userManagement(content,lastAdminUsers);sections.users.append(content);}else{const p=document.createElement("p");p.textContent=supportWords[lang].error;sections.users.append(p);}
 keep("filter","orders");
 const status=x=>x.disputed?w[3]:x.dispute_status==="resolved"?w[18]:x.cancelled?w[17]:x.completed?w[16]:x.provider?w[15]:x.start<=Date.now()?w[13]:w[14];
 sections.orders.append(adminTable(r.orders.filter(x=>!x.deleted_at).map(x=>["#"+x.id,cats.find(c=>c.id===x.category)?.[lang],x.city,new Date(x.start).toLocaleString(lang,{timeZone:"Europe/Helsinki"}),status(x)]),[t(32),t(20),t(19),t(38),w[2]]));
 sections.disputes.append(feedbackAdminPanel());keep("supportCenter","disputes");drawDisputeTabs(sections.disputes);if(review.children.length>1)sections.finance.append(review);
 for(const id of ["rate","customer-fee-result","who","order","ledger","invoices"])keep(id,"finance");
 keep("cat","services");sections.services.append(helperAccessPanel());sections.business.append(businessReviewPanel());keep("helpers","analytics");keep("events","logs");
 const all=panel.querySelector(".cards");if(all)sections.analytics.append(all);
 const note=document.createElement("p");note.textContent=paymentStatus[lang];sections.finance.append(note);sections.insurance.append(insuranceAdminPanel());sections.contracts.append(contractsPanel({api,locale:lang,admin:true}));sections.team.append(teamPanel());sections.legal.append(legalPanel());sections.chat.append(teamChatPanel());sections.backups.append(backupPanel());sections.mail.append(mailAdminPanel());
 const settings=document.createElement("section"),push=document.createElement("button");push.type="button";push.id="adminPush";paintAdminPush(push);push.onclick=async()=>{push.disabled=true;try{if(!await syncAdminPush(true))supportNotice(supportWords[lang].error);}catch{supportNotice(supportWords[lang].error);}finally{push.disabled=false;}};
 const logout=document.createElement("button");logout.type="button";logout.textContent=supportWords[lang].logout;logout.onclick=async()=>{try{await api("admin/logout",{});location.replace("/admin");}catch{supportNotice(supportWords[lang].error);}};
 const refresh=document.createElement("button");refresh.type="button";refresh.textContent=w[20];refresh.onclick=()=>{if(hasAdminDraft()){supportNotice(adminReviewWords[lang].draft);return;}render().catch(()=>supportNotice(supportWords[lang].error));};const release=document.createElement("button");release.type="button";release.textContent=adminReviewWords[lang].update;release.onclick=()=>checkAdminRelease(release);const version=document.createElement("p");version.textContent=adminReviewWords[lang].version+": "+adminInstalledVersion();const notifications=document.createElement("section"),account=document.createElement("section");
 settings.className=notifications.className=account.className="admin-topic-actions";settings.append(release,version,refresh);notifications.append(push);account.append(logout);
 organizeSettings(sections.settings,{update:settings,notifications,account,translation:translationAdminPanel(),jessica:jessicaAdminPanel()});
 const sw=settingsCopy[lang];
 foldAdminSection(sections.orders.querySelector("section"),"order-filter",sw.filter);
 foldAdminSection([...sections.orders.children].find(n=>n.tagName==="SECTION"),"order-list",sw.orders);
 for(const [id,key] of [["rate","payment-policy"],["customer-fee-result","customer-fee"],["who","helper-fee"],["order","finance-entry"],["ledger","ledger"],["invoices","invoices"]])foldAdminSection(sections.finance.querySelector("#"+id)?.closest("section"),key);
 if(review.parentElement===sections.finance)foldAdminSection(review,"payment-review");
 foldAdminSection(sections.services.querySelector("#cat")?.closest("section"),"category-edit");
 foldAdminSection(sections.services.querySelector("#helperAccessPanel"),"service-rules");
 foldAdminSection(sections.users.querySelector("#pilotInvitations"),"invitations",sw.invites);
 foldAdminSection(sections.analytics.querySelector("#helpers")?.closest("section"),"helper-stats",sw.helpers);
 foldAdminSection(sections.logs.querySelector("#events")?.closest("section"),"events",sw.events);
 const output=el("status");panel.replaceChildren(...adminPages.map(k=>sections[k]),output);drawAdminNavigation();goAdmin(adminPage,false);syncAdminPush().catch(()=>{});
}
window.addEventListener("hashchange",()=>goAdmin(location.hash.slice(1),false));
window.addEventListener("popstate",()=>goAdmin(location.hash.slice(1),false));
function recordAdminDraft(event){const node=event.target;if(node.id&&!node.readOnly&&node.matches("input,select,textarea")){dirtyAdminFields.set(node.id,{value:node.value,checked:node.checked});if(node.id==="cat")for(const id of ["name-fi","name-ru","name-en","percent"]){const input=el(id);if(input)dirtyAdminFields.set(id,{value:input.value,checked:input.checked});}}}
el("panel").addEventListener("input",recordAdminDraft);el("panel").addEventListener("change",recordAdminDraft);
async function render() {
  document.documentElement.lang = lang;
  el("lang").value = lang;
  renderCompactSettings();
  adminAccess=await api("admin/access");
  if(!isOwner()){lastAdminUsers=await api("admin/users");renderStaff(lastAdminUsers);return;}
  const [r, c, users] = await Promise.all([
    api("admin/report?" + filters),
    api("categories"),api("admin/users").catch(()=>null),
  ]);lastAdminUsers=users;
  cats = c;
  const done = r.orders.filter((o) => o.completed),
    sum = (arr, f) => arr.reduce((n, x) => n + f(x), 0);
  const cards = [
    [46, r.orders.filter((o) => o.cancelled).length],
    [40, r.users.active],
    [41, r.notifications.offered],
    [42, r.notifications.viewed],
    [43, money(sum(r.invoices, (i) => i.outstanding))],
    [1, r.users.registered],
    [2, r.users.available],
    [3, r.orders.length],
    [4, r.orders.filter((o) => o.provider).length],
    [5, done.length],
    [6, r.orders.filter((o) => o.disputed).length],
    [28, r.orders.filter((o) => !o.labour).length],
    [29, sum(done, (o) => (o.end - o.start) / 3600000).toFixed(1)],
    [30, money(sum(done, (o) => o.labour))],
    ...[
      ["accrual", 7],
      ["fee_received", 8],
      ["refund", 9],
      ["payout", 10],
    ].map(([k, i]) => [i, money(r.totals[k] || 0)]),
  ];
  el("panel").innerHTML =
    "<h1>" +
    t(0) +
    "</h1><p>" +
    t(37) +
    '</p><section class="row">' +
    field(19, "city") +
    '<label>'+t(20)+'<select id="category"></select></label>' +
    field(21, "helper", "number") +
    field(38, "from", "date") +
    field(39, "to", "date") +
    btn(22, "filter") + '<button id="clearFilters" type="button">'+qaAdminCopy[lang].clear+'</button><output id="filterStatus" role="status"></output>' +
    '</section><div class="cards">' +
    cards
      .map(
        ([i, v]) =>
          '<div class="card">' + t(i) + "<strong>" + v + "</strong></div>",
      )
      .join("") +
    "</div><section><h2>" +
    t(11) +
    "</h2><p>" + paymentStatus[lang] + '</p><div class="row">' +
    field(12, "rate", "number") +
    field(13, "split", "checkbox") +
    field(14, "cash", "checkbox") +
    btn(15, "policy") +
    "</div></section>" + customerFeePanel() + "<section><h2>" +
    t(23) +
    '</h2><select id="cat"></select><div class="row">' +
    langs
      .map(
        (l) =>
          "<label>" + l.toUpperCase() + '<input id="name-' + l + '"></label>',
      )
      .join("") +
    field(24, "percent", "number") +
    btn(15, "savecat") +
    "</div></section><section><h2>" +
    t(36) +
    '</h2><div class="row">' +
    field(21, "who", "number") +
    field(24, "custom", "number") +
    btn(15, "savehelper") +
    "</div></section><section><h2>" +
    t(31) +
    '</h2><div class="row">' +
    field(32, "order", "number") +
    '<select id="kind"></select>' +
    field(33, "amount", "number") +
    field(34, "reason") +
    btn(15, "entry") + '<output id="entryStatus" role="status"></output>' +
    "</div></section><section><h2>" +
    t(17) +
    '</h2><a id="csv">' +
    t(35) +
    '</a><div class="scroll" id="ledger"></div></section><section><h2>' +
    t(44) +
    '</h2><div class="scroll" id="invoices"></div></section><section><h2>' +
    t(45) +
    '</h2><div class="scroll" id="helpers"></div></section><section><h2>' +
    t(16) +
    '</h2><div class="scroll" id="events"></div></section><output id="status" aria-live="polite"></output>';
  const reviewText = {
    fi: ["Tarkistettavat testimaksut", "Riita", "Vahvistus puuttuu", "Vapauta katevaraus"],
    en: ["Test payments to review", "Dispute", "Confirmation overdue", "Release card hold"],
    ru: ["Тестовые платежи на проверке", "Спор", "Нет подтверждения", "Снять резерв"],
  }[lang];
  const review = document.createElement("section");
  const heading = document.createElement("h2");
  heading.textContent = reviewText[0];
  review.append(heading);
  for (const order of r.orders.filter(o =>
    ["reserved", "expired"].includes(o.card_status) && (o.disputed || o.review_overdue))) {
    const row = document.createElement("p");
    row.textContent = "#" + order.id + " · " + reviewText[order.disputed ? 1 : 2] + " ";
    const release = document.createElement("button");
    release.dataset.releasePayment = order.id;
    release.textContent = reviewText[3];
    row.append(release);
    review.append(row);
  }
  if (review.children.length > 1) el("panel").prepend(review);
  const supportSection=document.createElement("section");supportSection.id="supportCenter";el("panel").prepend(supportSection);
  await refreshSupport(true);
  el("csv").href = "/api/admin/export?" + filters;
  el("category").add(new Option(t(27),""));for(const c of cats)el("category").add(new Option(c[lang],c.id));
  for(const id of ["helper","order","amount"]){const input=el(id);input.min="1";input.step="1";}el("reason").maxLength=120;
  el("city").placeholder=qaAdminCopy[lang].city;
  for (const f of ["city", "category", "helper"]) el(f).value = filters.get(f) || "";
  for (const f of ["from", "to"])
    if (filters.has(f))
      el(f).value = helsinkiDate(Number(filters.get(f))-(f==="to"?1:0));
  el("rate").value = r.policy.rate;
  el("cash").checked = !!r.policy.allow_cash;
  el("split").checked = !!r.policy.allow_split;
  for (const c of cats) el("cat").add(new Option(c.icon + " " + c[lang], c.id));
  el("cat").onchange = () => {
    const c = cats.find((x) => x.id === Number(el("cat").value));
    langs.forEach((l) => (el("name-" + l).value = c[l]));
    el("percent").value = c.commission;
  };
  el("cat").onchange();
  for (const [k, i] of [
    ["fee_received", 8],
    ["refund", 9],
    ["payout", 10],
  ])
    el("kind").add(new Option(t(i), k));
  table(
    "invoices",
    r.invoices.map((i) => [
      "#" + i.order_id,
      money(i.cents),
      money(i.outstanding),
    ]),
    [32, 47, 51],
  );
  table(
    "helpers",
    r.helpers.map((h) => ["#" + h.helper, h.assigned, h.completed]),
    [21, 4, 5],
  );
  table(
    "ledger",
    r.entries.map((l) => [
      "#" + l.order_id,
      label(l.kind),
      money(l.cents),
      label(l.reason),
    ]),
    [32, 48, 47, 34],
  );
  table(
    "events",
    r.events.map((e) => [
      new Date(e.stamp * 1000).toLocaleString(lang),
      label(e.kind),
      e.order_id,
      e.actor,
      label(e.detail),
    ]),
    [49, 48, 32, 50, 34],
  );
  organizeAdmin(r,review);
  for(const [id,value] of dirtyAdminFields){const node=el(id);if(node){node.value=value.value;if(node.type==="checkbox")node.checked=value.checked;node.syncJessicaSpeed?.();}}
}
el("lang").onchange = () => {
  if(hasAdminDraft()){el("lang").value=lang;supportNotice(adminNavWords[lang][21]);return;}
  lang = el("lang").value;
  localStorage.setItem(key, lang);
  render().catch(err=>supportNotice(t(26)+" "+err.message));
};
el("panel").onclick = async (e) => {
  if (e.target.tagName !== "BUTTON") return;
  // Only legacy finance/filter controls belong to this delegated handler.
  // Modern panels own their buttons; do not re-render or disable them a second time.
  const id = e.target.id;
  if (!e.target.dataset.releasePayment && !["customer-fee-preview","filter","clearFilters","policy","savecat","savehelper","entry"].includes(id)) return;
  const n = (id) => Number(el(id).value);
  e.target.disabled = true;
  try {
    if (e.target.dataset.releasePayment)
      await api("admin/release-test-payment", {id: Number(e.target.dataset.releasePayment)});
    if (id === "customer-fee-preview") {
      const inputs = customerFeeFields.map((name) => el("estimate-" + name));
      if (inputs.some((input) => !input.value || !input.checkValidity()))
        throw Error("EUR");
      const quote = await api("admin/customer-fee-preview", Object.fromEntries(
        customerFeeFields.map((name, i) => [name, Math.round(inputs[i].valueAsNumber * 100)]),
      ));
      const result = el("customer-fee-result");
      const copy = customerFeeText[lang];
      result.replaceChildren(...[
        "serviceFee", "customerTotal", "helperTotal", "estimatedPlatformMargin",
      ].map((name, i) => {
        const line = document.createElement("div");
        line.textContent = copy[i + 5] + " — " + money(quote[name]);
        return line;
      }));
      e.target.disabled = false;
      return;
    }
    if(id==="clearFilters"){filters=new URLSearchParams();for(const k of ["city","category","helper","from","to"])dirtyAdminFields.delete(k);expandedAdminGroups.add("order-list");await render();return;}
    if(id==="filter"){
      const w=qaAdminCopy[lang],next=new URLSearchParams(),from=el("from").value,to=el("to").value;
      if(["helper","category"].some(k=>el(k).value&&(!Number.isSafeInteger(n(k))||n(k)<1))||from&&to&&from>to){el("filterStatus").textContent=w.filter;e.target.disabled=false;return;}
      for(const k of ["city","category","helper"]){const value=el(k).value.trim();if(value)next.set(k,value);}
      if(from){const start=resolveHelsinki(from,"00:00");if(start===null||start<0){el("filterStatus").textContent=w.filter;e.target.disabled=false;return;}next.set("from",String(start));}
      if(to){const d=new Date(to+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+1);const end=resolveHelsinki(d.toISOString().slice(0,10),"00:00");if(end===null||end<=0){el("filterStatus").textContent=w.filter;e.target.disabled=false;return;}next.set("to",String(end));}
      filters=next;expandedAdminGroups.add("order-list");
    }
    if (id === "policy")
      await api("admin/policy", {
        rate: n("rate"),
        split: el("split").checked,
        cash: el("cash").checked,
      });
    if (id === "savecat")
      await api("admin/category", {
        id: n("cat"),
        commission: n("percent"),
        ...Object.fromEntries(langs.map((l) => [l, el("name-" + l).value])),
      });
    if (id === "savehelper")
      await api("admin/rate", {
        scope: "helper",
        subject: n("who"),
        rate: el("custom").value === "" ? null : n("custom"),
      });
    if (id === "entry"){
      const w=qaAdminCopy[lang];
      if(!Number.isSafeInteger(n("order"))||n("order")<=0||!Number.isSafeInteger(n("amount"))||n("amount")<=0||!el("reason").value.trim()||el("reason").value.trim().length>120){el("entryStatus").textContent=w.entry;e.target.disabled=false;return;}
      await api("admin/entry", {
        id: n("order"),
        kind: el("kind").value,
        cents: n("amount"),
        reason: el("reason").value.trim(),
        ref: crypto.randomUUID(),
      });
    }
    for(const field of ({filter:["city","category","helper","from","to"],policy:["rate","cash","split"],savecat:["cat","name-fi","name-en","name-ru","percent"],savehelper:["who","custom"],entry:["order","kind","amount","reason"]}[id]||[]))dirtyAdminFields.delete(field);
    await render();
    el("status").textContent = id==="filter"?"":t(25);if(id==="entry")el("entryStatus").textContent=t(25);
  } catch (err) {
    if(id==="entry")el("entryStatus").textContent=err.message==="409"?qaAdminCopy[lang].conflict:qaAdminCopy[lang].entry;
    else if(id==="filter"||id==="clearFilters")el("filterStatus").textContent=qaAdminCopy[lang].filter;
    else el("status").textContent = t(26) + " " + err.message;
    e.target.disabled = false;
  }
};
render().catch((err) => (el("panel").textContent = t(26) + " " + err.message));
