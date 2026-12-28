import {reviewReasonText} from "./business-review-reasons.mjs";
import {mountCalendar,calendarTitle} from "./availability-calendar.mjs";
import {specialtyAxes,validSpecialty,specialtyLabel,volunteerIcon} from "./service-categories.mjs";
import { createOrderChat, disputeStage, disputeAmountLines, paidDisputeDetails, messengerBubble, messengerSend, translationText, translationPreference, configureTranslation, setTextPolicy, textLimit, characterCounter, contractsPanel, contractTitle } from "./order-chat-ui.mjs";
import { initTheme } from "./theme.mjs";
import { termsVersion, privacyVersion, registrationCopy } from "./registration-terms.mjs";
import { showLanguageChoices, readLanguageChoices } from "./profile-languages.mjs";
import { setLocationSelects } from "./location-select.mjs";
import { resolveHelsinki, helsinkiDate } from "./helsinki.mjs";
import { uploadAvatarPhoto, displayThumbnail, hasAvatar, avatarPreviewButton } from "./profile-tools.mjs";
const words = [
  [
    "Apua lähellä, kun sitä tarvitset.",
    "Помощь рядом, когда она нужна.",
    "Help nearby, when you need it.",
  ],
  ["Oma tili", "Личный кабинет", "My account"],
  [
    "Käytä vain keksittyjä testitietoja. Vahvistuskoodi näkyy paikallisen palvelimen päätteessä.",
    "Используйте только вымышленные данные. Код подтверждения появится в терминале локального сервера.",
    "Use invented test details only. The verification code appears in the local server terminal.",
  ],
  ["Sähköposti", "Электронная почта", "Email"],
  [
    "Salasana (12+ merkkiä)",
    "Пароль (от 12 символов)",
    "Password (12+ characters)",
  ],
  ["Muista minut", "Запомнить меня", "Remember me"],
  ["Rekisteröidy", "Регистрация", "Register"],
  ["Kirjaudu", "Войти", "Sign in"],
  ["Koodi", "Код", "Code"],
  ["Vahvista", "Подтвердить", "Verify"],
  ["Pyydä palautuskoodi", "Запросить код сброса", "Request reset code"],
  ["Aseta uusi salasana", "Установить новый пароль", "Set new password"],
  ["Oma profiili", "Моя анкета", "My profile"],
  ["Kaupunki", "Город", "City"],
  ["Palvelu", "Услуга", "Service"],
  ["Ota pyyntöjä", "Принимать заявки", "Accept requests"],
  ["Tallenna", "Сохранить", "Save"],
  ["Tilaukset", "Заказы", "Orders"],
  ["Luo pyyntö", "Создать заявку", "Create request"],
  ["Päivitä", "Обновить", "Refresh"],
  ["Hyväksy", "Принять", "Accept"],
  ["Kirjaudu ulos", "Выйти", "Sign out"],
  ["Valmis", "Готово", "Done"],
  ["Toiminto epäonnistui", "Действие не выполнено", "Action failed"],
  ["Vapaa", "Открыт", "Open"],
  ["Varattu", "Назначен", "Assigned"],
  ["Ei tilauksia", "Заказов пока нет", "No orders yet"],
  ["Etusivu", "Главная", "Home"],
  ["Omistajan hallinta", "Панель владельца", "Owner dashboard"],
  ["Käyttäjät", "Пользователи", "Users"],
  ["Palvelumaksu %", "Комиссия %", "Commission %"],
  ["Etsi auttajia", "Найти помощников", "Find helpers"],
  ["Kaikki sopivat", "Все подходящие", "All eligible"],
  ["Suosikit", "Избранные", "Favourites"],
  [
    "Suosikit ensin (5 min)",
    "Сначала избранные (5 минут)",
    "Favourites first (5 min)",
  ],
  ["Lisää suosikiksi", "Добавить в избранные", "Add favourite"],
  ["Poista suosikeista", "Убрать из избранных", "Remove favourite"],
  ["Varaa", "Забронировать", "Book"],
  ["Ilmoitus", "Объявление", "Listing"],
  ["Vastaanottajat", "Получатели", "Recipients"],
  [
    "Huomenna 12–13 · Helsinki",
    "Завтра 12–13 · Хельсинки",
    "Tomorrow 12–13 · Helsinki",
  ],
  ["Ei vapaita auttajia", "Свободных помощников нет", "No available helpers"],
  ["Työ tehty", "Работа выполнена", "Work completed"],
  [
    "Käteismaksu vahvistettu",
    "Подтвердить наличный расчёт",
    "Confirm cash payment",
  ],
  ["Avaa riita", "Открыть спор", "Dispute"],
  ["Työn hinta", "За работу", "Work price"],
  ["Kulukorvaus", "Возмещение расходов", "Expenses"],
  ["Maksumalli", "Модель оплаты", "Payment model"],
  ["Verkkomaksu", "Полностью через сайт", "Online"],
  ["Jaettu maksu", "Комиссия через сайт", "Split payment"],
  ["Käteinen ja lasku", "Наличные со счётом", "Cash and invoice"],
  ["Profiilikuva", "Фото профиля", "Profile photo"],
  ["Poista kuva", "Удалить фото", "Remove photo"],
  [
    "Viikko / päivämäärä",
    "Неделя / конкретная дата",
    "Weekday / specific date",
  ],
  ["Lisää aikaväli", "Добавить интервал", "Add interval"],
  ["Sulje päivä", "Выходной", "Close day"],
  [
    "Palauta viikkoaikataulu",
    "Вернуть недельный график",
    "Restore weekly schedule",
  ],
  ["Näytä tarjous", "Открыть предложение", "View offer"],
  ["Päivä", "Дата", "Date"],
  ["Alkaa", "Начало", "Start"],
  ["Päättyy", "Окончание", "End"],
  [
    "Myöhempi kellonaika syyskellonsiirrossa",
    "Позднее время при осеннем переводе часов",
    "Later occurrence when clocks go back",
  ],
  ["Peru tilaus", "Отменить заказ", "Cancel order"],
  ["Peruttu", "Отменён", "Cancelled"],
  ["Lukematta", "Непрочитанные", "Unread"],
  [
    "Auttajalle kuluineen",
    "Исполнителю с возмещением",
    "To helper incl. expenses",
  ],
  ["Työn vahvistukset", "Подтверждения работы", "Work confirmations"],
  ["Käteismaksun vahvistukset", "Подтверждения наличных", "Cash confirmations"],
  ["Riita", "Спор", "Disputed"],
];
const key = "apukaveri-demo-language",
  langs = ["fi", "ru", "en"];
let draft = {},
  pixels = null;
let locale = localStorage.getItem(key) || "fi",
  me = null,
  cats = [],
  locations = [],
  repeatTarget = null,
  pilotRole = null;
if (!langs.includes(locale)) locale = "fi";
const t = (i) => words[i][langs.indexOf(locale)],
  el = (id) => document.getElementById(id);
const priceLabels = {
  fi: ["Paljonko tarjoat koko työstä (€)?", "Kulut työn hinnan lisäksi (€), valinnainen", "Anna summa euroina, enintään kaksi desimaalia (0–100 000 €)."],
  en: ["How much do you offer for the whole job (€)?", "Expenses on top of the work price (€), optional", "Enter 0–100,000 euros with up to two decimal places."],
  ru: ["Сколько вы готовы заплатить за всю работу (€)?", "Расходы сверх оплаты за работу (€), необязательно", "Введите сумму от 0 до 100 000 евро, до двух знаков после запятой."]
};
function euroCents(value) {
  const match = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return cents <= 10000000 ? cents : null;
}
const field = (i, control) => "<label>" + t(i) + control + "</label>";
const button = (i) => '<button data-action="' + i + '">' + t(i) + "</button>";
// Offline snapshots are read-only, bounded to the fictional pilot and never contain session tokens.
const offlineKey="apukaveri-pilot-offline-v1",offlineTTL=86400000;
const offlineCopy={
 ru:{status:"Офлайн",blocked:"Нет подтверждённого соединения. Действие не отправлено. Подключитесь к интернету и повторите.",last:"Последние сохранённые данные",missing:"Подключитесь к интернету для входа и первой синхронизации.",expired:"Сессия закончилась. Войдите снова."},
 fi:{status:"Offline",blocked:"Yhteyttä ei ole vahvistettu. Toimintoa ei lähetetty. Yhdistä internetiin ja yritä uudelleen.",last:"Viimeksi tallennetut tiedot",missing:"Yhdistä internetiin kirjautumista ja ensimmäistä synkronointia varten.",expired:"Istunto on päättynyt. Kirjaudu uudelleen."},
 en:{status:"Offline",blocked:"Connection not verified. Action was not sent. Connect to the internet and try again.",last:"Last saved data",missing:"Connect to the internet to sign in and sync for the first time.",expired:"Session expired. Sign in again."}
};
let offlineMode=false,offlineSnapshot=null,sessionCheck=null,offlineBoot=false;
const offlineWords=()=>offlineCopy[locale]||offlineCopy.fi;
const offlineReads=new Set(["me","categories","locations","wallet","orders","avatar","inbox"]);
function loadOfflineSnapshot(){
 if(pilotRole)return null;
 try{
  const x=JSON.parse(localStorage.getItem(offlineKey)||"null");
  if(x&&Number.isSafeInteger(x.account)&&["customer","helper"].includes(x.data?.me?.pilot_role)&&x.account===x.data.me.id&&Date.now()-x.verifiedAt<offlineTTL&&x.verifiedAt<=Date.now())return x;
 }catch{}
 try{localStorage.removeItem(offlineKey);}catch{}
 return null;
}
function clearOfflineSnapshot(){
 offlineSnapshot=null;
 try{localStorage.removeItem(offlineKey);}catch{}
}
function saveOfflineRead(name,value){
 if(pilotRole)return;
 if(name==="me"){
  if(!["customer","helper"].includes(value?.pilot_role)){clearOfflineSnapshot();return;}
  const old=offlineSnapshot||loadOfflineSnapshot();
  offlineSnapshot=old?.account===value.id?old:{account:value.id,data:{}};
  offlineSnapshot.verifiedAt=Date.now();
  const {id,pilot_role,alias,city,category,services,schedule,available,languages,specialties}=value;
  offlineSnapshot.data.me={id,pilot_role,alias,city,category,services,schedule,available,languages,specialties,owner:0};
 }else if(offlineSnapshot&&me?.id===offlineSnapshot.account&&offlineReads.has(name)){
  if(name==="avatar"||name==="inbox")return; // no persistent avatar or incoming-message payload
  if(name==="orders"){
   const keys=["id","customer","provider","candidate","candidate_until","target","category","specialty","city","dispute_status","dispute_escalated","dispute_round","dispute_offer_status","dispute_proposer","dispute_decided_by","dispute_offer_cents","dispute_total","dispute_refund","dispute_earning","paid_kind","paid_amount","paid_returned","paid_debt","start","end","cancelled","kind","model","labour","reimbursement","percent","fee","wallet_paid","card_status","stars","revision","can_claim","can_edit","can_repeat","can_delete","target_declined","candidate_rating"];
   offlineSnapshot.data.orders=value.slice(0,200).map(row=>({...Object.fromEntries(keys.map(k=>[k,row[k]])),confirmations:(row.confirmations||[]).map(({actor,topic,answer})=>({actor,topic,answer}))}));
  }else if(name==="wallet"){
   offlineSnapshot.data.wallet={balance:value.balance,entries:(value.entries||[]).slice(0,100).map(({id,order_id,kind,cents,created})=>({id,order_id,kind,cents,created}))};
  }else offlineSnapshot.data[name]=value;
 }
 if(offlineSnapshot)try{localStorage.setItem(offlineKey,JSON.stringify(offlineSnapshot));}catch{}
}
function setOffline(value){
 offlineMode=value;
 document.documentElement.classList.toggle("app-offline",value);
 const badge=el("offlineIndicator");
 if(badge){badge.hidden=!value;badge.textContent=offlineWords().status;badge.title=offlineWords().last;}
 const note=el("walletDataNote");if(note)note.textContent=value?offlineWords().last:displayCopy[locale].test;
}
function offlineRead(name,error){
 setOffline(true);
 offlineSnapshot=offlineSnapshot||loadOfflineSnapshot();
 const snapshot=offlineSnapshot;
 if(!snapshot||(!me&&Date.now()-snapshot.verifiedAt>=offlineTTL)||me&&snapshot.account!==me.id)throw error;
 if(name==="avatar")return {};
 if(name==="inbox")return {unread:0};
 if(!offlineReads.has(name)||!(name in snapshot.data))throw error;
 return JSON.parse(JSON.stringify(snapshot.data[name]));
}
let pendingWrites=0;
async function api(name, data) {
  if(data&&(navigator.onLine===false||(offlineMode&&me)))throw Object.assign(Error(offlineWords().blocked),{code:"offline"});

  if(data)pendingWrites++;
  try{
  let r;
  const controller=!data&&typeof AbortController==="function"?new AbortController():null;
  const timeout=controller?setTimeout(()=>controller.abort(),12000):null;
  try{
  if(navigator.onLine===false)throw Error("offline");
  r = await fetch(
    "api/" + name,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {signal:controller?.signal,cache:"no-store"},
  );
  }catch(error){
    if(!data&&offlineReads.has(name))return offlineRead(name,error);
    if(!data||navigator.onLine===false)setOffline(true);
    throw error;
  }finally{clearTimeout(timeout);}
  if(!data&&r.status>=500&&offlineReads.has(name))return offlineRead(name,Error(String(r.status)));
  if (!r.ok) {
    const detail = await r.json().catch(() => null);
    if (detail?.error === "test_wallet_insufficient") throw Error(walletCopy[locale][7]);
    if (detail?.error === "test_payment_required") throw Error(walletCopy[locale][8]);
    if (detail?.error === "customer_occupied") throw Object.assign(Error({
      fi: "Sinulla on jo saman palvelun tilaus tai tilaus samalle auttajalle päällekkäiseen aikaan. Valitse toinen aika, tai eri palvelu ja eri auttaja.",
      ru: "У вас уже есть заявка на эту услугу или к этому исполнителю на пересекающееся время. Выберите другое время либо другую услугу и другого исполнителя.",
      en: "You already have an order for this service or this helper at an overlapping time. Choose another time, or a different service and helper.",
    }[locale]), { code: detail.error, orderId: detail.order_id });
    if (["order_locked","order_changed","invalid_time","hold_too_short"].includes(detail?.error))
      throw Object.assign(Error(detail.error),{code:detail.error});
    if (detail?.error === "helper_unavailable") throw Object.assign(Error({
      fi: "Tekijä ei ole vapaa koko valituksi ajaksi.",
      ru: "Исполнитель недоступен на весь выбранный период.",
      en: "The helper is unavailable for the full selected period.",
    }[locale]), { code: detail.error });
    if(name==="me"&&!data&&r.status===401)clearOfflineSnapshot();
    throw Object.assign(Error(String(r.status)),{status:r.status,code:detail?.error});
  }
  const result=await r.json();
  if(!data&&offlineReads.has(name)){
    if(name==="me")setOffline(false);
    saveOfflineRead(name,result);
  }
  return result;
  }finally{if(data)pendingWrites--;}
}
const pilotCopy = {
  fi: ["Käytä sinulle annettua testitiliä ja keksittyjä testitietoja.", "Omistajan paneeli"],
  ru: ["Войдите в выданный тестовый аккаунт. Используйте вымышленные данные.", "Панель владельца"],
  en: ["Sign in with your provisioned test account. Use invented test details.", "Owner dashboard"],
};
const roleCopy = {
  fi: ["Etsin apua", "Tarjoan apua", "Palvelun kunta"],
  ru: ["Ищу помощь", "Предлагаю помощь", "Муниципалитет заявки"],
  en: ["Find help", "Offer help", "Request municipality"],
};
function registrationTerms() {
  const copy = registrationCopy[locale];
  return '<fieldset><legend>' + copy.termsTitle + '</legend>' +
    '<details><summary>' + copy.termsTitle + ' · ' + termsVersion + '</summary><ul>' +
    copy.terms.map(text => '<li>' + text + '</li>').join("") + '</ul></details>' +
    '<details><summary>' + copy.privacyTitle + ' · ' + privacyVersion + '</summary><p>' +
    copy.privacy + '</p></details>' +
    '<label><span>' + copy.accept + '</span><input type="checkbox" id="acceptTerms"></label>' +
    '<label><span>' + copy.acknowledge + '</span><input type="checkbox" id="ackPrivacy"></label></fieldset>';
}
const walletCopy = {
  fi: ["Testisaldo", "Summa euroina", "Lisää testirahaa", "Simuloi nosto", "Maksa testisaldolla", "Testimaksu suoritettu", ["Lisäys", "Maksu", "Ansio", "Palautus", "Nosto"], "Testisaldo ei riitä.", "Maksa tilaus ennen vahvistusta."],
  en: ["Test balance", "Amount in euros", "Add test credits", "Simulate withdrawal", "Pay from test balance", "Test payment complete", ["Top-up", "Payment", "Earnings", "Refund", "Withdrawal"], "Insufficient test balance.", "Pay for the order before confirming."],
  ru: ["Тестовый баланс", "Сумма в евро", "Пополнить тестовый баланс", "Имитировать вывод", "Оплатить с тестового баланса", "Тестовая оплата прошла", ["Пополнение", "Оплата", "Начисление", "Возврат", "Вывод"], "Недостаточно тестовых средств.", "Оплатите заказ перед подтверждением."],
};
const cardCopy = {
  fi: ["Varaa testikortilta", "Katevaraus tehty", "Testimaksu veloitettu", "Katevaraus vapautettu", "Katevaraus vanhentunut", "Varaus avautuu 6 päivää ennen työn päättymistä", "Asiakkaan kokonaishinta", "Merkitse työ tehdyksi", "Vahvista työn valmistuminen", "Ilmoita ongelmasta"],
  en: ["Reserve on test card", "Card hold active", "Test payment captured", "Card hold released", "Card hold expired", "Reservation opens 6 days before the job ends", "Customer total", "Mark work complete", "Confirm work completed", "Report a problem"],
  ru: ["Зарезервировать на тестовой карте", "Сумма зарезервирована", "Тестовая оплата списана", "Резерв снят", "Срок резерва истёк", "Резерв доступен за 6 дней до окончания работы", "Итого для заказчика", "Отметить работу выполненной", "Подтвердить выполнение заказа", "Сообщить о проблеме"],
};
const completionCopy = {
  fi: ["Odottaa asiakkaan vahvistusta", "Vahvista, kun sovittu työ on tehty.", "Asiakas vahvistaa työn. Maksu vapautuu vasta vahvistuksen jälkeen.", "Työ valmis", "Asia selvityksessä"],
  en: ["Awaiting customer confirmation", "Confirm once the agreed work is complete.", "The customer confirms the work. Payment is released only after confirmation.", "Work completed", "Under review"],
  ru: ["Ожидает подтверждения заказчика", "Подтвердите, когда согласованная работа выполнена.", "Работу подтверждает заказчик. Оплата поступит только после подтверждения.", "Работа выполнена", "На рассмотрении"],
};
const offerCopy = {
  fi: ["Vapaa tilaus – ota vastaan", "Ei varattavissa", "Et voi ottaa tilausta vastaan: tarkista työaikasi ja muut varauksesi tai tilauksen alkamisaika.", "Hyväksy tilaus", "Tilaus hyväksytty", "Tilausta ei voitu hyväksyä. Se on ehkä jo varattu tai aikasi ei ole vapaa.", "Saat työstä"],
  en: ["Available order – accept", "Unavailable", "You cannot accept this order: check your working hours, other bookings or the start time.", "Accept order", "Order accepted", "Could not accept. The order may already be taken or your time is unavailable.", "You receive"],
  ru: ["Свободный заказ — можно принять", "Заказ недоступен", "Принять заказ нельзя: проверьте рабочий график, другие бронирования или время начала.", "Принять заказ", "Заказ принят", "Не удалось принять заказ: возможно, его уже приняли или это время занято.", "Вы получите"],
};
const consentCopy = {
 ru:{new:"Новое предложение",waiting:"Ожидает ответа исполнителя",search:"Ищем исполнителя",review:"Получен отклик — одобрите исполнителя",held:"Ожидает одобрения заказчика",declined:"Исполнитель отказался",accept:"Принять заказ",respond:"Откликнуться на заявку",decline:"Отказаться",approve:"Одобрить исполнителя",reject:"Отказаться и продолжить поиск",reopen:"Разослать всем подходящим исполнителям",choose:"Выбрать другого исполнителя",pendingHint:"Вы ещё не приняли обязательства.",heldHint:"Заявка временно за вами. Дождитесь одобрения заказчика.",buyerHint:"Оплата будет доступна после согласия обеих сторон.",accepted:"Заказ принят",sent:"Отклик отправлен. Ожидайте одобрения.",incoming:"Новые предложения",pending:"Ожидают решения",active:"Принятые заказы",history:"История заказов",payment:"Ожидает резервирования оплаты",ready:"Заказ согласован",declinedNotice:"Отказ сохранён",updated:"Решение сохранено",empty:"Пока нет заказов в этом разделе.",error:"Заявка изменилась. Список обновлён."},
 fi:{new:"Uusi tarjous",waiting:"Odottaa auttajan vastausta",search:"Etsitään auttajaa",review:"Vastaus saatu – hyväksy auttaja",held:"Odottaa asiakkaan hyväksyntää",declined:"Auttaja kieltäytyi",accept:"Hyväksy tilaus",respond:"Vastaa pyyntöön",decline:"Kieltäydy",approve:"Hyväksy auttaja",reject:"Hylkää ja jatka hakua",reopen:"Lähetä kaikille sopiville auttajille",choose:"Valitse toinen auttaja",pendingHint:"Et ole vielä sitoutunut työhön.",heldHint:"Pyyntö on varattu sinulle väliaikaisesti. Odota asiakkaan hyväksyntää.",buyerHint:"Maksu on mahdollinen vasta molempien suostumuksen jälkeen.",accepted:"Tilaus hyväksytty",sent:"Vastaus lähetetty. Odota hyväksyntää.",incoming:"Uudet tarjoukset",pending:"Odottaa päätöstä",active:"Hyväksytyt tilaukset",history:"Tilaushistoria",payment:"Odottaa maksun varausta",ready:"Tilaus sovittu",declinedNotice:"Kieltäytyminen tallennettu",updated:"Päätös tallennettu",empty:"Ei tilauksia tässä osiossa.",error:"Pyyntö muuttui. Lista päivitetty."},
 en:{new:"New offer",waiting:"Waiting for helper response",search:"Finding a helper",review:"Response received – approve helper",held:"Waiting for customer approval",declined:"Helper declined",accept:"Accept order",respond:"Respond to request",decline:"Decline",approve:"Approve helper",reject:"Reject and continue search",reopen:"Send to all matching helpers",choose:"Choose another helper",pendingHint:"You have not committed to the job yet.",heldHint:"Temporarily reserved for you. Wait for customer approval.",buyerHint:"Payment becomes available after both parties agree.",accepted:"Order accepted",sent:"Response sent. Wait for approval.",incoming:"New offers",pending:"Awaiting decision",active:"Accepted orders",history:"Order history",payment:"Awaiting payment reservation",ready:"Order agreed",declinedNotice:"Decline saved",updated:"Decision saved",empty:"No orders in this section yet.",error:"Request changed. List refreshed."}
};
const editCopy = {
 ru:{edit:"Изменить дату и время",repeat:"Изменить время и опубликовать снова",remove:"Удалить заявку",confirm:"Удалить эту непринятую заявку? Она исчезнет из вашего списка.",startDate:"Дата начала",startTime:"Время начала",endDate:"Дата окончания",endTime:"Время окончания",foldStart:"Начало: второе время при переводе часов",foldEnd:"Окончание: второе время при переводе часов",open:"Разослать всем подходящим исполнителям вместо выбранного",save:"Сохранить и уведомить исполнителей",publish:"Опубликовать новую заявку",back:"Не изменять",saved:"Время изменено. Заявка обновлена.",published:"Новая заявка опубликована",removed:"Заявка удалена",invalid:"Выберите корректные дату и время в будущем (не более 24 часов).",locked:"Заявка уже изменилась, принята или зарезервирована. Обновите список.",hint:"Стоимость и вид услуги сохраняются. Исполнители получат новое время.",repeatHint:"Отменённый заказ останется в истории. Будет создана новая заявка."},
 fi:{edit:"Muuta päivää ja aikaa",repeat:"Muuta aikaa ja julkaise uudelleen",remove:"Poista pyyntö",confirm:"Poistetaanko tämä hyväksymätön pyyntö listaltasi?",startDate:"Alkamispäivä",startTime:"Alkamisaika",endDate:"Päättymispäivä",endTime:"Päättymisaika",foldStart:"Alku: myöhempi aika kellonsiirrossa",foldEnd:"Loppu: myöhempi aika kellonsiirrossa",open:"Lähetä kaikille sopiville auttajille valitun sijasta",save:"Tallenna ja ilmoita auttajille",publish:"Julkaise uusi pyyntö",back:"Älä muuta",saved:"Aika muutettu. Pyyntö päivitetty.",published:"Uusi pyyntö julkaistu",removed:"Pyyntö poistettu",invalid:"Valitse kelvollinen tuleva aika (enintään 24 tuntia).",locked:"Pyyntö muuttui, hyväksyttiin tai varattiin. Päivitä lista.",hint:"Hinta ja palvelu säilyvät. Auttajat saavat uuden ajan.",repeatHint:"Peruttu tilaus säilyy historiassa. Luodaan uusi pyyntö."},
 en:{edit:"Change date and time",repeat:"Change time and republish",remove:"Delete request",confirm:"Delete this unaccepted request from your list?",startDate:"Start date",startTime:"Start time",endDate:"End date",endTime:"End time",foldStart:"Start: later time during clock change",foldEnd:"End: later time during clock change",open:"Send to all matching helpers instead of the selected helper",save:"Save and notify helpers",publish:"Publish new request",back:"Keep unchanged",saved:"Time changed. Request updated.",published:"New request published",removed:"Request deleted",invalid:"Choose a valid future time (up to 24 hours).",locked:"The request changed, was accepted or reserved. Refresh the list.",hint:"Price and service stay the same. Helpers receive the new time.",repeatHint:"The cancelled order stays in history. A new request is created."}
};
const taskCopy={
 ru:{title:"Что необходимо сделать? *",label:"Описание задачи",placeholder:"Например: компьютер не включается после обновления. Нужно проверить причину и восстановить работу.",hint:"Кратко опишите задачу, ожидаемый результат и важные условия. Не указывайте пароли, коды доступа и чувствительные данные.",invalid:"Кратко опишите задачу в пределах указанного лимита (не менее 10 символов).",legacy:"Описание не было указано в старой заявке.",edit:"Изменить описание и время",repeat:"Повторить заявку"},
 fi:{title:"Mitä pitää tehdä? *",label:"Tehtävän kuvaus",placeholder:"Esimerkiksi: tietokone ei käynnisty päivityksen jälkeen. Selvitä syy ja korjaa ongelma.",hint:"Kuvaile lyhyesti tehtävä, tavoite ja tärkeät ehdot. Älä anna salasanoja, koodeja tai arkaluonteisia tietoja.",invalid:"Kuvaile tehtävä lyhyesti annetun rajan puitteissa (vähintään 10 merkkiä).",legacy:"Vanhaan pyyntöön ei lisätty kuvausta.",edit:"Muokkaa kuvausta ja aikaa",repeat:"Julkaise pyyntö uudelleen"},
 en:{title:"What needs to be done? *",label:"Task description",placeholder:"For example: the computer will not start after an update. Diagnose the issue and restore it.",hint:"Briefly describe the task, expected result and important conditions. Do not include passwords, access codes or sensitive information.",invalid:"Briefly describe the task within the displayed limit (at least 10 characters).",legacy:"No description was provided for this older request.",edit:"Edit description and time",repeat:"Republish request"}
};
function orderTimeEditor(row) {
  const copy=editCopy[locale], panel=document.createElement("div");
  panel.className="order-time-editor";panel.hidden=true;
  panel.dataset.revision=row.revision??0;
  const clock=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Helsinki",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const originalDate=helsinkiDate(row.start);
  const date=row.start>Date.now()?originalDate:helsinkiDate(Date.now()+86400000);
  const endDate=helsinkiDate(row.end);
  const adjustedEndDate=row.start>Date.now()?endDate:helsinkiDate(Date.now()+86400000+(endDate===originalDate?0:86400000));
  const hint=document.createElement("p");hint.textContent=copy[row.cancelled?"repeatHint":"hint"];panel.append(hint);
  const fields=document.createElement("div");fields.className="order-time-fields";
  const field=(key,type,value,parent=fields)=>{
    const label=document.createElement("label"),input=document.createElement("input");
    label.textContent=copy[key];input.type=type;input.dataset.editField=key;
    if(type==="checkbox")input.checked=value;else{input.value=value;input.required=true;}
    label.append(input);parent.append(label);
  };
  field("startDate","date",date);field("startTime","time",clock.format(row.start));
  field("endDate","date",adjustedEndDate);field("endTime","time",clock.format(row.end));
  panel.append(fields);
  const descriptionLabel=document.createElement("label"),description=document.createElement("textarea");
  descriptionLabel.textContent=taskCopy[locale].title;description.dataset.editField="description";description.required=true;description.minLength=10;description.maxLength=textLimit("order");description.rows=4;description.value=row.task_description||"";description.placeholder=taskCopy[locale].placeholder;descriptionLabel.append(description);characterCounter(description,"order",locale);panel.append(descriptionLabel);
  const advanced=document.createElement("details"),summary=document.createElement("summary");summary.textContent=workflow[locale][5];
  advanced.append(summary);
  field("foldStart","checkbox",resolveHelsinki(originalDate,clock.format(row.start),false)!==row.start,advanced);
  field("foldEnd","checkbox",resolveHelsinki(endDate,clock.format(row.end),false)!==row.end,advanced);
  panel.append(advanced);
  if(row.target)field("open","checkbox",!!row.target_declined,panel);
  const notice=document.createElement("p");notice.className="edit-notice";notice.setAttribute("role","status");panel.append(notice);
  const actions=document.createElement("div");actions.className="decision-actions";
  for(const [key,label] of [["saveTime",copy[row.cancelled?"publish":"save"]],["closeTime",copy.back]]){
    const btn=document.createElement("button");btn.type="button";btn.dataset[key]=row.id;btn.textContent=label;
    if(key==="closeTime")btn.className="secondary-action";actions.append(btn);
  }
  panel.append(actions);return panel;
}
const conflictCopy = {
  fi: {started:"Tilauksen alkamisaika on jo ohitettu.", booked:"Sinulla on jo toinen varaus tälle ajalle.", schedule:"Tilaus ei sovi työaikaasi.", customer_occupied:"Asiakkaalla on jo sama palvelu varattuna tälle ajalle tai toinen tilaus samalle auttajalle."},
  en: {started:"The start time has passed.", booked:"You already have a booking at this time.", schedule:"This order is outside your working hours.", customer_occupied:"The customer already has this service or another order with the same helper at this time."},
  ru: {started:"Время начала заказа уже прошло.", booked:"У вас уже есть другой заказ на это время.", schedule:"Заказ не соответствует вашему рабочему графику.", customer_occupied:"У заказчика уже есть принятый заказ на эту услугу или другой заказ у того же исполнителя на это время."},
};
const walletKinds = ["topup", "payment", "earning", "refund", "withdrawal"];
const uiIcons = {
  support:'<path d="M20 11a8 8 0 0 1-8 8H5l1-4a8 8 0 1 1 14-4Z"/><path d="M12 14.5 8.7 11a2 2 0 0 1 3.3-2.2 2 2 0 0 1 3.3 2.2Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  taskList:'<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M8 10h.01M11 10h5M8 14h.01M11 14h5M8 18h.01M11 18h5"/>',
  helpingHand:'<path d="M18.5 3.5a2.8 2.8 0 0 0-4 0L13 5l-1.5-1.5a2.8 2.8 0 0 0-4 4l5.5 5.5 5.5-5.5a2.8 2.8 0 0 0 0-4ZM2 14h3v7H2zM5 15l4-2h3a2 2 0 0 1 0 4H10m-5 3 7 2 9-5a2 2 0 0 0-2-3l-5 3"/>',
  person:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/>',
  people:'<circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 4a3.5 3.5 0 0 1 0 7m2 3a6 6 0 0 1 4 5v2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l-4 3"/>',
  pin:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8l14-5v2m4 6h-6a2.5 2.5 0 0 0 0 5h6"/><circle cx="15" cy="13.5" r=".5"/>'
};
function uiIcon(name) {
  return '<svg class="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+uiIcons[name]+'</svg>';
}
const displayCopy = {
  ru:{balance:"Мой баланс",test:"Тестовые средства",money:"Пополнение, вывод и история",earning:"Ваш заработок",total:"Стоимость для заказчика",breakdown:"Подробнее о сумме",find:"Найти исполнителя",broadcast:"Разослать заявку",new:"Новое",load:"Загрузка…",unavailable:"Баланс недоступен"},
  fi:{balance:"Saldoni",test:"Testivarat",money:"Lisäys, nosto ja tapahtumat",earning:"Saat työstä",total:"Asiakkaan kokonaishinta",breakdown:"Hinnan erittely",find:"Etsi auttaja",broadcast:"Lähetä pyyntö kaikille",new:"Uusi",load:"Ladataan…",unavailable:"Saldo ei ole saatavilla"},
  en:{balance:"My balance",test:"Test funds",money:"Top up, withdraw and history",earning:"Your earnings",total:"Customer total",breakdown:"Price breakdown",find:"Find a helper",broadcast:"Send open request",new:"New",load:"Loading…",unavailable:"Balance unavailable"}
};
const toastCopy={
 ru:{now:"Сейчас",close:"Закрыть",open:"Открыть раздел",newOrder:"Новый заказ",accepted:"Заказ принят",candidate:"Исполнитель откликнулся",declined:"Исполнитель отказался",move:"Новое время согласовано",cancel:"Заказ отменён",completed:"Работа подтверждена",reserved:"Оплата зарезервирована",message:"Сообщение от",proposal:"Предложение по заказу",decision:"Ответ на предложение",earning:"Баланс пополнен",refund:"Средства возвращены",topup:"Баланс пополнен",withdrawal:"Средства выведены",payment:"Оплата заказа",error:"Не удалось выполнить действие",info:"Apukaveri",connection:"Соединение прервано",retry:"Приложение автоматически переподключается.",saved:"Изменения сохранены"},
 fi:{now:"Nyt",close:"Sulje",open:"Avaa osio",newOrder:"Uusi tilaus",accepted:"Tilaus hyväksytty",candidate:"Auttaja vastasi",declined:"Auttaja kieltäytyi",move:"Uusi aika sovittu",cancel:"Tilaus peruttu",completed:"Työ vahvistettu",reserved:"Katevaraus tehty",message:"Viesti käyttäjältä",proposal:"Tilausehdotus",decision:"Vastaus ehdotukseen",earning:"Saldo kasvoi",refund:"Varat palautettu",topup:"Saldoa lisätty",withdrawal:"Varat nostettu",payment:"Tilauksen maksu",error:"Toiminto epäonnistui",info:"Apukaveri",connection:"Yhteys katkesi",retry:"Sovellus yhdistää automaattisesti uudelleen.",saved:"Muutokset tallennettu"},
 en:{now:"Now",close:"Dismiss",open:"Open section",newOrder:"New order",accepted:"Order accepted",candidate:"Helper responded",declined:"Helper declined",move:"New time agreed",cancel:"Order cancelled",completed:"Work confirmed",reserved:"Payment reserved",message:"Message from",proposal:"Order proposal",decision:"Proposal response",earning:"Balance credited",refund:"Funds refunded",topup:"Balance topped up",withdrawal:"Funds withdrawn",payment:"Order payment",error:"Action failed",info:"Apukaveri",connection:"Connection interrupted",retry:"The app reconnects automatically.",saved:"Changes saved"}
};
const toastWords=()=>toastCopy[locale]||toastCopy.fi;
const toastQueue=[];let toastCurrent=null,toastCurrentKey=null,toastTimer=null,toastClosing=null;
function toastNode(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function clearToasts(){clearTimeout(toastTimer);clearTimeout(toastClosing);toastTimer=toastClosing=null;toastQueue.length=0;toastCurrent=null;toastCurrentKey=null;el("toastArea")?.replaceChildren();}
function dismissToast(){if(!toastCurrent||toastClosing)return;clearTimeout(toastTimer);toastCurrent.classList.add("leaving");toastClosing=setTimeout(()=>{toastCurrent?.remove();toastCurrent=null;toastCurrentKey=null;toastClosing=null;nextToast();},300);}
const toastKey=item=>JSON.stringify([item.title,item.body,item.dest,item.orderId,item.helper,item.error,item.release]);
function nextToast(){
  if(toastCurrent||!toastQueue.length||document.hidden)return;
  const area=el("toastArea");if(!area)return;
  const item=toastQueue.shift(),w=toastWords();
  const card=toastNode("div","app-toast"+(item.error?" toast-error":""));
  card.setAttribute("role",item.error?"alert":"status");
  const action=toastNode("button","toast-action");action.type="button";
  action.setAttribute("aria-label",item.title+(item.actionLabel?" · "+item.actionLabel:item.dest?" · "+w.open:""));
  const icon=toastNode("span","toast-icon",item.icon||"✓");icon.setAttribute("aria-hidden","true");
  const copy=toastNode("span","toast-copy");copy.append(toastNode("small","","APUKAVERI · "+w.now.toUpperCase()),toastNode("strong","",item.title),toastNode("span","toast-body",item.body||""));
  action.append(icon,copy);
  const close=toastNode("button","toast-close","×");close.type="button";close.setAttribute("aria-label",w.close);
  close.addEventListener("click",dismissToast);
  action.addEventListener("click",()=>{dismissToast();if(item.onAction){item.onAction();return;}if(item.dest&&me){navigateScreen(item.dest);if(item.dest==="chat"&&item.orderId)chatUI.openOrder(item.orderId,undefined,item.helper);}});
  card.append(action,close,toastNode("span","toast-progress"));area.append(card);toastCurrent=card;toastCurrentKey=toastKey(item);
  toastTimer=setTimeout(dismissToast,5000);
}
function toast(item){
  if(document.hidden)return;
  // Keep bursts bounded, without repeating an identical queued notice.
  if(toastCurrentKey===toastKey(item)||toastQueue.some(x=>toastKey(x)===toastKey(item)))return;
  if(toastQueue.length>=12)toastQueue.shift();
  toastQueue.push(item);nextToast();
}
function noticeToast(body,{error=false,dest=null,title=null,icon=null}={}){
  toast({title:title||toastWords()[error?"error":"info"],body,error,dest,icon:icon||(error?"!":"✓")});
}
const releaseCopy={
 ru:{title:"Обновления приложения",check:"Проверить обновления",checking:"Проверяем…",apply:"Обновить приложение",current:"Установлена последняя версия",available:"Доступна новая версия",tap:"Нажмите, чтобы обновить интерфейс без выхода из аккаунта.",confirm:"Обновить приложение? Аккаунт и сохранённые данные останутся. Незавершённые формы и неотправленные сообщения могут быть потеряны. Сначала сохраните их.",busy:"Дождитесь завершения текущего действия, затем обновите приложение.",failed:"Не удалось проверить обновления. Попробуйте снова.",version:"Версия",dev:"Локальная версия"},
 fi:{title:"Sovelluspäivitykset",check:"Tarkista päivitykset",checking:"Tarkistetaan…",apply:"Päivitä sovellus",current:"Uusin versio on käytössä",available:"Uusi versio saatavilla",tap:"Päivitä käyttöliittymä kirjautumatta ulos.",confirm:"Päivitetäänkö sovellus? Tili ja tallennetut tiedot säilyvät. Keskeneräiset lomakkeet ja lähettämättömät viestit voivat kadota. Tallenna ne ensin.",busy:"Odota nykyisen toiminnon valmistumista ennen päivitystä.",failed:"Päivitysten tarkistus epäonnistui. Yritä uudelleen.",version:"Versio",dev:"Paikallinen versio"},
 en:{title:"App updates",check:"Check for updates",checking:"Checking…",apply:"Update app",current:"You're using the latest version",available:"A new version is available",tap:"Tap to update the interface without signing out.",confirm:"Update the app? Your account and saved data will remain. Unfinished forms and unsent messages may be lost. Save them first.",busy:"Wait for the current action to finish before updating.",failed:"Could not check for updates. Try again.",version:"Version",dev:"Local version"}
};
const installedRelease=document.querySelector('meta[name="apukaveri-release"]')?.content||"dev";
let availableRelease=null,releaseCheck=null,lastReleaseCheck=0,announcedRelease=null;
const releaseWords=()=>releaseCopy[locale]||releaseCopy.fi;
function updateReleasePanel(){
  const panel=el("updatePanel");if(!panel)return;
  const w=releaseWords();
  panel.querySelector("h2").textContent=w.title;
  panel.querySelector(".update-version").textContent=installedRelease==="dev"?w.dev:w.version+" "+installedRelease.slice(0,8);
  const button=panel.querySelector("button");
  button.disabled=!!releaseCheck;
  button.textContent=releaseCheck?w.checking:availableRelease?w.apply:w.check;
}
function makeReleasePanel(){
  const panel=toastNode("article","update-panel");panel.id="updatePanel";
  const button=toastNode("button","","");button.type="button";button.id="checkReleaseButton";
  button.addEventListener("click",event=>{event.stopPropagation();if(availableRelease)applyRelease();else checkRelease(true);});
  panel.append(toastNode("h2","",""),toastNode("p","update-version",""),button);
  return panel;
}
const draftWarning={
 ru:"Есть несохранённые изменения или неотправленные сообщения. Сохраните их перед обновлением. Продолжить и отказаться от черновиков?",
 fi:"Tallentamattomia muutoksia tai lähettämättömiä viestejä. Tallenna ne ennen päivitystä. Jatketaanko ja hylätäänkö luonnokset?",
 en:"There are unsaved changes or unsent messages. Save them before updating. Continue and discard drafts?"
};
let formBaselines={},allowReleaseNavigation=false;
function formFingerprint(key){
 const id={order:"createOrderFields",personal:"personalFields",services:"helperSettings",cv:"helperCv",business:"businessForm"}[key],root=el(id);
 if(!root)return null;
 const fields=[...root.querySelectorAll("input,select,textarea")].filter(n=>n.type!=="file"&&n.type!=="password"&&(key!=="services"||(!n.id.startsWith("cv-")&&!["businessId","businessName","day","date","begin","end"].includes(n.id))));
 const values=fields.map(n=>[n.id||n.name||"",n.type==="checkbox"?n.checked:n.value]);
 if(key==="services")values.push([...selectedSpecialties].sort(),draft);
 return JSON.stringify(values);
}
function markFormSaved(key){formBaselines[key]=formFingerprint(key);}
function unsavedForms(){
 if(!me)return false;
 return !!calendarController?.dirty()||Object.keys(formBaselines).some(key=>formBaselines[key]!==formFingerprint(key))||
 !!document.querySelector(".order-time-editor:not([hidden])")||
 !!document.querySelector("#orders select[id^='stars-'] option:checked:not([value=''])")||
 chatUI.hasDraft();
}
function permitDraftDiscard(){return !unsavedForms()||window.confirm(draftWarning[locale]||draftWarning.fi);}
window.addEventListener("beforeunload",event=>{if(!allowReleaseNavigation&&(pendingWrites||unsavedForms())){event.preventDefault();event.returnValue="";}});
function applyRelease(){
  const w=releaseWords();
  if(offlineMode||navigator.onLine===false){noticeToast(offlineWords().blocked,{error:true});return;}
  if(!availableRelease)return;
  if(pendingWrites>0){noticeToast(w.busy,{error:true});return;}
  // Reload only after consent: the authenticated cookie is untouched.
  if(!permitDraftDiscard()||!window.confirm(w.confirm))return;
  const target=new URL(location.href);
  target.searchParams.set("v",availableRelease);
  formBaselines={};chatUI.discardDrafts();allowReleaseNavigation=true;location.replace(target.href);
}
async function checkRelease(manual=false){
  if(document.hidden&&!manual)return;
  if(offlineMode||navigator.onLine===false){if(manual)noticeToast(offlineWords().blocked,{error:true});return;}
  if(installedRelease==="dev"){
    if(manual){requestLiveSync();noticeToast(releaseWords().dev);}
    return;
  }
  if(!manual&&Date.now()-lastReleaseCheck<30000)return;
  if(!releaseCheck){
    lastReleaseCheck=Date.now();
    releaseCheck=(async()=>{
      const controller=typeof AbortController==="function"?new AbortController():null;
      const timeout=controller?setTimeout(()=>controller.abort(),10000):null;
      try{
        const response=await fetch("/release.json",{cache:"no-store",credentials:"same-origin",signal:controller?.signal});
        if(!response.ok)throw Error("release");
        const {version}=await response.json();
        if(!/^[a-f0-9]{20}$/.test(version))throw Error("release");
        availableRelease=version===installedRelease?null:version;
        return true;
      }catch{return false;}
      finally{clearTimeout(timeout);}
    })().finally(()=>{releaseCheck=null;updateReleasePanel();});
    updateReleasePanel();
  }
  const ok=await releaseCheck;
  if(!ok){if(manual)noticeToast(releaseWords().failed,{error:true});return;}
  const w=releaseWords();
  if(availableRelease){
    if(manual||announcedRelease!==availableRelease){
      announcedRelease=availableRelease;
      toast({icon:"↻",title:w.available,body:w.tap,actionLabel:w.apply,release:availableRelease,onAction:applyRelease});
    }
  }else if(manual){requestLiveSync();noticeToast(w.current);}
}
function moneyText(cents){return new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(cents/100);}
let toastAccount=null,walletSeen=null,orderSeen=null,chatSeen=null,lastWalletBalance=null;
function resetNotificationState(account){
  if(toastAccount===account)return;
  toastAccount=account;walletSeen=orderSeen=chatSeen=null;lastWalletBalance=null;clearToasts();
}
function observeWallet(wallet){
  if(!me)return;
  resetNotificationState(me.id);
  const old=walletSeen;
  const next=new Set(wallet.entries.map(e=>e.id??JSON.stringify(e)));
  walletSeen=next;
  if(old){
    for(const e of [...wallet.entries].reverse()){
      if(old.has(e.id??JSON.stringify(e))||!toastWords()[e.kind])continue;
      toast({icon:"€",title:toastWords()[e.kind],body:(e.cents>0?"+":"")+moneyText(e.cents)+(e.order_id?" · #"+e.order_id:""),dest:"balance"});
    }
  }
  const changed=lastWalletBalance!==null&&lastWalletBalance!==wallet.balance;
  lastWalletBalance=wallet.balance;return changed;
}
function observeOrders(rows){
  if(!me)return;
  resetNotificationState(me.id);
  const old=orderSeen;
  orderSeen=new Map(rows.map(r=>[r.id,{...r}]));
  if(!old)return;
  const w=toastWords();
  const complete=r=>r.confirmations?.some(x=>x.actor===r.customer&&x.topic==="completion"&&x.answer==="yes");
  for(const r of rows){
    const previous=old.get(r.id),cat=cats.find(c=>c.id===r.category);
    let key=null,icon="✓";
    if(r.can_claim&&!previous?.can_claim){key="newOrder";icon=cat?.icon||"🔔";}
    else if(previous){
      if(r.dispute_status&&r.dispute_status!==previous.dispute_status){
        toast({icon:"⚖",title:(r.dispute_status==="open"?{ru:"Спор открыт",fi:"Riita avattu",en:"Dispute opened"}:{ru:"Спор рассмотрен",fi:"Riita ratkaistu",en:"Dispute resolved"})[locale],body:"#"+r.id,dest:"chat",orderId:r.id});
        continue;
      }
      if(r.cancelled&&!previous.cancelled){key="cancel";icon="×";}
      else if(r.provider&&!previous.provider)key="accepted";
      else if(r.candidate&&!previous.candidate&&r.customer===me.id){key="candidate";icon="🤝";}
      else if(r.target_declined&&!previous.target_declined&&r.customer===me.id){key="declined";icon="!";}
      else if(r.start!==previous.start||r.end!==previous.end){key="move";icon="📅";}
      else if(complete(r)&&!complete(previous))key="completed";
      else if(r.card_status==="reserved"&&previous.card_status!=="reserved"){key="reserved";icon="€";}
    }
    if(!key)continue;
    const date=new Intl.DateTimeFormat(locale,{timeZone:"Europe/Helsinki",dateStyle:"short",timeStyle:"short"}).format(r.start);
    const body=[cat?.[locale],r.city,date,"#"+r.id].filter(Boolean).join(" · ");
    toast({icon,title:w[key],body,dest:"orders"});
  }
}
function observeChats(rows){
  if(!me)return;
  resetNotificationState(me.id);
  const old=chatSeen;chatSeen=new Map(rows.map(x=>[x.chat_key??x.id,x.last_id??x.last_at??0]));
  if(!old)return;
  for(const r of rows){
    const id=r.last_id??r.last_at??0;
    if(!id||id<=(old.get(r.chat_key??r.id)||0)||r.last_sender===me.id||!r.unread)continue;
    const w=toastWords(),kind=r.last_kind;
    toast({icon:"💬",title:r.last_admin?({ru:"Администрация Apukaveri",fi:"Apukaverin ylläpito",en:"Apukaveri administration"}[locale]):kind==="text"?w.message+" "+r.alias:kind==="proposal"?w.proposal:w.decision,body:kind==="text"?String(r.last_body||"").slice(0,180):r.alias+" · #"+r.id,dest:"chat",orderId:r.id,helper:r.helper});
  }
}
const checkoutCopy={
 ru:{title:"Учебная оплата",notice:"Имитируйте подтверждение или отказ банка. Реальные деньги не списываются; не вводите банковские данные.",outcome:"Результат операции",approved:"Одобрено",declined:"Отклонено",cancelled:"Отменено",confirm:"Подтвердить имитацию пополнения на",done:"Условные средства зачислены.",reject:"Учебный платёж отклонён. Баланс не изменён.",cancel:"Учебный платёж отменён. Баланс не изменён.",start:"Пополнить кошелёк"},
 fi:{title:"Maksuharjoitus",notice:"Simuloi pankin hyväksyntää tai hylkäystä. Oikeaa rahaa ei veloiteta; älä anna pankkitietoja.",outcome:"Maksun tulos",approved:"Hyväksytty",declined:"Hylätty",cancelled:"Peruutettu",confirm:"Vahvista saldon simuloitu lisäys",done:"Testivarat lisätty.",reject:"Testimaksu hylätty. Saldo ei muuttunut.",cancel:"Testimaksu peruutettu. Saldo ei muuttunut.",start:"Lisää saldoa"},
 en:{title:"Payment exercise",notice:"Simulate bank approval or rejection. No real money is charged; do not enter bank details.",outcome:"Payment outcome",approved:"Approved",declined:"Declined",cancelled:"Cancelled",confirm:"Confirm simulated top-up of",done:"Simulated funds credited.",reject:"Simulated payment declined. Balance unchanged.",cancel:"Simulated payment cancelled. Balance unchanged.",start:"Top up wallet"}
};
function walletPanel() {
  const copy = walletCopy[locale], d = displayCopy[locale], x=checkoutCopy[locale],checkout=me?.pilot_role==="customer"&&!pilotRole;
  return '<article id="walletPanel" class="wallet-top"><div class="wallet-counter"><div><span class="wallet-label">'+d.balance+'</span><strong id="walletBalance" role="status">'+d.load+'</strong><small id="walletDataNote">'+(offlineMode?offlineWords().last:d.test)+'</small></div>'+uiIcon("wallet")+'</div>'+
    '<details class="wallet-details"><summary>'+d.money+'</summary>'+
    '<label>' + copy[1] + '<input id="walletAmount" type="number" min="0.01" max="1000" step="0.01" value="40"></label>' +
    (checkout?'<p class="pilot-policy-note">'+x.notice+'</p><label>'+x.outcome+'<select id="walletCheckoutOutcome">'+["approved","declined","cancelled"].map(k=>'<option value="'+k+'">'+x[k]+'</option>').join("")+'</select></label>':'')+
    '<div class="actions">'+(checkout?'<button data-wallet="checkout">'+x.start+'</button>':me?.pilot_role==="helper"&&!pilotRole?'':'<button data-wallet="topup">'+copy[2]+'</button>')+
    '<button data-wallet="withdraw">' + copy[3] +
    '</button></div><ul id="walletHistory" aria-live="polite"></ul></details></article>';
}
let walletRequest=0;
async function refreshWallet() {
  const request=++walletRequest;
  const balance = el("walletBalance");
  const history = el("walletHistory");
  if (!balance || !history) return;
  let wallet;
  try { wallet = await api("wallet"); } catch (error) {
    if (balance.isConnected&&request===walletRequest&&lastWalletBalance===null) balance.textContent=displayCopy[locale].unavailable;
    return;
  }
  if (!balance.isConnected||request!==walletRequest) return;
  if(offlineMode&&lastWalletBalance!==null&&balance.textContent!==displayCopy[locale].load)return;
  const animate=observeWallet(wallet);
  const amount = cents => new Intl.NumberFormat(locale, {style:"currency", currency:"EUR"}).format(cents / 100);
  const formatted = amount(wallet.balance);
  if (balance.textContent !== formatted) balance.textContent = formatted;
  if(animate){balance.classList.remove("amount-pop");void balance.offsetWidth;balance.classList.add("amount-pop");}
  const rows = wallet.entries.map(entry => walletCopy[locale][6][walletKinds.indexOf(entry.kind)] +
    " · " + amount(entry.cents) + (entry.order_id ? " · #" + entry.order_id : ""));
  if (JSON.stringify(rows) === history.dataset.entries) return;
  history.dataset.entries = JSON.stringify(rows);
  history.replaceChildren(...rows.map(text => {
    const row = document.createElement("li");
    row.textContent = text;
    return row;
  }));
}
const pilotRegistration = {
  fi: ["Luo tilaajan tili", "Luo tekijän tili"],
  en: ["Create a customer account", "Create a helper account"],
  ru: ["Зарегистрироваться как заказчик", "Зарегистрироваться как исполнитель"],
};
const workflow = {
  ru: ["Кабинет заказчика","Кабинет исполнителя","Новая заявка","Входящие заказы","Мои заказы","Дополнительные условия","Другие способы разместить заявку","Отправить заявку","Заявка отправлена","Выберите услугу, место и время. В результатах поиска выберите, кому отправить заявку.","Когда заказчик выберет вас, здесь появится заявка с кнопкой «Принять»."],
  fi: ["Asiakkaan näkymä","Auttajan näkymä","Uusi pyyntö","Saapuneet tilaukset","Omat tilaukset","Lisäehdot","Muut tilaustavat","Lähetä pyyntö","Pyyntö lähetetty","Valitse palvelu, paikka ja aika. Valitse sitten hakutuloksista auttaja.","Kun asiakas valitsee sinut, näet täällä pyynnön ja Hyväksy-painikkeen."],
  en: ["Customer dashboard","Helper dashboard","New request","Incoming orders","My orders","Additional options","Other ways to post a request","Send request","Request sent","Choose a service, place and time. Then select a helper in the results.","When a customer chooses you, their request appears here with an Accept button."]
};
const servicesCopy={
  ru:{title:"Какие услуги вы предлагаете?",hint:"Можно выбрать несколько вариантов.",count:"Выбрано услуг",save:"Сохранить услуги",saved:"Услуги сохранены",empty:"Выберите хотя бы одну услугу.",error:"Не удалось сохранить профиль. Проверьте данные.",available:"Доступен для работы",unavailable:"Недоступен для работы",profile:"Моя карточка исполнителя"},
  fi:{title:"Mitä palveluja tarjoat?",hint:"Voit valita useita palveluja.",count:"Valittuja palveluja",save:"Tallenna palvelut",saved:"Palvelut tallennettu",empty:"Valitse vähintään yksi palvelu.",error:"Profiilin tallennus epäonnistui. Tarkista tiedot.",available:"Vapaa työhön",unavailable:"Ei käytettävissä",profile:"Auttajakorttini"},
  en:{title:"Which services do you offer?",hint:"You can select multiple services.",count:"Selected services",save:"Save services",saved:"Services saved",empty:"Select at least one service.",error:"Could not save your profile. Check the details.",available:"Available for work",unavailable:"Unavailable for work",profile:"My helper card"}
};
const specialtyCopy={"ru":{"add":"Добавить специализацию","remove":"Удалить","required":"Выберите и добавьте хотя бы одну специализацию для каждой новой услуги.","choose":"Выберите специализацию","saved":"Выбранные специализации","legal":"Тестовая категория. Квалификация юриста пока не проверяется.","forms":"Помощник объясняет, как заполнить форму. Не передавайте пароли, банковские коды или медицинские документы в чат.","remote":"Онлайн-поиск пока ограничен выбранным городом."},"fi":{"add":"Lisää erikoisala","remove":"Poista","required":"Lisää vähintään yksi erikoisala jokaiselle valitulle uudelle palvelulle.","choose":"Valitse erikoisala","saved":"Valitut erikoisalat","legal":"Testipalvelu. Juristin pätevyyttä ei vielä tarkisteta.","forms":"Opastus lomakkeiden täyttöön. Älä jaa salasanoja, pankkitunnuksia tai terveystietoja chatissa.","remote":"Etäpalvelun haku on toistaiseksi rajattu valittuun kaupunkiin."},"en":{"add":"Add specialty","remove":"Remove","required":"Add at least one specialty for each selected new service.","choose":"Choose specialty","saved":"Selected specialties","legal":"Test category. Legal qualifications are not yet verified.","forms":"Guidance with forms. Do not share passwords, banking codes or medical documents in chat.","remote":"Online search is currently limited to the selected city."}};
let selectedSpecialties=[];
function specialtyFields(kind,holder,preset){
 const axes=specialtyAxes[kind];const lang={ru:0,fi:1,en:2}[locale]??0;
 const values=String(preset||"").split(":").slice(1);
 const selects=axes.map((axis,i)=>{const label=document.createElement("label");label.textContent=axis.label[lang];const select=document.createElement("select");select.add(new Option("— "+specialtyCopy[locale].choose+" —",""));for(const opt of axis.options)select.add(new Option(opt[lang+1],opt[0]));select.value=values[i]||"";label.append(select);holder.append(label);return select;});
 if(["legal","forms","tutoring"].includes(kind)){const p=document.createElement("p");p.className="service-hint";p.textContent=specialtyCopy[locale][kind==="tutoring"?"remote":kind];holder.append(p);}
 return ()=>{const key=[kind,...selects.map(s=>s.value)].join(":");return validSpecialty(kind,key)?key:null;};
}
function renderProfileSpecialties(){
 const holder=el("profileSpecialties");if(!holder)return;holder.replaceChildren();
 for(const category of cats.filter(c=>selectedServices().includes(c.id)&&c.specialty_kind)){
  const group=document.createElement("fieldset");group.dataset.specialtyCategory=String(category.id);const legend=document.createElement("legend");legend.textContent=category.icon+" "+category[locale];group.append(legend);
  const list=document.createElement("div");list.className="specialty-list";
  const draw=()=>{list.replaceChildren();for(const key of selectedSpecialties.filter(k=>validSpecialty(category.specialty_kind,k))){const row=document.createElement("div");row.className="specialty-row";const label=document.createElement("span");label.textContent=specialtyLabel(key,locale);const remove=document.createElement("button");remove.type="button";remove.textContent=specialtyCopy[locale].remove;remove.onclick=()=>{selectedSpecialties=selectedSpecialties.filter(k=>k!==key);draw();};row.append(label,remove);list.append(row);}};draw();group.append(list);
  const read=specialtyFields(category.specialty_kind,group);const add=document.createElement("button");add.type="button";add.textContent=specialtyCopy[locale].add;add.onclick=()=>{const key=read();if(!key){noticeToast(specialtyCopy[locale].required,{error:true});return;}if(!selectedSpecialties.includes(key)){selectedSpecialties.push(key);draw();}};group.append(add);holder.append(group);
 }
}
let readOrderSpecialty=()=>null;
const catalogueCopy={
 ru:{paid:"Платная услуга",free:"Бесплатная помощь",title:"Выберите услугу",view:"Вид каталога",list:"Список",tiles:"Крупные карточки",selected:"Выбрано",empty:"Нет доступных услуг.",choose:"Выберите услугу.",price:"Укажите стоимость больше нуля.",freeNote:"Без оплаты, комиссии и компенсации расходов.",paidMenu:"Заказать услугу",freeMenu:"Попросить бесплатную помощь",paidHint:"Выбрать исполнителя или разместить заявку",freeHint:"Волонтёрство и безвозмездная помощь",locked:"Пока недоступно",review:"Требуется дополнительная проверка"},
 fi:{paid:"Maksullinen palvelu",free:"Maksuton apu",title:"Valitse palvelu",view:"Luettelon näkymä",list:"Luettelo",tiles:"Suuret kortit",selected:"Valittu",empty:"Ei saatavilla olevia palveluja.",choose:"Valitse palvelu.",price:"Anna nollaa suurempi hinta.",freeNote:"Ei maksua, palkkiota tai kulukorvausta.",paidMenu:"Tilaa palvelu",freeMenu:"Pyydä maksutonta apua",paidHint:"Valitse auttaja tai julkaise pyyntö",freeHint:"Vapaaehtoistoiminta ja maksuton apu",locked:"Ei vielä saatavilla",review:"Lisätarkistus tarvitaan"},
 en:{paid:"Paid service",free:"Free help",title:"Choose a service",view:"Catalogue view",list:"List",tiles:"Large cards",selected:"Selected",empty:"No services available.",choose:"Choose a service.",price:"Enter a price greater than zero.",freeNote:"No payment, fee or reimbursement.",paidMenu:"Order a service",freeMenu:"Request free help",paidHint:"Choose a helper or post a request",freeHint:"Volunteering and free help",locked:"Not yet available",review:"Additional review required"}
};
let orderHelpMode="paid",catalogueView="tiles",lastPaidAmounts={labour:"",expenses:""};
try{if(localStorage.getItem("apukaveri-catalogue-view")==="list")catalogueView="list";}catch{}
function catalogueCategories(){return cats.filter(c=>!c.restricted&&(orderHelpMode==="free"?!!c.free_allowed:c.id!==13)).sort((a,b)=>Number(a.id===13)-Number(b.id===13));}
function catalogueAllowed(c){return c&&!c.restricted&&(orderHelpMode==="free"?!!c.free_allowed:!!c.business_paid&&c.id!==13);}
function catalogueMarkup(){
 const w=catalogueCopy[locale];
 return '<section class="order-catalogue" id="orderCatalogue"><h3>'+w.title+'</h3><div role="group" aria-label="'+w.title+'" class="catalogue-mode">'+["paid","free"].map(m=>'<button type="button" data-help-mode="'+m+'" aria-pressed="false">'+w[m]+'</button>').join("")+'</div><input type="hidden" id="orderHelpMode" value="paid"><input type="hidden" id="orderCategory" value=""><div class="catalogue-toolbar"><span>'+w.view+'</span><div role="group" aria-label="'+w.view+'"><button type="button" data-catalogue-view="list" aria-label="'+w.list+'" title="'+w.list+'" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 5h13M8 12h13M8 19h13M3 5h2M3 12h2M3 19h2"/></svg></button><button type="button" data-catalogue-view="tiles" aria-label="'+w.tiles+'" title="'+w.tiles+'" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></button></div></div><div id="catalogueChoices" role="group" aria-label="'+w.title+'"></div><p id="catalogueSelected" aria-live="polite"></p></section>';
}
function drawCatalogue(){
 if(!el("orderCatalogue"))return;
 const w=catalogueCopy[locale],holder=el("catalogueChoices"),current=Number(el("orderCategory").value),items=catalogueCategories();
 for(const b of el("orderCatalogue").querySelectorAll("[data-help-mode]"))b.setAttribute("aria-pressed",String(b.dataset.helpMode===orderHelpMode));
 for(const b of el("orderCatalogue").querySelectorAll("[data-catalogue-view]"))b.setAttribute("aria-pressed",String(b.dataset.catalogueView===catalogueView));
 el("orderHelpMode").value=orderHelpMode;
 holder.className="catalogue-choices "+catalogueView;holder.replaceChildren();
 for(const c of items){
  const b=document.createElement("button");b.type="button";b.className="catalogue-choice"+(c.id===13?" catalogue-volunteer":"");b.dataset.catalogueCategory=String(c.id);b.setAttribute("aria-pressed",String(c.id===current));b.disabled=!catalogueAllowed(c);
  const icon=document.createElement("span");icon.className="catalogue-icon";icon.setAttribute("aria-hidden","true");if(c.id===13)icon.innerHTML=volunteerIcon;else icon.textContent=c.icon||"🤝";
  const body=document.createElement("span");body.className="catalogue-name";body.textContent=c[locale];
  const note=document.createElement("small");note.textContent=b.disabled?"🔒 "+(c.id===21?w.review:w.locked):w[orderHelpMode];body.append(note);
  const check=document.createElement("span");check.className="catalogue-check";check.setAttribute("aria-hidden","true");check.textContent=c.id===current?"✓":"";
  b.append(icon,body,check);holder.append(b);
 }
 if(!items.length)holder.textContent=w.empty;
 const ordinary=Array.from(holder.children).filter(b=>!b.classList.contains("catalogue-volunteer"));if(ordinary.length%2)ordinary.at(-1).classList.add("catalogue-unpaired");
 const chosen=items.find(c=>c.id===current&&catalogueAllowed(c));el("catalogueSelected").textContent=chosen?w.selected+": "+chosen[locale]:w.choose;
}
function setOrderHelpMode(mode,{category=null,keepPrice=false}={}){
 if(!["paid","free"].includes(mode)||!el("orderCategory"))return;
 if(mode!==orderHelpMode&&orderHelpMode==="paid"&&!keepPrice)lastPaidAmounts={labour:el("labour").value,expenses:el("expenses").value};
 const previous=orderHelpMode;orderHelpMode=mode;
 const id=category??Number(el("orderCategory").value);
 el("orderCategory").value=catalogueCategories().some(c=>c.id===id&&catalogueAllowed(c))?String(id):"";
 if(previous==="free"&&mode==="paid"&&!keepPrice){el("labour").value=lastPaidAmounts.labour;el("expenses").value=lastPaidAmounts.expenses;}
 drawCatalogue();renderOrderSpecialty();applyVolunteerPrice();el("matches")?.replaceChildren();
}
function applyVolunteerPrice(){
 const free=orderHelpMode==="free";
 for(const id of ["labour","expenses","model"]){const input=el(id);if(!input)continue;const label=input.closest("label");if(label)label.hidden=free;if(id!=="model"){if(free)input.value="0";input.readOnly=free;input.required=!free&&id==="labour";}else input.disabled=free;}
 const note=el("volunteerPriceNote");if(note){note.hidden=!free;note.textContent=catalogueCopy[locale].freeNote;}
}
function renderOrderSpecialty(preset){
 const holder=el("orderSpecialty");if(!holder)return;holder.replaceChildren();
 const kind=cats.find(c=>c.id===Number(el("orderCategory")?.value))?.specialty_kind;
 holder.hidden=!kind;readOrderSpecialty=kind?specialtyFields(kind,holder,preset):()=>null;
 holder.onchange=()=>el("matches").replaceChildren();
}
function selectedServices(){
  return [...el("serviceChoices").querySelectorAll("input:checked:not(:disabled)") ].map(input=>Number(input.value));
}
function updateServiceCount(){
  const count=selectedServices().length;
  el("serviceCount").textContent=servicesCopy[locale].count+": "+count;
  el("saveServices").disabled=count===0;
}
const panelCopy={
 ru:{steps:["О себе","Статус","Услуги","Проверка"],categories:"Категории услуг",access:"Доступность зависит от вашего статуса",free:"Бесплатно",paid:"Платно",onlyBusiness:"Только с Y-tunnus",locked:"Недоступно",volunteer:"Волонтёрство",volunteerDesc:"Безвозмездная помощь людям. Без оплаты, комиссии и компенсаций.",request:"Попросить помощи",choose:"Выбрать волонтёрство",review:"Готовность к заказам",reviewHint:"Заполните анкету, выберите разрешённые услуги и график. Проверка бизнеса нужна для платных заказов.",volunteerStatus:"Волонтёр / бесплатная помощь",businessStatus:"Предприниматель (Tmi, Oy и др.)",businessHint:"Платные услуги после проверки Y-tunnus.",freeHint:"Если у вас нет Y-tunnus, платные услуги недоступны. Вы можете оказывать разрешённую бесплатную помощь.",draft:"Платные услуги без Y-tunnus пока отключены. Месячный лимит — проект, не действующая налоговая льгота."},
 fi:{steps:["Esittely","Asema","Palvelut","Tarkistus"],categories:"Palveluluokat",access:"Saatavuus riippuu asemastasi",free:"Maksuton",paid:"Maksullinen",onlyBusiness:"Vain Y-tunnuksella",locked:"Ei käytettävissä",volunteer:"Vapaaehtoistoiminta",volunteerDesc:"Vapaaehtoista apua ilman maksua, palkkiota tai kulukorvausta.",request:"Pyydä apua",choose:"Valitse vapaaehtoistoiminta",review:"Valmius tilauksiin",reviewHint:"Täytä esittely, valitse sallitut palvelut ja työaika. Maksullinen työ vaatii yrityksen tarkistuksen.",volunteerStatus:"Vapaaehtoinen / maksuton apu",businessStatus:"Yrittäjä (Tmi, Oy ym.)",businessHint:"Maksulliset palvelut Y-tunnuksen tarkistuksen jälkeen.",freeHint:"Ilman Y-tunnusta et voi tarjota maksullisia palveluja. Voit tarjota sallittua maksutonta apua.",draft:"Maksullinen yksityistyö on pois käytöstä. Kuukausiraja on luonnos, ei verovapaus."},
 en:{steps:["About me","Status","Services","Review"],categories:"Service categories",access:"Eligibility depends on your status",free:"Free",paid:"Paid",onlyBusiness:"Business ID required",locked:"Unavailable",volunteer:"Volunteering",volunteerDesc:"Voluntary help without payment, fees or reimbursements.",request:"Request help",choose:"Choose volunteering",review:"Ready for requests",reviewHint:"Complete the profile, select permitted services and hours. Paid orders require business verification.",volunteerStatus:"Volunteer / free help",businessStatus:"Business (Tmi, Oy etc.)",businessHint:"Paid services after Business ID review.",freeHint:"Without a Business ID (Y-tunnus), paid services are unavailable. You can offer eligible free help.",draft:"Paid private work is disabled. The monthly limit is a proposal, not a tax exemption."}
};
function volunteerCard(){
 const w=panelCopy[locale];return '<section class="volunteer-card">'+volunteerIcon+'<div><h2>'+w.volunteer+'</h2><p>'+w.volunteerDesc+'</p><button type="button" data-volunteer-go>'+w[me.pilot_role==="helper"?"choose":"request"]+'</button></div></section>';
}
const helperStepIds=["helperCv","businessForm","serviceFieldset","helperReview"];
let selectedHelperStep="helperCv",helperStepAccount=null;
function selectHelperStep(id,{scroll=false}={}){
 if(!helperStepIds.includes(id)||me?.pilot_role!=="helper")return;
 const nav=el("helperSettings")?.querySelector(".helper-steps");if(!nav)return;
 const heading=el("helperSettings").querySelector("h2"),top=heading?.getBoundingClientRect().top??0;
 selectedHelperStep=id;
 if(id==="serviceFieldset"||id==="businessForm")refreshBusinessAccess();
 for(const key of helperStepIds){const panel=el(key);if(panel)panel.hidden=key!==id;}
 for(const b of document.querySelectorAll(".helper-steps [data-helper-step]")){if(b.dataset.helperStep===id)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");}
 if(scroll&&heading&&(top<0||nav.getBoundingClientRect().bottom>innerHeight-100))heading.scrollIntoView({block:"start"});
}
const reviewStepCopy={
 ru:{none:"Без Y-tunnus",pending:"На проверке",approved:"Подтверждён",rejected:"Не пройдена",test_approved:"Тестовый допуск",back:"Назад к анкете"},
 fi:{none:"Ei Y-tunnusta",pending:"Tarkistuksessa",approved:"Hyväksytty",rejected:"Hylätty",test_approved:"Testilupa",back:"Takaisin profiiliin"},
 en:{none:"No Business ID",pending:"Under review",approved:"Verified",rejected:"Not approved",test_approved:"Test access",back:"Back to profile"}
};
function paintReviewStep(){
 const status=me.business?.status||"none",copy=reviewStepCopy[locale];
 for(const badge of document.querySelectorAll(".helper-review-state")){
  badge.dataset.reviewState=status;badge.hidden=status==="none";badge.textContent=copy[status]||copy.none;
 }
}
function helperSteps(){
 const w=panelCopy[locale],ids=helperStepIds;
 return '<nav class="helper-steps" aria-label="'+cvCopy[locale].title+'">'+w.steps.map((label,i)=>'<button type="button" data-helper-step="'+ids[i]+'" aria-controls="'+ids[i]+'" '+(ids[i]===selectedHelperStep?'aria-current="step"':"")+'><span>'+(i+1)+'</span><small>'+label+'</small>'+(ids[i]==="helperReview"?'<em class="helper-review-state" '+((me.business?.status||"none")==="none"?"hidden ":"")+'data-review-state="'+(me.business?.status||"none")+'">'+(reviewStepCopy[locale][me.business?.status||"none"]||reviewStepCopy[locale].none)+'</em>':"")+'</button>').join("")+'</nav>';
}
function paintServiceAccess(tile,input,category,access){
 const locked=me.pilot_role==="helper"&&!access?.free_allowed&&!access?.paid_allowed;
 input.disabled=locked;tile.classList.toggle("service-locked",locked);
 tile.querySelector(".service-access-badges")?.remove();
 if(me.pilot_role==="helper"){
  const w=panelCopy[locale],badges=document.createElement("span");badges.className="service-access-badges";
  for(const [label,kind] of [[access?.free_allowed?w.free:null,"free"],[access?.paid_allowed?w.paid:null,"paid"],[locked?(category.business_paid?w.onlyBusiness:w.locked):null,"locked"]]){
   if(label){const note=document.createElement("small");note.className="access-"+kind;note.textContent=label;badges.append(note);}
  }
  tile.querySelector(".service-tile-content")?.append(badges);
 }
 return locked;
}
function applyBusinessAccess(current){
 if(!me||me.id!==current.id||me.pilot_role!=="helper"||current.pilot_role!=="helper")return;
 const prev=me.business?.status||"none",status=current.business?.status||"none";
 const signature=p=>JSON.stringify((p||[]).map(x=>[x.category,!!x.free_allowed,!!x.paid_allowed]).sort((a,b)=>a[0]-b[0]));
 const changed=signature(me.permissions)!==signature(current.permissions);
 const decisionChanged=JSON.stringify(me.business)!==JSON.stringify(current.business);
 if(!changed&&!decisionChanged)return;
 const clean=formBaselines.services===formFingerprint("services");
 me={...me,business:current.business,permissions:current.permissions};paintReviewStep();
 if(changed){
  for(const input of el("serviceChoices")?.querySelectorAll('input[type="checkbox"]')||[]){
   const category=cats.find(c=>c.id===Number(input.value));if(!category)continue;
   const locked=paintServiceAccess(input.closest(".service-tile"),input,category,me.permissions?.find(x=>x.category===category.id));
   if(locked&&input.checked){
    input.checked=false;
    if(category.specialty_kind){selectedSpecialties=selectedSpecialties.filter(k=>!validSpecialty(category.specialty_kind,k));el("profileSpecialties")?.querySelector('[data-specialty-category="'+category.id+'"]')?.remove();}
   }
  }
  if(el("serviceChoices"))updateServiceCount();
  if(clean)markFormSaved("services");
 }
 const box=el("businessForm");
 if(box){
  const planning=el("pendingSchedule");if(planning)planning.hidden=status!=="pending";
  const approved=["approved","test_approved"].includes(status),cards=box.querySelectorAll(".business-status-cards .status-card");
  cards[0]?.classList.toggle("selected",status==="none");cards[1]?.classList.toggle("selected",status!=="none");
  const label=box.querySelector(".cv-status");if(label)label.textContent=businessCopy[locale][status]||businessCopy[locale].none;
  const decision=el("businessDecisionReason");if(decision){decision.textContent=reviewReasonText(me.business?.review_reason,locale);decision.hidden=!decision.textContent;}
 }
 if(prev!==status){
  const messages={ru:{approved:"Предприятие подтверждено. Теперь можно выбрать разрешённые платные услуги.",test_approved:"Тестовый допуск подтверждён. Выберите разрешённые услуги.",other:"Статус проверки предприятия изменился. Доступность услуг обновлена."},fi:{approved:"Yritys hyväksytty. Voit valita sallitut maksulliset palvelut.",test_approved:"Testilupa hyväksytty. Valitse sallitut palvelut.",other:"Yrityksen tarkistustila muuttui. Palveluoikeudet päivitettiin."},en:{approved:"Business approved. You can now select eligible paid services.",test_approved:"Test access approved. Select eligible services.",other:"Business review status changed. Service permissions updated."}}[locale];
  noticeToast(messages[status]||messages.other,{dest:"profile"});
 }
}
let businessAccessSync=null;
function refreshBusinessAccess(){
 if(businessAccessSync||!me||me.pilot_role!=="helper"||offlineMode||document.hidden||pendingWrites)return businessAccessSync;
 const account=me;
 businessAccessSync=api("me").then(current=>{
  if(me===account&&!pendingWrites&&!offlineMode&&current.id===account.id)applyBusinessAccess(current);
 }).catch(()=>{}).finally(()=>{businessAccessSync=null;});
 return businessAccessSync;
}
function showServiceChoices(){
  const holder=el("serviceChoices");
  holder.replaceChildren();
  const saved=Array.isArray(me.services)?me.services:(me.category==null?[]:[me.category]);
  try{selectedSpecialties=JSON.parse(me.specialties||"[]");}catch{selectedSpecialties=[];}
  for(const category of cats.filter(c=>!c.restricted)){
    const tile=document.createElement("label");tile.className="service-tile";
    const input=document.createElement("input");input.type="checkbox";input.value=category.id;const access=me.permissions?.find(x=>x.category===category.id),locked=me.pilot_role==="helper"&&!access?.free_allowed&&!access?.paid_allowed;input.disabled=locked;input.checked=!locked&&saved.includes(category.id);
    const content=document.createElement("span");content.className="service-tile-content";
    const top=document.createElement("span");top.className="service-tile-top";
    const icon=document.createElement("span");icon.className="service-tile-icon";if(category.id===13)icon.innerHTML=volunteerIcon;else icon.textContent=category.icon||"🤝";icon.setAttribute("aria-hidden","true");
    const check=document.createElement("span");check.className="service-tile-check";check.setAttribute("aria-hidden","true");check.textContent="✓";
    top.append(icon,check);
    const title=document.createElement("span");title.className="service-tile-name";title.textContent=category[locale];
    content.append(top,title);tile.append(input,content);paintServiceAccess(tile,input,category,access);holder.append(tile);
    input.addEventListener("change",()=>{updateServiceCount();renderProfileSpecialties();el("serviceNotice").textContent="";});
  }
  updateServiceCount();renderProfileSpecialties();
}
const personalCopy={
 ru:{title:"Личные данные",name:"Отображаемое имя",hint:"Используйте псевдоним и вымышленные данные.",save:"Сохранить профиль",saved:"Профиль сохранён",photo:"Фото профиля",error:"Проверьте имя, город и языки. Имя должно содержать от 2 до 40 символов.",edit:"Редактировать профиль",close:"Закрыть редактирование",services:"Услуги и расписание"},
 fi:{title:"Henkilötiedot",name:"Näyttönimi",hint:"Käytä nimimerkkiä ja kuvitteellisia tietoja.",save:"Tallenna profiili",saved:"Profiili tallennettu",photo:"Profiilikuva",error:"Tarkista nimi, kaupunki ja kielet. Nimen pituus on 2–40 merkkiä.",edit:"Muokkaa profiilia",close:"Sulje muokkaus",services:"Palvelut ja aikataulu"},
 en:{title:"Personal details",name:"Display name",hint:"Use a nickname and fictional details.",save:"Save profile",saved:"Profile saved",photo:"Profile picture",error:"Check your name, city and languages. Use 2–40 characters for your name.",edit:"Edit profile",close:"Close editing",services:"Services and schedule"}
};
function showSavedServices(){
  showCurrentRole();
  if(!el("cardAlias"))return;
  el("cardAlias").textContent=me.alias||("Demo "+me.id);
  el("cardDetails").textContent=[me.city,me.pilot_role!=="customer"?servicesCopy[locale][me.available?"available":"unavailable"]:null].filter(Boolean).join(" · ");
}
const navCopy={fi:["Etusivu","Tilaukset","Viestit","Saldo","Profiili","Päävalikko"],en:["Home","Orders","Chat","Balance","Profile","Main navigation"],ru:["Главная","Заказы","Чат","Баланс","Профиль","Главное меню"]};
const navIcons={
  home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
  orders:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m5 4h8m-8 3h5"/>',
  chat:'<path d="M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.8L3 21l1.3-4.8A9 9 0 1 1 21 11.5Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  balance:'<rect x="3" y="6" width="18" height="15" rx="2"/><path d="m3 8 14-5v3m4 6h-6a2.5 2.5 0 0 0 0 5h6"/><circle cx="16" cy="14.5" r=".5"/>',
  profile:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/>'
};
const screenCopy={
  ru:{welcome:"Чем можем помочь?",helperWelcome:"Готовы помочь?",create:"Создать заявку",createHint:"Выберите услугу и удобное время",ordersHint:"Предложения, активные заказы и история",chatHint:"Переписка и договорённости",profileHint:"Личные данные, услуги и расписание",balanceHint:"Пополнение, вывод и операции",active:"Активные заказы",pending:"Ожидают решения",incoming:"Новые предложения",unread:"Непрочитанные сообщения",back:"К заказам"},
  fi:{welcome:"Miten voimme auttaa?",helperWelcome:"Valmis auttamaan?",create:"Luo pyyntö",createHint:"Valitse palvelu ja sopiva aika",ordersHint:"Tarjoukset, tilaukset ja historia",chatHint:"Viestit ja sopimukset",profileHint:"Tiedot, palvelut ja aikataulu",balanceHint:"Lisäys, nosto ja tapahtumat",active:"Aktiiviset tilaukset",pending:"Odottaa päätöstä",incoming:"Uudet tarjoukset",unread:"Lukemattomat viestit",back:"Takaisin tilauksiin"},
  en:{welcome:"How can we help?",helperWelcome:"Ready to help?",create:"Create a request",createHint:"Choose a service and time",ordersHint:"Offers, active orders and history",chatHint:"Messages and agreements",profileHint:"Details, services and schedule",balanceHint:"Top up, withdraw and transactions",active:"Active orders",pending:"Awaiting decision",incoming:"New offers",unread:"Unread messages",back:"Back to orders"}
};
let calendarController=null;
const feedbackWords={
ru:{title:"Написать в поддержку",adminTitle:"Отзывы о сайте",hint:"Сообщите об ошибке, предложите улучшение или задайте вопрос. Не указывайте личные, банковские и медицинские данные.",type:"Тип обращения",bug:"Ошибка",idea:"Предложение",question:"Вопрос",other:"Другое",message:"Ваше сообщение",send:"Отправить",history:"Мои обращения",empty:"Пока нет обращений",new:"Ожидает ответа",answered:"Есть ответ",closed:"Закрыто",reply:"Ответить",close:"Закрыть обращение",confirm:"Закрыть обращение?",admin:"Поддержка",you:"Вы",sent:"Сообщение отправлено",error:"Не удалось выполнить действие. Попробуйте снова.",refresh:"Обновить",notice:"Новый ответ поддержки"},
fi:{title:"Ota yhteyttä tukeen",adminTitle:"Sivustopalaute",hint:"Ilmoita virheestä, ehdota parannusta tai kysy. Älä anna henkilötietoja, pankki- tai terveystietoja.",type:"Aihe",bug:"Virhe",idea:"Kehitysehdotus",question:"Kysymys",other:"Muu",message:"Viestisi",send:"Lähetä",history:"Omat tukipyynnöt",empty:"Ei tukipyyntöjä",new:"Odottaa vastausta",answered:"Vastattu",closed:"Suljettu",reply:"Vastaa",close:"Sulje pyyntö",confirm:"Suljetaanko tukipyyntö?",admin:"Tuki",you:"Sinä",sent:"Viesti lähetetty",error:"Toiminto epäonnistui. Yritä uudelleen.",refresh:"Päivitä",notice:"Uusi vastaus tuelta"},
en:{title:"Contact support",adminTitle:"Website feedback",hint:"Report a bug, suggest an improvement or ask a question. Do not include personal, banking or medical information.",type:"Request type",bug:"Bug",idea:"Suggestion",question:"Question",other:"Other",message:"Your message",send:"Send",history:"My requests",empty:"No requests yet",new:"Awaiting response",answered:"Answered",closed:"Closed",reply:"Reply",close:"Close request",confirm:"Close this request?",admin:"Support",you:"You",sent:"Message sent",error:"Action failed. Try again.",refresh:"Refresh",notice:"New support reply"}
};
const screenKeys=["home","orders","chat","balance","profile","create","calendar","support","helpers","helper-profile","contracts"];
let activeNav="home",activeScreen="home",chatUnread=0,homeCounts={active:0,pending:0,incoming:0};
function allowedScreen(key,role){
  return screenKeys.includes(key)&&!(key==="create"&&role==="helper")&&!(key==="calendar"&&role!=="helper")&&!((key==="helpers"||key==="helper-profile")&&role!=="customer")?key:"home";
}
function screenFromLocation(){const hash=location.hash.slice(1),match=/^helper-profile-(\d+)$/.exec(hash);if(match){directoryProfileId=Number(match[1]);return allowedScreen("helper-profile",me?.pilot_role);}return allowedScreen(hash,me?.pilot_role);}
function updateHomeCounts(){
  const dispute=el("homeDisputeNotice");if(dispute){dispute.hidden=!homeCounts.disputes;const activeDisputes=lastOrderRows.filter(isDisputed);const stages=activeDisputes.map(r=>disputeStage(r,me?.id,locale));const unique=[...new Set(stages.map(s=>s.title))];dispute.textContent="⚖ "+(unique.length===1?unique[0]:orderWords[locale].disputes)+(stages.length>1?" · "+stages.length:"");}
  for(const [key,count] of Object.entries({...homeCounts,unread:chatUnread})){
    const item=el("homeCount-"+key);if(item)item.textContent=String(count);
  }
}
function selectNav(key){
  activeNav=key==="create"?"orders":key==="calendar"||key==="support"||key==="contracts"?"profile":key;
  for(const b of document.querySelectorAll("#bottomNav button,#brandMenu button")) {
    if(b.dataset.nav===activeNav)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
}
function closeBrandMenu(){
  const panel=el("brandMenu"),button=el("brandMenuButton");
  if(panel)panel.hidden=true;
  if(button)button.setAttribute("aria-expanded","false");
}
const currentRoleCopy={
 ru:{customer:"Заказчик",helper:"Исполнитель",both:"Заказчик и исполнитель",label:"Текущая роль"},
 fi:{customer:"Tilaaja",helper:"Auttaja",both:"Tilaaja ja auttaja",label:"Nykyinen rooli"},
 en:{customer:"Customer",helper:"Helper",both:"Customer and helper",label:"Current role"}
};
function currentRoleKey(account){
 return !account?null:account.pilot_role==="customer"?"customer":account.pilot_role==="helper"?"helper":"both";
}
function showCurrentRole(){
 const role=currentRoleKey(me),w=currentRoleCopy[locale]||currentRoleCopy.fi;
 for(const id of ["currentRole","cardRole"]){
  const node=el(id);if(!node)continue;
  node.hidden=!role;node.textContent=role?w[role]:"";
  if(role){node.dataset.role=role;node.setAttribute("aria-label",w.label+": "+w[role]);}
  else{delete node.dataset.role;node.removeAttribute("aria-label");}
 }
}
function renderBrandMenu(){
  const panel=el("brandMenu"),button=el("brandMenuButton");
  if(!panel||!button)return;
  closeBrandMenu();
  button.disabled=!me;
  const words=navCopy[locale]||navCopy.fi;
  button.setAttribute("aria-label","Apukaveri · "+words[5]);
  panel.setAttribute("aria-label",words[5]);
  panel.innerHTML=me?(me.pilot_role==="customer"?'<button type="button" data-screen-link="helpers">'+uiIcon("person")+'<span>'+directoryWords[locale].title+'</span></button>':"")+Object.keys(navIcons).map((key,i)=>'<button type="button" data-nav="'+key+'"'+(key===activeNav?' aria-current="page"':'')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+navIcons[key]+'</svg><span>'+words[i]+'</span></button>').join(""):"";
}
const compactCopy={
  fi:{language:"Kieli",theme:"Ulkoasu",auto:"Automaattinen",light:"Vaalea",dark:"Tumma"},
  en:{language:"Language",theme:"Appearance",auto:"Automatic",light:"Light",dark:"Dark"},
  ru:{language:"Язык",theme:"Оформление",auto:"Автоматически",light:"Светлая",dark:"Тёмная"}
};
const compactSettings=[["theme","themeButton","themeMenu","themeMode"],["language","languageButton","languageMenu","lang"]];
function closeCompactMenus(){
  for(const [,buttonId,menuId] of compactSettings){
    el(menuId).hidden=true;el(buttonId).setAttribute("aria-expanded","false");
  }
}
function renderCompactSettings(){
  const copy=compactCopy[locale]||compactCopy.fi;
  const langButton=el("languageButton"),themeButton=el("themeButton");
  langButton.textContent=locale.toUpperCase();
  langButton.setAttribute("aria-label",copy.language+" · "+locale.toUpperCase());
  const mode=el("themeMode").value;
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
function navigateScreen(key,{historyMode="push",resetScroll=true}={}){
  if(!me)return;
  closeBrandMenu();
  closeCompactMenus();
  key=allowedScreen(key,me.pilot_role);
  const changed=activeScreen!==key;
  activeScreen=key;
  el("walletPanel")?.classList.toggle("wallet-static-for-helper-profile",key==="profile"&&me.pilot_role==="helper");
  el("walletPanel")?.classList.toggle("wallet-hidden-for-support",key==="support"||key==="helpers"||key==="helper-profile"||key==="contracts");
  for(const section of document.querySelectorAll("[data-app-screen]"))section.hidden=section.dataset.appScreen!==key;
  selectNav(key);
  const hash="#"+(key==="helper-profile"?"helper-profile-"+directoryProfileId:key);
  if(historyMode==="push"&&location.hash!==hash)history.pushState(null,"",hash);
  if(historyMode==="replace"&&location.hash!==hash)history.replaceState(null,"",hash);
  if(resetScroll&&changed)window.scrollTo(0,0);
  if(key==="profile"||key==="calendar")refreshBusinessAccess();
  if(key==="calendar")calendarController?.refresh();
  if(key==="support")refreshSiteFeedback().catch(()=>{});
  if(key==="contracts")document.querySelector('[data-app-screen="contracts"] .contracts-panel')?.load?.();
  if(key==="helpers")loadHelperDirectory().catch(()=>{});
  if(key==="helper-profile")loadDirectoryProfile().catch(()=>{});
  if(key==="chat")chatUI.showScreen();
  else chatUI.hideScreen();
}
const cvCopy={
 ru:{title:"Анкета исполнителя",bio:"О себе *",experience:"Опыт работы и помощи *",qualifications:"Образование, навыки и сертификаты",references:"Рекомендации (если есть)",hint:"Эти сведения видны заказчикам перед выбором исполнителя. Не указывайте личные адреса, номера документов и контакты других людей.",bioHint:"Расскажите, чем можете помочь, как относитесь к работе и что у вас хорошо получается.",expHint:"Опишите опыт. Если вы только начинаете, так и напишите.",ready:"Анкета заполнена",missing:"Заполните анкету, чтобы стать доступным для новых заказов.",save:"Сохранить анкету",saved:"Анкета сохранена",invalid:"О себе — не менее 30 символов, опыт — не менее 10.",self:"Сведения предоставлены исполнителем и пока не проверены платформой.",view:"Посмотреть анкету",empty:"Анкета пока не заполнена."},
 fi:{title:"Auttajan esittely",bio:"Tietoa minusta *",experience:"Työ- ja auttamiskokemus *",qualifications:"Koulutus, taidot ja todistukset",references:"Suositukset (jos on)",hint:"Tiedot näkyvät tilaajille ennen auttajan valintaa. Älä ilmoita yksityisiä osoitteita, asiakirjanumeroita tai muiden yhteystietoja.",bioHint:"Kerro, miten voit auttaa ja mitkä ovat vahvuutesi.",expHint:"Kerro kokemuksestasi. Voit myös kertoa olevasi aloittelija.",ready:"Esittely täytetty",missing:"Täytä esittely ennen uusien tilausten vastaanottamista.",save:"Tallenna esittely",saved:"Esittely tallennettu",invalid:"Esittely vähintään 30 ja kokemus vähintään 10 merkkiä.",self:"Auttajan ilmoittamat tiedot eivät ole vielä alustan tarkistamia.",view:"Katso esittely",empty:"Esittelyä ei ole vielä täytetty."},
 en:{title:"Helper profile",bio:"About me *",experience:"Work and helping experience *",qualifications:"Education, skills and certificates",references:"References (if any)",hint:"Customers can see these details before choosing a helper. Do not include private addresses, document numbers or other people's contact details.",bioHint:"Explain how you can help, your approach and strengths.",expHint:"Describe your experience. It is fine to say you are just starting.",ready:"Profile completed",missing:"Complete your profile before becoming available for new requests.",save:"Save profile",saved:"Profile saved",invalid:"About me: at least 30 characters; experience: at least 10.",self:"Information supplied by the helper has not yet been verified by the platform.",view:"View profile",empty:"Profile has not yet been completed."}
};
const businessCopy={
 ru:{title:"Статус исполнителя",id:"Y-tunnus (бизнес-ID)",name:"Название предприятия",save:"Отправить на проверку",none:"Бесплатная помощь",pending:"Ожидает проверки",approved:"Предприниматель подтверждён",rejected:"Проверка не пройдена",test_approved:"Допуск к имитации платных заказов",hint:"Если у вас нет Y-tunnus, оставьте поля предприятия пустыми и перейдите к выбору бесплатных услуг. Платные услуги становятся доступны только после подтверждения Y-tunnus администрацией, в пределах разрешённых категорий. Пока проверка не завершена, можно оказывать бесплатную помощь.",verify:"Проверка осуществляется администрацией через YTJ. Номер сам по себе не является лицензией.",invalid:"Проверьте Y-tunnus и название предприятия.",denied:"Эта услуга недоступна для вашего статуса исполнителя.",sent:"Данные отправлены на проверку"},
 fi:{title:"Auttajan asema",id:"Y-tunnus",name:"Yrityksen nimi",save:"Lähetä tarkistettavaksi",none:"Maksuton apu",pending:"Odottaa tarkistusta",approved:"Yrittäjä tarkistettu",rejected:"Tarkistus hylätty",test_approved:"Lupa testimaksullisiin tilauksiin",hint:"Jos sinulla ei ole Y-tunnusta, jätä yrityksen tiedot tyhjiksi ja siirry valitsemaan maksuttomia palveluja. Maksulliset palvelut avautuvat vasta ylläpidon tarkistettua Y-tunnuksen, sallittujen palveluluokkien rajoissa. Voit tarjota maksutonta apua tarkistuksen aikana.",verify:"Ylläpito tarkistaa tiedot YTJ:stä. Y-tunnus ei ole toimilupa.",invalid:"Tarkista Y-tunnus ja yrityksen nimi.",denied:"Palvelu ei ole käytettävissä nykyisellä asemallasi.",sent:"Tiedot lähetetty tarkistettavaksi"},
 en:{title:"Helper status",id:"Business ID (Y-tunnus)",name:"Business name",save:"Submit for review",none:"Free help",pending:"Pending review",approved:"Business verified",rejected:"Review rejected",test_approved:"Permission for simulated paid orders",hint:"If you do not have a Business ID (Y-tunnus), leave the business fields blank and proceed to free services. Paid services become available only after administrator verification of your Business ID, within eligible categories. You may offer free help while verification is pending.",verify:"The administrator checks YTJ. A Business ID is not a professional licence.",invalid:"Check the Business ID and business name.",denied:"This service is unavailable for your helper status.",sent:"Submitted for review"}
};
const businessValidationCopy={
 ru:{format:"Y-tunnus введён некорректно. Проверьте его и введите снова (формат: 1234567-1).",invalid:"Y-tunnus введён некорректно. Проверьте его и введите снова.",name:"Укажите название предприятия (от 2 до 160 символов).",valid:"Формат и контрольная цифра верны. Проверка в YTJ проводится отдельно.",failed:"Не удалось отправить данные предприятия. Попробуйте ещё раз.",example:"Формат: 1234567-1 (только пример)"},
 fi:{format:"Y-tunnus on virheellinen. Tarkista tunnus ja syötä se uudelleen (muoto 1234567-1).",invalid:"Y-tunnus on virheellinen. Tarkista tunnus ja syötä se uudelleen.",name:"Anna yrityksen nimi (2–160 merkkiä).",valid:"Muoto ja tarkistusnumero ovat oikein. YTJ-tarkistus tehdään erikseen.",failed:"Yritystietojen lähettäminen epäonnistui. Yritä uudelleen.",example:"Muoto: 1234567-1 (vain esimerkki)"},
 en:{format:"The Business ID is incorrect. Check it and enter it again (format 1234567-1).",invalid:"The Business ID is incorrect. Check it and enter it again.",name:"Enter the business name (2–160 characters).",valid:"The format and check digit are valid. YTJ verification is separate.",failed:"Could not submit the business details. Please try again.",example:"Format: 1234567-1 (example only)"}
};
function businessIdProblem(id){
 if(!/^\d{7}-\d$/.test(id))return "format";
 const sum=[7,9,10,5,8,4,2].reduce((n,w,i)=>n+w*Number(id[i]),0)%11;
 return id==="0000000-0"||sum===1||Number(id[8])!==(sum===0?0:11-sum)?"invalid":null;
}
function validateBusinessForm({showEmpty=false,serverError=false}={}){
 const id=el("businessId"),name=el("businessName"),button=el("saveBusiness"),hint=el("businessIdHint"),nameHint=el("businessNameHint");
 if(!id||!name||!button||!hint||!nameHint)return false;
 const w=businessValidationCopy[locale],value=id.value.trim(),title=name.value.trim(),problem=serverError?"invalid":businessIdProblem(value),badName=title.length<2||title.length>160;
 const showId=!!problem&&(showEmpty||!!value),showName=badName&&(showEmpty||!!title);
 id.setAttribute("aria-invalid",String(showId));name.setAttribute("aria-invalid",String(showName));
 hint.textContent=showId?w[problem]:value&&!problem?w.valid:w.example;hint.className=showId?"business-error":value&&!problem?"business-valid":"";
 nameHint.textContent=showName?w.name:"";nameHint.className=showName?"business-error":"";
 button.disabled=!!problem||badName;return !problem&&!badName;
}
const pendingScheduleCopy={
 ru:{hint:"Пока вы ожидаете проверку Y-tunnus, можете заполнить своё расписание.",button:"Заполнить расписание"},
 fi:{hint:"Voit täyttää aikataulusi sillä aikaa, kun odotat Y-tunnuksen tarkistusta.",button:"Täytä aikataulu"},
 en:{hint:"While waiting for your Business ID verification, you can fill in your schedule.",button:"Set up your schedule"}
};
function businessMarkup(){
 const w=businessCopy[locale],v=panelCopy[locale],status=me.business?.status||"none";const approved=["approved","test_approved"].includes(status);
 return '<section class="helper-cv" id="businessForm"><h3>'+w.title+'</h3><p class="cv-status">'+w[status]+'</p><p id="businessDecisionReason" hidden></p><div id="pendingSchedule" '+(status==="pending"?"":"hidden")+'><p class="pilot-policy-note">'+pendingScheduleCopy[locale].hint+'</p><button type="button" data-screen-link="calendar">'+pendingScheduleCopy[locale].button+'</button></div><div class="business-status-cards"><div class="status-card '+(status==="none"?"selected":"")+'">'+volunteerIcon+'<div><strong>'+v.volunteerStatus+'</strong><small>'+v.freeHint+'</small></div></div><div class="status-card '+(status!=="none"?"selected":"")+'">'+uiIcon("taskList")+'<div><strong>'+v.businessStatus+'</strong><small>'+v.businessHint+'</small></div></div></div><p>'+w.hint+'</p><label>'+w.id+'<input id="businessId" maxlength="9" placeholder="1234567-1" autocomplete="off" aria-describedby="businessIdHint"><small id="businessIdHint" aria-live="polite"></small></label><label>'+w.name+'<input id="businessName" maxlength="160" autocomplete="organization" aria-describedby="businessNameHint"><small id="businessNameHint" aria-live="polite"></small></label><p class="business-verify-note">'+w.verify+'</p><button type="button" id="saveBusiness" disabled>'+w.save+'</button></section>';
}
const cvFields=["bio","experience","qualifications","references"];
function cvReady(account){return (account?.helper_bio||"").trim().length>=30&&(account?.helper_experience||"").trim().length>=10;}
function cvMarkup(){
 const w=cvCopy[locale];
 return '<section class="helper-cv" id="helperCv"><h3>'+w.title+'</h3><p id="cvStatus" class="cv-status '+(cvReady(me)?"ready":"")+'">'+(cvReady(me)?w.ready:w.missing)+'</p><p>'+w.hint+'</p>'+cvFields.map((k,i)=>'<label>'+w[k]+'<textarea id="cv-'+k+'" rows="3" maxlength="'+(i<2?1500:1000)+'"'+(i<2?' required minlength="'+(i===0?30:10)+'" placeholder="'+w[i===0?"bioHint":"expHint"]+'"':'')+'></textarea></label>').join("")+'<button type="button" id="saveHelperCv">'+w.save+'</button></section>';
}
function publicCv(data,prefix="helper_"){
 const w=cvCopy[locale],details=document.createElement("details");details.className="helper-cv public-cv";
 const summary=document.createElement("summary");summary.textContent=w.view;details.append(summary);
 let count=0;
 for(const k of cvFields){const value=data[prefix+k];if(!value)continue;count++;const heading=document.createElement("strong"),p=document.createElement("p");heading.textContent=w[k].replace(" *","");translationText(p,value,locale,k);details.append(heading,p);}
 const note=document.createElement("small");note.textContent=count?w.self:w.empty;details.append(note);return details;
}
const roleMenuCopy={
 ru:{active:"Активен",switch:"Переключиться",activate:"Подключить роль",confirm:"Подключить второй кабинет к вашему личному аккаунту? История и пароль сохранятся.",fail:"Не удалось переключить роль. Обновите приложение и повторите.",customer:["Заказать услугу","Попросить бесплатную помощь","Мои заказы","Сообщения","Оплата","Профиль"],helper:["Новые заявки","Рабочий график","Мои задания","Сообщения","Заработок","Моя анкета"]},
 fi:{active:"Käytössä",switch:"Vaihda",activate:"Ota rooli käyttöön",confirm:"Otetaanko toinen näkymä käyttöön? Tunnukset ja historia säilyvät.",fail:"Roolin vaihto epäonnistui. Päivitä sovellus ja yritä uudelleen.",customer:["Tilaa palvelu","Pyydä maksutonta apua","Omat tilaukset","Viestit","Maksut","Profiili"],helper:["Uudet pyynnöt","Työaikataulu","Omat tehtävät","Viestit","Ansiot","Oma profiili"]},
 en:{active:"Active",switch:"Switch",activate:"Enable role",confirm:"Enable the second workspace on your account? Your password and history are retained.",fail:"Could not switch role. Refresh the app and try again.",customer:["Order a service","Request free help","My orders","Messages","Payments","Profile"],helper:["New requests","Work schedule","My tasks","Messages","Earnings","My profile"]}
};
function roleMenuMarkup(){
 const role=me.pilot_role,w=roleMenuCopy[locale],names=currentRoleCopy[locale];
 const cards=["customer","helper"].map(r=>'<button type="button" class="role-choice '+r+'" data-switch-role="'+r+'" aria-pressed="'+(r===role)+'">'+uiIcon(r==="customer"?"taskList":"helpingHand")+'<strong>'+names[r]+'</strong><small>'+(r===role?'✓ '+w.active:me.linked_account?w.switch:w.activate)+'</small></button>').join("");
 const destinations=role==="helper"?[["orders","incoming","taskList","incoming"],["calendar","","calendar"],["orders","active","taskList","active"],["chat","","people","unread"],["balance","","wallet"],["profile","","person","","helperCv"]]:[["create","","taskList","","orderCatalogue","paid"],["create","","helpingHand","","orderCatalogue","free"],["orders","pending","calendar","pending"],["chat","","people","unread"],["balance","","wallet"],["profile","","person"]];
 const support=feedbackLink(true).outerHTML;
 const agreements='<button type="button" data-screen-link="contracts">'+uiIcon("taskList")+'<span>'+contractTitle[locale]+'</span><span aria-hidden="true">›</span></button>';
 const find=role==="customer"?'<button type="button" class="role-directory-link" data-screen-link="helpers">'+uiIcon("search")+'<span><strong>'+directoryWords[locale].title+'</strong><small class="role-link-hint">'+directoryWords[locale].hint+'</small></span><span aria-hidden="true">›</span></button>':"";
 return '<section class="role-menu"><div class="role-choices" role="group" aria-label="'+names.label+'">'+cards+'</div><div class="role-links '+role+'">'+find+destinations.map(([screen,tab,icon,count,focus,mode],i)=>'<button type="button" data-screen-link="'+screen+'"'+(tab?' data-target-tab="'+tab+'"':'')+(focus?' data-focus-field="'+focus+'"':'')+(mode?' data-catalogue-open="'+mode+'"':'')+'>'+(mode==="free"?volunteerIcon:uiIcon(icon))+'<span>'+w[role][i]+(mode?'<small class="role-link-hint">'+catalogueCopy[locale][mode==="paid"?"paidHint":"freeHint"]+'</small>':'')+(count?' <strong id="homeCount-'+count+'" class="home-count">0</strong>':'')+'</span><span aria-hidden="true">›</span></button>').join("")+agreements+support+'</div></section>';
}
function homeMarkup(){
  const w=screenCopy[locale],n=navCopy[locale],helper=me.pilot_role==="helper";
  const tile=(key,title,hint,count)=>'<button type="button" class="home-tile" data-screen-link="'+key+'"><span class="home-tile-title">'+title+(count?'<strong id="homeCount-'+count+'" class="home-count">0</strong>':'')+'</span><span class="home-tile-hint">'+hint+'</span></button>';
  if(me.pilot_role&&!pilotRole)return roleMenuMarkup()+(helper?volunteerCard():"")+'<button type="button" id="homeDisputeNotice" class="home-dispute-notice" data-screen-link="orders" data-target-tab="disputes" hidden></button>';
  return '<section class="home-welcome"><h2>'+(helper?w.helperWelcome:w.welcome)+'</h2>'+
    (!helper?'<button type="button" class="home-primary" data-screen-link="create">'+w.create+'<span>'+w.createHint+'</span></button>':'')+'</section>'+
    '<button type="button" id="homeDisputeNotice" class="home-dispute-notice" data-screen-link="orders" data-target-tab="disputes" hidden></button>'+
    '<div class="home-grid">'+tile("orders",orderWords[locale].your,w.ordersHint,"attention")+
    tile("orders",w.active,w.ordersHint,"active")+tile("chat",n[2],w.chatHint,"unread")+
    tile("balance",n[3],w.balanceHint)+'</div>';
}
let feedbackSnapshot="",feedbackAccount=null,feedbackSeen=null,feedbackBusy=false;
function feedbackLink(inMenu=false){
 const w=jessicaCopy[locale],b=document.createElement("button"),portrait=document.createElement("img"),copy=document.createElement("span"),title=document.createElement("strong"),sub=document.createElement("small"),arrow=document.createElement("span");
 b.type="button";b.dataset.screenLink="support";b.className="jessica-entry-link"+(inMenu?" role-support-link":"");
 portrait.src=jessicaAvatar;portrait.alt="";portrait.width=44;portrait.height=44;portrait.className="jessica-entry-avatar";
 title.textContent=feedbackWords[locale].title;sub.textContent=w.name+" · "+({ru:"Виртуальный помощник",fi:"Virtuaalinen avustaja",en:"Virtual assistant"}[locale]);sub.className="jessica-entry-subtitle";copy.append(title,sub);arrow.textContent="›";arrow.setAttribute("aria-hidden","true");arrow.className="jessica-entry-arrow";b.append(portrait,copy,arrow);return b;
}
// Jessica: all initial FAQ answers are local, not sent to AI or translation.
const jessicaAvatar="data:image/webp;base64,UklGRqQGAABXRUJQVlA4IJgGAAAQIQCdASpgAGAAPuVapU0pJSOiLxluuSAciWIAvRoBV/YE0obxJxd9NIf5x3Zo7fZjoPRlJLKZ4zwTVlYn7s0HVNyyNkiV5mjBjS/S8Dm7wqekeskf+U5yUMQby+ZyRm6Bae/QOfS/Mw/lQqZJLougKMeOr8F6XVmQyPyPPN69Vl+GXTdkmVxf7E84+8Re1+RwIgx5ruAYwnMhquf+3A9vrVWUve5UpNpI6oGikeWK/MK1N00EaUfeBioqrtmMFc68cvUoxjxIQAgmpF7s5+Q9M7sFXRPj+Suu72PvCdVFbvVbI7RQisDYZMD9v40GM3CckywsS8DCqOuIkXQkC9wvtbyLucqpRQyUVejk5IloeMAA/vMhs8YHJwAGDosLzbY71BMQHe8ueYMUadqRMKbc9PmRGt98hCW++MYBHDKQFR31toh8z6DieDYJTUVOuB6r7At3ZXfXHUieQAAw8SXCcKv6PGL/kByceAEajGOcyTVsd8/MKDFK+rec/f41J8iXDl6649vgirs6S5YKRz4UeUab1jra/gWE4YLLxXyaw87GlgS9Acvm7O3WFmxGWA/yknu+CBZVcyjXMdgAfWF7zAGhv8v2AeGNbe8KJIzOzzaUxRUwxYX12C0mO0eY8Hg4f9Ejvb4NoUdK3MUrE5T9hCOqDQBg2b6dALf+L5VsSX5xAFU4UiIExqxS/uTBsatks9cnMqz5B0mKV35aUkh6PPXLTCEkFxE1TqI50DFs+sOEM8Bsv8wCbYmnw9gNndQw+Xo50fFR2hdQsmOoeT44He8kPrm94bTOQMFhdD3Wer72QGPrGsoK3wiaoNGw6EWcPXl7G2MdDi2hYwdSO0wRYCFbAJNREQncyv0Njm+dPgRtsMRSdbZv3UW3tzskFkAntIZcnIjZd5NVX3b7MBQTEoTaeap7qYAYW210/C+Pg5Os8l9OJtXjK4fgU9VvmKH9c93WApfKcs7lmGT3R3VBFfquxNa2l7innsYkOUTKOSpQsIgIXV2DY3hDx+nEMlLTf8qgmAx/gVZpzBINSLVqQdA/Zl3kn641UzGxDH8YKSyDTN5/dOSvxG12zn1BGlxRiiw8S5+9LenftyzHxGDKjaimDSY6bMvkrLMcMWHJMhXepBrV2DSb5Icbwm3xC7xQtAGYdRptRg3eHZFh0NrKIFFYW+LOJ749bdkJ8CakHlqISEL7a6wLUmgOtqDhV+sP3Zit/Lu5SZT+qhzPHTLyr7L5OJkFcxnWfkbaj/yHh6A4C4SQkqGQsQmAyk3SNCE0tZrJofJ96vQTi/b7IO4D33TVv2I9QyD6twO26W2M+rxCTmtl4r2GvGowbQw+IFKcP4BWaiydTvcghmhf/136tz5AazAB48X+jIZp3asqZCkIRpK1uxYR4TQmTefs2YCboobFWJluWAcJCQjS1wjdCWHBIfPZm4RGwkSryjoPNA//BM2siNy3YmVAnuIyXibcSZROXqw7M0DkQb2EbzcJXp9gUfX7VoN6dWvZpbLdipBC2H44d/CE0bNoniJsgE9fBCHqe1boa/UY/q2CK3HeFMtzy1ljQkuSKbf0Q5Ge09otBOtbO4JD2OINqdyRkaR+H/0erPIRuMNCkqf6O2la30o1YWcgB+ohnXf++28yb/dqdGw2DwyZjhD4mmyq6cnSLHIfCkP8B6KIMKgD+3pnbsvHxYenIPmNmuvF4QDiRvm3PUjQ1YYXEzdGL692FAya6krO/Y1t4O45qDqYpDAaxaTLTcnoTsesQwKDayiRVb2BgPG9T0fFtDoIxh5PfHjZhaiSj1xkJoegMh5IDMttQO2RJRaTSFW4qWIsV8Z4TuiXEdDt73w98F0o+zIiq2Cc2URPwab5N4BhT54TxSJu33e4wSy9N8+5s3T59C2EvW5OFHYwEtQnTXyHkSty7bRF2z2djyzBItVkubk70huG+m+4tG0mm6I1d1KOAGuJ8tV06JbGzICw61kGU33Dr/tu0h8j3nA+4m8js0yhz9IvtP/22EELLlnGhO/XTk7uSNgdGXL9I0+xWPzvg+T1yGSHWhh8HLSRaZ8oIHY7e4EF8FNyI8fbdZyjLj/VKKNhXTd++P5L5dOhBoZ3haAl69zQ3AEpo/q3mYPuygty+GPtQamDJZkGP+ZhQhPE4fBZ9z0KD71uveQ6Xv9+U3vExT8pXJka3lff+Nm7Bg6y5PIU18OSMgYx6QJ07hX0CulHOi2ZVtmq4mzBrr4t4eWoWkmBv/kFzKkAAA==";
const jessicaCopy={
 ru:{menu:"Поддержка",name:"Джессика",label:"Виртуальный помощник Apukaveri",hello:"Здравствуйте! Я Джессика, виртуальный помощник Apukaveri. Выберите тему или задайте вопрос. Если я не смогу помочь, вы всегда можете написать администратору.",ask:"Ваш вопрос",send:"Спросить",human:"Написать администратору",unknown:"Я пока не могу дать надёжный ответ на этот вопрос. Напишите администратору — он сможет разобраться в ситуации.",typing:"Джессика печатает…",hint:"Не указывайте личные, медицинские и банковские данные. Используйте только тестовые сведения.",topics:[
 ["Поиск исполнителя","Откройте «Найти исполнителя» в главном меню заказчика. Можно искать по городу, услуге и имени, открывать анкеты и добавлять исполнителей в избранное.",["найти исполнителя","поиск исполнителя","как найти помощника","каталог исполнителей"]],
 ["Создание заказа","В кабинете заказчика выберите «Заказать услугу» или «Попросить бесплатную помощь». Укажите услугу, город, время и описание. Затем выберите исполнителя или разошлите заявку.",["как создать заказ","как заказать","создание заказа","как создать заявку"]],
 ["Роли и регистрация","Apukaveri пока работает в закрытом тестировании по приглашению. Чтобы стать помощником, выберите роль исполнителя, заполните анкету, укажите город, услуги и доступность. Без подтверждённого Y-tunnus доступны разрешённые бесплатные услуги; платные заказы частных лиц отключены. Для имитации платных заказов требуется соответствующий допуск администрации. Реального заработка и выплат в пилоте пока нет. Связанные кабинеты не могут заказывать услуги друг у друга.",["как зарегистрироваться","как сменить роль","как подключить роль","регистрация"]],
 ["Оплата","В закрытом пилоте используются только тестовые средства. Реальные платежи и выплаты пока не проводятся. Баланс и операции доступны в разделе «Баланс».",["как работает оплата","тестовые деньги","тестовые средства","как пополнить баланс"]],
 ["Перевод","В переписке, заказах и поддержке нажмите «Показать перевод». Автоматический перевод анкет можно включить в профиле. Действуют суточные ограничения; оригинал текста сохраняется.",["как перевести","как работает перевод","перевод сообщений","перевод анкет"]],
 ["Переписка","Откройте «Чат» и выберите нужную переписку. Для своих обычных сообщений доступны редактирование и удаление через меню с тремя точками. Переписка сама по себе не подтверждает заказ.",["как написать исполнителю","как написать заказчику","как удалить сообщение","как изменить сообщение"]],
 ["Спор","Откройте соответствующий заказ и его переписку. При наличии доступной функции спора следуйте предложенным шагам. Для вопросов о конкретном споре обратитесь к администратору.",["как открыть спор","как подать спор","как работает спор"]],
 ["Безопасность","Пока используйте вымышленные тестовые данные. Не отправляйте пароли, банковские данные, документы или медицинские сведения в чат. При подозрительной ситуации обратитесь к администратору.",["безопасность","какие данные нельзя","как сообщить об ошибке"]]]},
 fi:{menu:"Tuki",name:"Jessica",label:"Apukaverin virtuaalinen avustaja",hello:"Hei! Olen Jessica, Apukaverin virtuaalinen avustaja. Valitse aihe tai kysy. Jos en osaa auttaa, voit ottaa yhteyttä ylläpitoon.",ask:"Kysymyksesi",send:"Kysy",human:"Ota yhteyttä ylläpitoon",unknown:"En osaa vielä antaa luotettavaa vastausta. Ota yhteyttä ylläpitoon, niin asia voidaan selvittää.",typing:"Jessica kirjoittaa…",hint:"Älä anna henkilö-, terveys- tai pankkitietoja. Käytä vain testitietoja.",topics:[
 ["Auttajan haku","Avaa tilaajan päävalikosta Etsi auttaja. Voit hakea kaupungin, palvelun ja nimen mukaan, tarkastella esittelyjä ja tallentaa suosikkeja.",["miten löydän auttajan","etsi auttaja","auttajan haku"]],
 ["Tilauksen luominen","Valitse Tilaa palvelu tai Pyydä maksutonta apua. Valitse palvelu, kaupunki, aika ja kuvaus. Valitse auttaja tai lähetä avoin pyyntö.",["miten teen tilauksen","miten tilaan","tilauksen luominen"]],
 ["Roolit ja rekisteröityminen","Apukaveri on suljetussa kutsutestissä. Auttajaksi pääset valitsemalla auttajan roolin ja täyttämällä esittelyn, kaupungin, palvelut ja saatavuuden. Ilman tarkistettua Y-tunnusta voit tarjota sallittua maksutonta apua; yksityishenkilöiden maksulliset työt eivät ole käytössä. Simuloidut maksulliset tilaukset vaativat ylläpidon asianmukaisen luvan. Oikeita ansioita tai tilityksiä ei vielä ole. Saman henkilön linkitetyt tilit eivät voi tilata toisiltaan.",["miten rekisteröidyn","miten vaihdan roolia","rekisteröityminen"]],
 ["Maksaminen","Pilotissa käytetään vain testivaroja. Oikeita maksuja tai tilityksiä ei tehdä. Saldo ja tapahtumat löytyvät Saldo-osiosta.",["miten maksan","testivarat","miten lisään saldoa"]],
 ["Käännös","Viestien, tilausten ja tuen teksteissä paina Näytä käännös. Profiilien automaattikäännös voidaan ottaa käyttöön profiilista. Päivärajat ovat käytössä ja alkuperäinen teksti säilyy.",["miten käännän","miten käännös toimii","viestien käännös"]],
 ["Viestit","Avaa Viestit ja valitse keskustelu. Tavallista omaa viestiä voi muokata tai poistaa kolmen pisteen valikosta. Keskustelu ei vahvista tilausta.",["miten lähetän viestin","miten poistan viestin","miten muokkaan viestiä"]],
 ["Riita","Avaa tilaus ja sen keskustelu. Jos riitatoiminto on käytettävissä, seuraa ohjeita. Yksittäisessä riita-asiassa ota yhteyttä ylläpitoon.",["miten avaan riidan","miten riita toimii"]],
 ["Turvallisuus","Käytä testissä kuvitteellisia tietoja. Älä lähetä salasanoja, pankki-, asiakirja- tai terveystietoja. Epäilyttävässä tilanteessa ota yhteyttä ylläpitoon.",["turvallisuus","mitä tietoja","miten ilmoitan virheestä"]]]},
 en:{menu:"Support",name:"Jessica",label:"Apukaveri virtual assistant",hello:"Hello! I'm Jessica, Apukaveri's virtual assistant. Choose a topic or ask a question. If I cannot help, you can contact an administrator.",ask:"Your question",send:"Ask",human:"Contact administrator",unknown:"I cannot give a reliable answer to that question yet. Please contact an administrator so they can look into it.",typing:"Jessica is typing…",hint:"Do not share personal, health or banking information. Use fictional test data only.",topics:[
 ["Find a helper","Open Find a helper in the customer's main menu. Search by city, service or name, view profiles and save favourites.",["how to find a helper","find a helper","helper search"]],
 ["Create an order","Choose Order a service or Request free help. Select the service, city, time and description, then select a helper or send an open request.",["how to create an order","how to place an order","create an order"]],
 ["Roles and registration","Apukaveri is in a closed invitation-only pilot. To become a helper, select the helper role and complete your profile, city, services and availability. Without a verified Business ID, only permitted free help is available; paid private work is disabled. Simulated paid orders require the appropriate administrator approval. Real earnings and payouts are not available yet. Linked accounts belonging to one person cannot order from each other.",["how to register","how to change role","registration"]],
 ["Payments","Only test funds are used in the pilot. Real payments and payouts are not processed. Find balances and transactions under Balance.",["how to pay","how payments work","test funds","how to top up"]],
 ["Translation","For chats, orders and support, press Show translation. Automatic profile translation can be enabled in your profile. Daily limits apply and the original text is retained.",["how to translate","how translation works","message translation","profile translation"]],
 ["Messaging","Open Chat and select a conversation. Your ordinary messages can be edited or deleted via the three-dot menu. A conversation does not confirm an order.",["how to message","how to delete a message","how to edit a message"]],
 ["Disputes","Open the order and its conversation. If the dispute function is available, follow the instructions. For an individual dispute contact an administrator.",["how to open a dispute","how disputes work"]],
 ["Safety","Use fictional test data. Never share passwords, banking details, documents or health information in chat. Report suspicious situations to an administrator.",["safety","what data","how to report a bug"]]]}
};
function makeJessica(){
 const w=jessicaCopy[locale],n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const root=n("article");root.id="jessicaSupport";root.className="jessica-support";
 const head=n("div"),portrait=n("img"),title=n("div");head.className="jessica-head";portrait.src=jessicaAvatar;portrait.alt=w.name;portrait.width=64;portrait.height=64;title.append(n("strong",w.name),n("small",w.label));head.append(portrait,title);
 const chat=n("div");chat.className="jessica-history";chat.setAttribute("role","log");chat.setAttribute("aria-live","polite");
 const bubble=(text,own=false)=>{const p=n("p",text);p.className="jessica-bubble"+(own?" own":"");chat.append(p);while(chat.childElementCount>24)chat.firstElementChild.remove();chat.scrollTop=chat.scrollHeight;return p;};
 bubble(w.hello);
 const topics=n("div");topics.className="jessica-topics";const form=n("form"),input=n("input"),send=n("button",w.send),counter=n("small"),human=n("button",w.human),status=n("p");form.className="jessica-form";input.maxLength=300;input.placeholder=w.ask;input.setAttribute("aria-label",w.ask);input.autocomplete="off";send.type="submit";human.type="button";human.className="jessica-human";status.className="jessica-status";status.setAttribute("role","status");
 let last="",timer=null,busy=false,cfg={ready:false,chars:300,typing:true,speed:25,animation:true};
 const aiWords={ru:{try:"Уточнить с AI",consent:"Разрешить отправку этого вопроса в Cloudflare AI для определения темы? Используйте только вымышленные тестовые данные.",limit:"AI сейчас недоступен или достигнут лимит. Вы можете написать администратору."},fi:{try:"Tarkenna AI:n avulla",consent:"Sallitaanko kysymyksen lähetys Cloudflare AI:lle aiheen tunnistamiseksi? Käytä vain kuvitteellisia testitietoja.",limit:"AI ei ole käytettävissä tai raja on täynnä. Ota yhteyttä ylläpitoon."},en:{try:"Clarify with AI",consent:"Allow this question to be sent to Cloudflare AI to identify its topic? Use only fictional test data.",limit:"AI is unavailable or the limit has been reached. Contact an administrator."}}[locale];
 const update=()=>{counter.textContent=input.value.length+" / "+cfg.chars;send.disabled=busy||!input.value.trim()||input.value.length>cfg.chars;};input.oninput=update;update();
 api("jessica").then(data=>{if(!root.isConnected)return;cfg={...cfg,...data};input.maxLength=cfg.chars;if(!cfg.animation)portrait.style.animation="none";update();}).catch(()=>{});
 const contact=()=>{const field=el("siteFeedbackMessage");if(!field)return;if(last&&!field.value.trim()){field.value=last.slice(0,field.maxLength);field.dispatchEvent(new Event("input"));}el("siteFeedback")?.scrollIntoView({block:"start"});field.focus({preventScroll:true});};
 human.onclick=contact;
 const norm=t=>t.toLocaleLowerCase(locale).replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
 const answer=(question,topic,fromAI=false,aiFailed=false)=>{if(busy||!question.trim())return;last=question.trim().slice(0,cfg.chars);if(!fromAI)bubble(last,true);input.value="";const normalized=norm(last);
 // Only a recognised FAQ topic is answered; case-specific questions must go to a human.
 const roleQuestions={
 ru:["как стать помощником","как мне стать помощником","как стать исполнителем","как мне стать исполнителем","как начать зарабатывать на apukaveri","как стать помощником и начать зарабатывать на apukaveri","как мне стать помощником и начать зарабатывать на apukaveri","как стать помощником на apukaveri","как мне стать исполнителем на apukaveri","можно ли работать без y tunnus","можно ли получать деньги без фирмы","можно ли работать без ип","я иногда помогаю соседям по хозяйству могу ли я получать за это деньги если у меня нет своей фирмы","как заполнить анкету исполнителя","нужен ли y tunnus для работы","можно ли работать без своей фирмы"],
 fi:["miten ryhdyn auttajaksi","miten pääsen auttajaksi","miten voin ryhtyä auttajaksi","miten voin ansaita rahaa apukaverissa","miten ryhdyn auttajaksi ja alan ansaita apukaverissa","voinko auttaa ilman y tunnusta","voinko saada palkkaa ilman yritystä","tarvitsenko y tunnuksen","miten täytän auttajan esittelyn"],
 en:["how do i become a helper","how can i become a helper","how to become a helper","how can i become a helper and start earning on apukaveri","how do i become a helper and start earning on apukaveri","how can i earn money on apukaveri","can i work without a business id","can i get paid without a business","do i need a business id","how do i complete my helper profile"]
 }[locale];
 const paymentQuestions={ru:["можно ли заработать реальные деньги","когда будут реальные выплаты","реальные ли деньги на сайте","как вывести деньги","можно ли вывести деньги"],fi:["voinko nostaa rahaa","ovatko rahat oikeita","milloin oikeat maksut alkavat"],en:["can i withdraw money","is the money real","can i earn real money","when will real payouts start"]}[locale];
 const chosen=topic||w.topics.find(t=>[t[0],...t[2]].some(k=>norm(k)===normalized))||(roleQuestions.some(k=>norm(k)===normalized)?w.topics[2]:paymentQuestions.some(k=>norm(k)===normalized)?w.topics[3]:null);
 const text=chosen?chosen[1]:aiFailed?aiWords.limit:w.unknown,p=bubble("");const letters=Array.from(text);
 busy=true;update();topics.querySelectorAll("button").forEach(b=>b.disabled=true);status.textContent=w.typing;
 const done=()=>{p.textContent=text;busy=false;status.textContent="";topics.querySelectorAll("button").forEach(b=>b.disabled=false);update();chat.scrollTop=chat.scrollHeight;if(!chosen){const question=last,b=n("button",w.human);b.type="button";b.className="jessica-human";b.onclick=()=>{last=question;contact();};chat.append(b);
 if(cfg.ready&&!fromAI){const ask=n("button",aiWords.try);ask.type="button";ask.className="jessica-human";ask.onclick=async()=>{if(busy||!confirm(aiWords.consent))return;ask.remove();b.remove();busy=true;update();status.textContent=w.typing;let data;try{data=await api("jessica",{text:question,locale,consent:true});}catch{}if(!root.isConnected)return;busy=false;status.textContent="";update();answer(question,data?.status==="ok"?w.topics[data.topic]:null,true,!["ok","human"].includes(data?.status));};chat.append(ask);}
 chat.scrollTop=chat.scrollHeight;}};
 if(!cfg.typing||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches){done();return;}
 // Same bounded character-by-character approach as the Velar Dream assistant.
 let i=0;const speed=Math.min(cfg.speed,Math.max(8,Math.floor(3500/letters.length)));
 const step=()=>{if(!root.isConnected)return;p.textContent=letters.slice(0,++i).join("");chat.scrollTop=chat.scrollHeight;if(i>=letters.length)done();else timer=setTimeout(step,speed);};timer=setTimeout(step,100);
 };
 for(const t of w.topics){const b=n("button",t[0]);b.type="button";b.onclick=()=>answer(t[0],t);topics.append(b);}
 form.onsubmit=e=>{e.preventDefault();answer(input.value);};form.append(input,send);
 root.append(head,chat,topics,status,form,counter,n("small",w.hint),human);return root;
}
function makeFeedbackPage(){
 const w=feedbackWords[locale],n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const root=n("article");root.id="siteFeedback";const type=n("select"),message=n("textarea"),send=n("button",w.send),list=n("div"),refresh=n("button",w.refresh);
 list.id="siteFeedbackList";type.setAttribute("aria-label",w.type);for(const k of ["bug","idea","question","other"])type.add(new Option(w[k],k));message.id="siteFeedbackMessage";message.rows=4;message.maxLength=textLimit("support");message.placeholder=w.message;message.setAttribute("aria-label",w.message);message.style.width="100%";send.type=refresh.type="button";send.disabled=true;
 message.oninput=()=>send.disabled=message.value.trim().length<3;
 send.onclick=async()=>{send.disabled=true;try{await api("site-feedback",{action:"create",type:type.value,text:message.value.trim()});message.value="";message.dispatchEvent(new Event("input"));noticeToast(w.sent);await refreshSiteFeedback(true);}catch{noticeToast(w.error,{error:true});}finally{send.disabled=message.value.trim().length<3;}};
 refresh.onclick=()=>refreshSiteFeedback(true).catch(()=>noticeToast(w.error,{error:true}));
 root.append(n("p",w.hint),type,message,send,n("h2",w.history),refresh,list);characterCounter(message,"support",locale);return root;
}
async function refreshSiteFeedback(force=false){
 const list=el("siteFeedbackList");if(!list||!me?.pilot_role||offlineMode||feedbackBusy)return;
 const account=me.id;if(feedbackAccount!==account){feedbackAccount=account;feedbackSeen=null;feedbackSnapshot="";}
 feedbackBusy=true;
 try{
  const items=await api("site-feedback");if(me?.id!==account||list!==el("siteFeedbackList"))return;
  const w=feedbackWords[locale],latest=Math.max(0,...items.flatMap(t=>t.messages.filter(m=>m.kind==="site_feedback_admin").map(m=>m.id)));
  if(feedbackSeen!==null&&latest>feedbackSeen)noticeToast(w.notice,{dest:"support"});feedbackSeen=latest;
  const snapshot=JSON.stringify([locale,items]);if(!force&&(snapshot===feedbackSnapshot&&list.childElementCount||[...list.querySelectorAll("textarea")].some(x=>x.value.trim())))return;
  feedbackSnapshot=snapshot;list.replaceChildren();
  const n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
  if(!items.length){list.append(n("p",w.empty));return;}
  for(const t of items){
   const card=n("article"),title=n("strong","#"+t.id+" · "+w[t.type]+" · "+w[t.status]);card.className="support-card";const history=n("div");history.className="messenger-history";history.append(messengerBubble({text:t.text,own:true,stamp:t.stamp*1000,locale}));card.append(title,history);
   for(const m of t.messages)if(m.kind!=="site_feedback_closed")history.append(messengerBubble({text:m.text,own:m.kind!=="site_feedback_admin",stamp:m.stamp*1000,locale,sender:m.kind==="site_feedback_admin"?w.admin:undefined}));
   if(t.status!=="closed"){const reply=n("textarea"),send=n("button",w.reply);reply.rows=2;reply.maxLength=textLimit("support");reply.placeholder=w.message;reply.style.width="100%";send.type="button";send.disabled=true;reply.oninput=()=>send.disabled=reply.value.trim().length<3;send.onclick=async()=>{send.disabled=true;try{await api("site-feedback",{action:"reply",id:t.id,text:reply.value.trim()});reply.value="";await refreshSiteFeedback(true);}catch{noticeToast(w.error,{error:true});}finally{send.disabled=reply.value.trim().length<3;}};const composer=n("div");composer.className="messenger-compose";composer.append(reply,messengerSend(send,w.reply));card.append(composer);const count=characterCounter(reply,"support",locale);if(count)card.append(count);}
   card.style.overflowWrap="anywhere";list.append(card);
  }
 }finally{feedbackBusy=false;}
}
const directoryWords={
 ru:{title:"Найти исполнителя",hint:"Просмотр анкет без создания заказа",name:"Имя исполнителя",city:"Город",all:"Все услуги",fav:"Только избранные",search:"Найти",more:"Показать ещё",empty:"Подходящих анкет нет.",available:"Принимает заявки",unavailable:"Пока не принимает заявки",free:"Бесплатно",paid:"Платно",new:"Создать заказ для исполнителя",offer:"Предложить существующий заказ",choose:"Выберите заявку",none:"Нет подходящих открытых заявок.",confirm:"Предложить эту заявку выбранному исполнителю? Она станет адресной; сумма и время не изменятся.",sent:"Предложение отправлено",error:"Не удалось выполнить действие. Проверьте доступность и состояние заказа.",back:"Все исполнители",saved:"В избранном",add:"В избранное",selectService:"Выберите услугу и тип помощи в форме",view:"Посмотреть анкету"},
 fi:{title:"Etsi auttaja",hint:"Tutustu auttajiin ilman tilauksen luomista.",name:"Auttajan nimi",city:"Kaupunki",all:"Kaikki palvelut",fav:"Vain suosikit",search:"Hae",more:"Näytä lisää",empty:"Sopivia profiileja ei ole.",available:"Ottaa tilauksia",unavailable:"Ei ota nyt tilauksia",free:"Maksuton",paid:"Maksullinen",new:"Luo tilaus auttajalle",offer:"Tarjoa olemassa olevaa tilausta",choose:"Valitse pyyntö",none:"Ei sopivia avoimia pyyntöjä.",confirm:"Tarjotaanko tilaus valitulle auttajalle? Summa ja aika säilyvät.",sent:"Tarjous lähetetty",error:"Toiminto epäonnistui. Tarkista saatavuus ja tilauksen tila.",back:"Kaikki auttajat",saved:"Suosikeissa",add:"Lisää suosikkeihin",selectService:"Valitse palvelu ja avun tyyppi lomakkeella",view:"Katso esittely"},
 en:{title:"Find a helper",hint:"Browse profiles without creating an order.",name:"Helper name",city:"City",all:"All services",fav:"Favourites only",search:"Search",more:"Show more",empty:"No matching profiles.",available:"Accepting requests",unavailable:"Not accepting requests now",free:"Free",paid:"Paid",new:"Create an order for this helper",offer:"Offer an existing order",choose:"Choose a request",none:"No matching open requests.",confirm:"Offer this request to the selected helper? It will become targeted; price and time stay the same.",sent:"Offer sent",error:"Action failed. Check availability and order status.",back:"All helpers",saved:"In favourites",add:"Add to favourites",selectService:"Select the service and help type in the form",view:"View profile"}
};
const directoryCompactWords={
 ru:{sort:"Сортировка",recommended:"Рекомендуемые",rating:"Высокий рейтинг",reviews:"Больше оценок",name:"По имени",available:"Сначала доступные",unrated:"Новый исполнитель",score:"Рейтинг",count:"Оценок",profile:"Анкета исполнителя",full:"Открыть полную анкету",languages:"Языки",service:"Выберите услугу",mode:"Тип помощи"},
 fi:{sort:"Järjestys",recommended:"Suositellut",rating:"Paras arvosana",reviews:"Eniten arvioita",name:"Nimen mukaan",available:"Saatavilla ensin",unrated:"Uusi auttaja",score:"Arvosana",count:"Arvioita",profile:"Auttajan profiili",full:"Avaa koko profiili",languages:"Kielet",service:"Valitse palvelu",mode:"Avun tyyppi"},
 en:{sort:"Sort by",recommended:"Recommended",rating:"Highest rating",reviews:"Most ratings",name:"By name",available:"Available first",unrated:"New helper",score:"Rating",count:"Ratings",profile:"Helper profile",full:"Open full profile",languages:"Languages",service:"Choose a service",mode:"Help type"}
};
let directoryId=null,directoryOrder=null,directoryOffset=0,directorySeq=0,directoryTarget=null,directoryProfileId=null,directoryProfileSeq=0;
function makeHelperDirectory(){
 const w=directoryWords[locale],root=document.createElement("article");root.id="helperDirectory";
 const n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const filters=n("form");filters.className="directory-filters";
 const name=n("input"),city=n("input"),category=n("select"),fav=n("input"),label=n("label"),submit=n("button",w.search),back=n("button",w.back),list=n("div");
 name.id="directoryName";name.placeholder=w.name;name.setAttribute("aria-label",w.name);city.id="directoryCity";city.placeholder=w.city;city.setAttribute("aria-label",w.city);category.id="directoryCategory";category.setAttribute("aria-label",w.all);category.add(new Option(w.all,"0"));for(const c of cats.filter(c=>!c.restricted))category.add(new Option(c[locale],String(c.id)));
 fav.id="directoryFavourite";fav.type="checkbox";label.append(fav,n("span",w.fav));submit.type="submit";back.type="button";back.hidden=true;back.id="directoryBack";back.onclick=()=>{directoryId=null;directoryOrder=null;loadHelperDirectory();};list.id="directoryList";list.className="directory-list";
 const sort=n("select"),sortLabel=n("label",directoryCompactWords[locale].sort);sort.id="directorySort";for(const k of ["recommended","rating","reviews","name","available"])sort.add(new Option(directoryCompactWords[locale][k],k));sortLabel.className="directory-sort-label";sortLabel.append(sort);sort.onchange=()=>{directoryId=null;loadHelperDirectory();};filters.append(name,city,category,sortLabel,label,submit);filters.onsubmit=e=>{e.preventDefault();directoryId=null;directoryOffset=0;loadHelperDirectory();};
 root.append(n("p",w.hint),back,filters,list);return root;
}
function paintDirectoryTarget(){
 const panel=el("repeatOrder"),modes=el("createOrderFields")?.querySelector(".booking-modes");
 if(!panel||!modes)return;
 const b=panel.querySelector("[data-send-repeat]");
 if(!directoryTarget){modes.hidden=false;b.textContent=repeatCopy[locale][2];return;}
 const h=directoryTarget,w=directoryWords[locale];repeatTarget=h.user;panel.hidden=false;modes.hidden=true;
 panel.querySelector("p").textContent=h.alias+" · "+w.selectService;
 b.textContent={ru:"Отправить этому исполнителю",fi:"Lähetä tälle auttajalle",en:"Send to this helper"}[locale];
 b.disabled=!h.services.some(s=>s.id===Number(el("orderCategory").value)&&(orderHelpMode==="free"?s.free:s.paid));
}
function openHelperDirectory(id=null,order=null){if(me?.pilot_role!=="customer")return;directoryId=id;directoryOrder=order;directoryOffset=0;navigateScreen("helpers");}
function directoryServiceIcons(services){
 const w=directoryWords[locale],n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const root=n("div"),row=n("div"),tip=n("div");root.className="directory-services";row.className="directory-service-icons";tip.className="directory-service-tip";tip.hidden=true;tip.setAttribute("role","status");
 let active=null,expanded=false;
 const close=()=>{if(active)active.setAttribute("aria-expanded","false");active=null;tip.hidden=true;tip.replaceChildren();};
 for(const service of services){
  const category=cats.find(c=>c.id===service.id),name=category?.[locale]||"#"+service.id,mode=[service.free?w.free:"",service.paid?w.paid:""].filter(Boolean).join(" / ");
  const b=n("button"),icon=n("span");b.type="button";b.className="directory-service-icon";b.setAttribute("aria-label",name+(mode?" · "+mode:""));b.setAttribute("aria-expanded","false");b.dataset.serviceId=String(service.id);icon.setAttribute("aria-hidden","true");if(service.id===13)icon.innerHTML=volunteerIcon;else icon.textContent=category?.icon||"🤝";b.append(icon);
  b.onclick=()=>{if(active===b){close();return;}close();active=b;b.setAttribute("aria-expanded","true");tip.replaceChildren(n("strong",name),n("small",mode));tip.hidden=false;};row.append(b);
 }
 const icons=[...row.children];
 if(icons.length>8){
  const more=n("button","+"+(icons.length-8));more.type="button";more.className="directory-service-more";more.setAttribute("aria-expanded","false");more.setAttribute("aria-label",w.more+" ("+(icons.length-8)+")");
  const paint=()=>{icons.forEach((b,i)=>b.hidden=!expanded&&i>=8);more.textContent=expanded?"−":"+"+(icons.length-8);more.setAttribute("aria-expanded",String(expanded));if(active?.hidden)close();};
  more.onclick=()=>{expanded=!expanded;paint();};row.append(more);paint();
 }
 root.addEventListener("keydown",e=>{if(e.key==="Escape"&&active){const b=active;close();b.focus();}});root.append(row,tip);return root;
}
function directoryRating(h){
 const w=directoryCompactWords[locale],row=document.createElement("span");row.className="directory-rating";
 if(!h.rating_count){row.textContent=w.unrated;return row;}
 const value=Math.max(0,Math.min(5,Number(h.rating)||0)),stars=document.createElement("span");stars.className="directory-stars";stars.setAttribute("aria-hidden","true");
 for(let i=0;i<5;i++){const star=document.createElement("span");star.className="directory-star";star.textContent="★";const fill=document.createElement("span");fill.textContent="★";fill.style.width=Math.max(0,Math.min(100,(value-i)*100))+"%";star.append(fill);stars.append(star);}
 const number=new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1}).format(value),score=document.createElement("span");score.textContent=number+" ("+h.rating_count+")";row.setAttribute("aria-label",w.score+" "+number+" / 5 · "+w.count+" "+h.rating_count);row.append(stars,score);return row;
}
function buildDirectoryCard(h,selected=null,requested=false,full=false){
 const w=directoryWords[locale],n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
   const card=n("section");card.className="directory-card";card.dataset.helperId=String(h.user);
   const head=n("div");head.className="directory-person";let open=null;if(!full){head.setAttribute("aria-expanded",String(!!requested));open=n("button");open.type="button";open.className="directory-person-open";open.setAttribute("aria-label",h.alias+" · "+w.view);open.setAttribute("aria-expanded",String(!!requested));}
   const avatar=n(hasAvatar(h.avatar)?"button":"span");avatar.className="directory-avatar";if(hasAvatar(h.avatar)){avatarPreviewButton(avatar,()=>h.avatar,()=>h.alias,()=>locale,()=>api('helpers/directory?id='+h.user+'&photo=1'));const canvas=n("canvas");canvas.width=canvas.height=48;displayThumbnail(canvas,h.avatar);avatar.append(canvas);}else{avatar.innerHTML=uiIcon("person");}
   const identity=n("span"),title=n("strong",h.alias),city=n("small",h.city);identity.className="directory-identity";city.className="directory-city";identity.append(title,city,directoryRating(h));
   head.append(avatar,identity);if(!full){const arrow=n("span","›");arrow.className="directory-chevron";arrow.setAttribute("aria-hidden","true");head.append(arrow,open);}
   const status=n("p",h.available?w.available:w.unavailable);status.className="directory-availability";
   const services=directoryServiceIcons(h.services);
   const cv=publicCv(h);cv.open=true;
   const actions=n("div");actions.className="directory-actions";const favourite=n("button",h.favourite?w.saved:w.add),create=n("button",w.new),offer=n("button",w.offer);for(const b of [favourite,create,offer])b.type="button";
   favourite.onclick=async()=>{favourite.disabled=true;try{await api("favourites",{helper:h.user,enabled:!h.favourite});h.favourite=!h.favourite;favourite.textContent=h.favourite?w.saved:w.add;}catch{noticeToast(w.error,{error:true});}finally{favourite.disabled=false;}};
   create.disabled=offer.disabled=!h.available;
   const pick=n("select");pick.className="directory-order-service";pick.setAttribute("aria-label",directoryCompactWords[locale].service);for(const service of h.services){const name=cats.find(c=>c.id===service.id)?.[locale]||"#"+service.id;for(const mode of ["free","paid"])if(service[mode])pick.add(new Option(name+" · "+w[mode],service.id+":"+mode));}
   create.onclick=()=>{if(!permitDraftDiscard())return;const [id,mode]=pick.value.split(":");const service=h.services.find(s=>s.id===Number(id)&&s[mode]);if(!service)return;openOrderDraft({city:h.city,category:service.id,labour:mode==="paid"?100:0,reimbursement:0,task_description:""},h.user);el("labour").value=mode==="paid"?"":"0";directoryTarget=h;paintDirectoryTarget();el("orderDescription").focus();};
   const choices=n("div");choices.className="directory-order-choices";choices.hidden=true;
   const send=async o=>{if(!confirm(w.confirm))return;offer.disabled=true;try{await api("orders/offer-helper",{id:o.id,helper:h.user,revision:o.revision});directoryOrder=null;noticeToast(w.sent,{dest:"orders"});navigateScreen("orders");await orders();}catch{noticeToast(w.error,{error:true});}finally{offer.disabled=!h.available;}};
   offer.onclick=async()=>{if(selected){await send(selected);return;}if(!choices.hidden){choices.hidden=true;return;}offer.disabled=true;try{const rows=await api("orders");const suitable=rows.filter(o=>o.customer===me.id&&!o.provider&&!o.candidate&&!o.cancelled&&!o.deleted_at&&o.start>Date.now()&&(!o.target||o.target_declined)&&o.city===h.city&&h.services.some(s=>s.id===o.category&&(o.labour||o.reimbursement?s.paid:s.free)));choices.replaceChildren(n("strong",w.choose));if(!suitable.length)choices.append(n("p",w.none));for(const o of suitable){const b=n("button","#"+o.id+" · "+(cats.find(c=>c.id===o.category)?.[locale]||o.category)+" · "+new Date(o.start).toLocaleString(locale,{timeZone:"Europe/Helsinki"}));b.type="button";b.onclick=()=>send(o);choices.append(b);}choices.hidden=false;}catch{noticeToast(w.error,{error:true});}finally{offer.disabled=false;}};
   const detail=n("div");detail.className="directory-person-details";detail.hidden=!full&&!requested;
   const cw=directoryCompactWords[locale],label=n("label",cw.service);label.className="directory-order-picker";label.append(pick);pick.disabled=!h.available;actions.append(favourite,create,offer);
   detail.append(status,services,cv,label,actions,choices);
   if(!full){const view=n("button",cw.full);view.type="button";view.className="directory-full-profile";view.onclick=()=>{directoryProfileId=h.user;navigateScreen("helper-profile");};detail.append(view);open.onclick=()=>{detail.hidden=!detail.hidden;head.setAttribute("aria-expanded",String(!detail.hidden));open.setAttribute("aria-expanded",String(!detail.hidden));};}
   card.append(head,detail);return card;
}
async function loadDirectoryProfile(){
 const root=el("directoryProfile"),id=directoryProfileId,account=me?.id,seq=++directoryProfileSeq;if(!root||me?.pilot_role!=="customer")return;
 const w=directoryWords[locale],back=document.createElement("button"),status=document.createElement("p");back.type="button";back.className="screen-back";back.textContent="‹ "+w.back;back.onclick=()=>navigateScreen("helpers");status.textContent=displayCopy[locale].load;root.replaceChildren(back,status);
 if(!Number.isSafeInteger(id)||id<1){status.textContent=w.empty;return;}
 try{const result=await api("helpers/directory?id="+id);if(seq!==directoryProfileSeq||me?.id!==account||root!==el("directoryProfile"))return;const h=result.helpers.find(h=>h.user===id);if(!h){status.textContent=w.empty;return;}status.replaceWith(buildDirectoryCard(h,directoryOrder,true,true));}catch{if(seq===directoryProfileSeq)status.textContent=w.error;}
}
async function loadHelperDirectory(append=false){
 const root=el("helperDirectory"),list=el("directoryList");if(!root||!list||me?.pilot_role!=="customer")return;
 const w=directoryWords[locale],seq=++directorySeq,account=me.id,n=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 if(!append){directoryOffset=0;list.replaceChildren(n("p",displayCopy[locale].load));}else list.querySelector(".directory-more")?.remove();
 const selected=directoryOrder,requested=directoryId;el("directoryBack").hidden=!requested&&!selected;
 const params=new URLSearchParams({offset:String(directoryOffset),sort:el("directorySort")?.value||"recommended"});
 if(requested)params.set("id",String(requested));else if(selected){params.set("city",selected.city);params.set("category",String(selected.category));}else{params.set("q",el("directoryName").value);params.set("city",el("directoryCity").value);params.set("category",el("directoryCategory").value);if(el("directoryFavourite").checked)params.set("favourite","1");}
 try{
  const result=await api("helpers/directory?"+params.toString());
  if(seq!==directorySeq||me?.id!==account||list!==el("directoryList"))return;
  if(!append)list.replaceChildren();if(!result.helpers.length&&!append)list.append(n("p",w.empty));
  for(const h of result.helpers){
   list.append(buildDirectoryCard(h,selected,!!requested));
  }
  directoryOffset+=result.helpers.length;if(directoryOffset<result.total){const more=n("button",w.more);more.type="button";more.className="directory-more";more.onclick=()=>loadHelperDirectory(true);list.append(more);}
 }catch{if(seq===directorySeq)list.replaceChildren(n("p",w.error));}
}
function organizeScreens(){
  const app=el("app"), nav=el("bottomNav"), wallet=el("walletPanel"), chat=el("chatCenter"), orders=el("customerOrders"), profile=el("providerProfile"), customerProfile=el("customerProfile");
  const historyPanel=el("orderHistory"), creation=el("createOrderFields"), push=el("enablePush"), offer=el("offerNotice");
  const walletDetails=wallet.querySelector(".wallet-details");
  const wrap=(key,title)=>{const section=document.createElement("section");section.dataset.appScreen=key;section.className="app-screen";section.hidden=true;const heading=document.createElement("h1");heading.className="screen-title";heading.textContent=title;section.append(heading);return section;};
  const n=navCopy[locale],w=screenCopy[locale];
  const pages=Object.fromEntries(screenKeys.map((key,i)=>[key,wrap(key,key==="create"?w.create:key==="calendar"?calendarTitle(locale):key==="support"?feedbackWords[locale].title:key==="helpers"?directoryWords[locale].title:key==="helper-profile"?directoryCompactWords[locale].profile:key==="contracts"?contractTitle[locale]:n[i])]));
  pages.home.innerHTML=homeMarkup();
  if(me.pilot_role==="customer"){if(pilotRole){const button=document.createElement("button");button.type="button";button.dataset.screenLink="helpers";button.className="home-primary role-directory-link";button.textContent=directoryWords[locale].title;pages.home.prepend(button);}pages.helpers.append(makeHelperDirectory());const profileRoot=document.createElement("div");profileRoot.id="directoryProfile";pages["helper-profile"].append(profileRoot);}
  if(me.pilot_role){if(pilotRole)pages.home.append(feedbackLink());pages.profile.append(feedbackLink(),translationPreference(locale,"user-"+me.id),earlyAccessInfo());pages.support.append(makeJessica(),makeFeedbackPage());if(!pilotRole){const link=document.createElement("button");link.type="button";link.dataset.screenLink="contracts";link.textContent=contractTitle[locale]+" ›";pages.profile.prepend(link);pages.contracts.append(contractsPanel({api,locale}));}}
  if(offer)pages.home.append(offer);
  const orderArticle=document.createElement("article");orderArticle.id="orderListPanel";
  const tabs=document.createElement("div");tabs.id="orderTabs";tabs.setAttribute("role","tablist");orderArticle.append(tabs);
  if(me.pilot_role!=="helper"){
    const create=document.createElement("button");create.type="button";create.className="home-primary";create.dataset.screenLink="create";create.textContent=w.create;pages.orders.append(create);
  }
  orderArticle.append(historyPanel);pages.orders.append(orderArticle);
  if(me.pilot_role!=="helper"){
    const back=document.createElement("button");back.type="button";back.className="screen-back";back.dataset.screenLink="orders";back.textContent="‹ "+w.back;
    creation.hidden=false;pages.create.append(back,creation);
  }else pages.create.append(creation);
  pages.chat.append(chat);
  const walletArticle=document.createElement("article");walletArticle.className="wallet-page";walletDetails.open=true;walletArticle.append(walletDetails);pages.balance.append(walletArticle);
  pages.profile.append(profile);
  if(me.pilot_role==="helper"){
    const navigation=document.createElement("div");navigation.className="calendar-step-navigation";navigation.innerHTML=helperSteps();
    const back=document.createElement("button");back.type="button";back.className="screen-back";back.id="calendarBack";back.textContent="‹ "+reviewStepCopy[locale].back;
    const calendar=document.createElement("article");calendar.id="availabilityCalendar";pages.calendar.append(back,navigation,calendar);
  }
  if(push)pages.profile.append(push);
  pages.profile.append(makeReleasePanel());
  const logout=el("accountLogout");if(logout)pages.profile.append(logout);
  const owner=el("accountOwnerLink");if(owner)pages.profile.append(owner);
  // Remove the original long layout while keeping existing form nodes and event listeners.
  app.replaceChildren(wallet,...screenKeys.map(key=>pages[key]),nav);
  calendarController=null;
  if(me.pilot_role==="helper")calendarController=mountCalendar(el("availabilityCalendar"),{
    locale,getAccount:()=>me,getBookings:()=>lastOrderRows,today:()=>helsinkiDate(Date.now()),resolve:resolveHelsinki,
    save:async(schedule,available)=>{
      const clean=formBaselines.services===formFingerprint("services");
      const r=await api("profile/availability",{schedule,available:Boolean(available),expectedSchedule:me.schedule||"{}",expectedAvailable:Boolean(me.available)});
      me.schedule=r.schedule;me.available=Number(r.available);draft=JSON.parse(r.schedule);
      const checkbox=el("available");if(checkbox)checkbox.checked=!!me.available;
      if(clean)markFormSaved("services");
    },onSaved:message=>{noticeToast(message,{dest:"calendar"});orders().catch(()=>{});}
  });
  updateReleasePanel();
  paintPhonePush();
  updateHomeCounts();
  navigateScreen(screenFromLocation(),{historyMode:"replace",resetScroll:false});
}
function navMarkup(){
  const words=navCopy[locale]||navCopy.fi;
  return '<nav id="bottomNav" aria-label="'+words[5]+'">'+Object.keys(navIcons).map((key,i)=>'<button type="button" data-nav="'+key+'"'+(key===activeNav?' aria-current="page"':'')+'><span class="nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+navIcons[key]+'</svg>'+(key==="chat"?'<span id="navChatBadge" class="nav-badge" hidden>0</span>':'')+'</span><span>'+words[i]+'</span></button>').join("")+'</nav>';
}
const chatUI=createOrderChat({api,getLocale:()=>locale,getUser:()=>me,getOwnAvatar:()=>pixels,getCategories:()=>cats,onViewHelper:id=>openHelperDirectory(id),resolveHelsinki,helsinkiDate,onChanged:()=>orders(),onNotice:(message,error=false)=>noticeToast(message,{error,dest:"chat"}),onList:observeChats,onUnread:count=>{chatUnread=count;updateHomeCounts();const badge=el("navChatBadge");if(badge){badge.hidden=!count;badge.textContent=count>99?"99+":String(count);}}});
const themeController = initTheme();
// Presentation only: one source for pilot notices. Never use these labels to authorize payments or real services.
const earlyAccessCopy={
 ru:{title:"Ранний доступ",short:"Закрытый доступ по приглашениям. Заявки и платежи условные.",notice:"Вы участвуете в закрытом раннем доступе Apukaveri. Все заявки, договоры и платежи служат для проверки приложения: не выполняйте реальные услуги по этим заявкам, не переводите деньги и не используйте настоящие персональные или платёжные данные. Страховое покрытие не подключено.",order:"Ранний доступ: заявка не создаёт реального заказа или обязанности платить.",feedback:"Нашли ошибку или есть предложение? Сообщите администрации."},
 fi:{title:"Ennakkokäyttö",short:"Suljettu käyttö kutsulla. Tilaukset ja maksut ovat simuloituja.",notice:"Osallistut Apukaverin suljettuun ennakkokäyttöön. Tilaukset, sopimukset ja maksut ovat sovelluksen kokeilua varten: älä suorita oikeita palveluja näiden tilausten perusteella, siirrä rahaa tai käytä oikeita henkilö- tai maksutietoja. Vakuutusturvaa ei ole kytketty.",order:"Ennakkokäyttö: pyyntö ei luo oikeaa toimeksiantoa eikä maksuvelvollisuutta.",feedback:"Löysitkö virheen tai onko sinulla ehdotus? Ota yhteyttä ylläpitoon."},
 en:{title:"Early access",short:"Private access by invitation. Requests and payments are simulated.",notice:"You are participating in Apukaveri private early access. Requests, agreements and payments are for evaluating the application: do not perform real services for these requests, transfer money or use real personal or payment details. Insurance coverage is not connected.",order:"Early access: a request does not create a real booking or payment obligation.",feedback:"Found an error or have a suggestion? Contact the administration."}
};
function earlyAccessInfo(){
 const w=earlyAccessCopy[locale],section=document.createElement("details");section.id="earlyAccessInfo";section.className="entry-legal";const title=document.createElement("summary");title.textContent=w.title;const p=document.createElement("p");p.textContent=w.notice;const q=document.createElement("p");q.textContent=w.feedback;section.append(title,p,q);return section;
}
const entryCopy={
ru:{headline:"Помощь ближе, чем кажется",intro:"Найдите помощника или предложите свою помощь.",customer:"Мне нужна помощь",helper:"Я готов помочь",customerHint:"Заказывайте услуги и находите исполнителей.",helperHint:"Находите задания и предлагайте свои услуги.",customerLogin:"Вход заказчика",helperLogin:"Вход исполнителя",back:"Назад к выбору роли",switch:"Перейти в другой кабинет",switchHint:"Для перехода войдите в другой аккаунт. Текущая сессия будет завершена.",invite:"Войдите в личный кабинет. Регистрация по приглашению.",wrong:"Не удалось войти. Проверьте email, пароль и выбранную роль.",documents:"Условия участия и конфиденциальность",tag:"Одна платформа. Две возможности."},
fi:{headline:"Apu on lähempänä kuin luulet",intro:"Löydä auttaja tai tarjoa omaa apuasi.",customer:"Tarvitsen apua",helper:"Haluan auttaa",customerHint:"Tilaa palveluja ja löydä tekijöitä.",helperHint:"Löydä tehtäviä ja tarjoa palvelujasi.",customerLogin:"Tilaajan kirjautuminen",helperLogin:"Auttajan kirjautuminen",back:"Takaisin roolin valintaan",switch:"Vaihda toiseen näkymään",switchHint:"Kirjaudu toiselle tilille. Nykyinen istunto päättyy.",invite:"Kirjaudu omalle tilillesi. Rekisteröityminen kutsulla.",wrong:"Kirjautuminen epäonnistui. Tarkista sähköposti, salasana ja rooli.",documents:"Osallistumisehdot ja tietosuoja",tag:"Yksi alusta. Kaksi mahdollisuutta."},
en:{headline:"Help is closer than you think",intro:"Find a helper or offer your own help.",customer:"I need help",helper:"I can help",customerHint:"Request services and find helpers.",helperHint:"Find tasks and offer your services.",customerLogin:"Customer sign-in",helperLogin:"Helper sign-in",back:"Back to role selection",switch:"Switch to the other workspace",switchHint:"Sign in to the other account. Your current session will end.",invite:"Sign in to your account. Registration by invitation.",wrong:"Sign-in failed. Check your email, password and selected role.",documents:"Participation terms and privacy",tag:"One platform. Two possibilities."}
};
const entryExplain={
 ru:{title:"Как это работает?",intro:"Один человек — один или два кабинета по желанию.",identity:"Один человек",future:"Один личный логин и пароль",customer:"Кабинет заказчика",helper:"Кабинет исполнителя",customerList:["Создать заявку","Найти помощника","Мои заказы","Сообщения","Оплата","Профиль"],helperList:["Новые заявки","Рабочий график","Мои задания","Сообщения","Заработок","Моя анкета"],optional:"Вы можете пользоваться только кабинетом заказчика или только кабинетом исполнителя. Второй кабинет необязателен.",protect:"Связанные кабинеты одного человека не получают предложения по его собственным заявкам и не могут принять их.",testTitle:"Ранний доступ",test:"Вход по существующему личному логину. Регистрация пока закрыта. Второй кабинет можно подключить по желанию.",switchNote:"Переключайтесь между кабинетами без повторного ввода пароля."},
 fi:{title:"Miten tämä toimii?",intro:"Yksi henkilö – yksi tai kaksi näkymää tarpeen mukaan.",identity:"Yksi henkilö",future:"Yksi henkilökohtainen tunnus ja salasana",customer:"Tilaajan näkymä",helper:"Auttajan näkymä",customerList:["Luo pyyntö","Etsi auttaja","Omat tilaukset","Viestit","Maksut","Profiili"],helperList:["Uudet pyynnöt","Työaikataulu","Omat tehtävät","Viestit","Ansiot","Oma profiili"],optional:"Voit käyttää vain tilaajan tai vain auttajan näkymää. Toinen näkymä on vapaaehtoinen.",protect:"Saman henkilön yhdistetyt tilit eivät saa tarjouksia omista pyynnöistään eivätkä voi hyväksyä niitä.",testTitle:"Ennakkokäyttö",test:"Kirjaudu omalla testitunnuksella. Rekisteröinti on suljettu. Toinen näkymä on vapaaehtoinen.",switchNote:"Vaihda näkymää ilman uutta kirjautumista."},
 en:{title:"How does it work?",intro:"One person — one or two workspaces, as needed.",identity:"One person",future:"One personal login and password",customer:"Customer workspace",helper:"Helper workspace",customerList:["Create request","Find a helper","My orders","Messages","Payments","Profile"],helperList:["New requests","Work schedule","My tasks","Messages","Earnings","My profile"],optional:"You can use only the customer or only the helper workspace. The second workspace is optional.",protect:"Linked accounts belonging to one person do not receive or accept offers for their own requests.",testTitle:"Early access",test:"Sign in with your existing personal test login. Registration is closed. The second workspace is optional.",switchNote:"Switch workspaces without signing in again."}
};
function entryExplanation(){
 const w=entryExplain[locale];
 const roleBox=role=>'<div class="entry-role-box '+role+'">'+uiIcon(role==="customer"?"taskList":"helpingHand")+'<strong>'+w[role]+'</strong><ul>'+w[role+"List"].map(v=>'<li>'+v+'</li>').join("")+'</ul></div>';
 return '<details class="entry-explain" id="entryHow"><summary><span class="entry-info-icon" aria-hidden="true">ⓘ</span><span><strong>'+w.title+'</strong><small>'+w.intro+'</small></span></summary><div class="entry-explain-body"><div class="entry-identity">'+uiIcon("person")+'<strong>'+w.identity+'</strong><small>'+w.future+'</small></div><svg class="entry-branch" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true"><path d="M150 0 V16 H75 V33 M150 16 H225 V33 M69 27 L75 33 L81 27 M219 27 L225 33 L231 27" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><div class="entry-role-grid">'+roleBox("customer")+roleBox("helper")+'</div><p>'+w.optional+'</p><p>'+w.protect+'</p><p>'+w.switchNote+'</p></div></details><aside class="entry-test"><strong>'+w.testTitle+'</strong><p>'+inviteWords[locale].test+'</p></aside>';
}
let entryRole=null;
let registrationInvite=/^#invite=([a-f0-9-]{36})$/.exec(location.hash)?.[1]||null;
const inviteWords={
 ru:{title:"Регистрация по приглашению",intro:"Создайте личный кабинет по приглашению. Используйте вымышленные данные — настоящий email не требуется.",login:"Логин (3–24 латинские буквы или цифры)",password:"Пароль (от 12 символов)",repeat:"Повторите пароль",submit:"Создать аккаунт",bad:"Проверьте логин, пароль и согласие с условиями.",mismatch:"Пароли не совпадают.",invalid:"Приглашение недействительно, истекло или уже использовано. Запросите новое у владельца.",taken:"Этот логин уже занят. Выберите другой.",error:"Не удалось зарегистрироваться. Попробуйте снова или обратитесь к владельцу.",signed:"Аккаунт создан. Входите с выбранным логином и паролем.",entry:"Логин или email",test:earlyAccessCopy.ru.short},
 fi:{title:"Rekisteröityminen kutsulla",intro:"Luo oma tili kutsulla. Käytä keksittyjä tietoja; oikeaa sähköpostiosoitetta ei tarvita.",login:"Tunnus (3–24 latinalaista kirjainta tai numeroa)",password:"Salasana (vähintään 12 merkkiä)",repeat:"Toista salasana",submit:"Luo tili",bad:"Tarkista tunnus, salasana ja ehtojen hyväksyntä.",mismatch:"Salasanat eivät täsmää.",invalid:"Kutsu on virheellinen, vanhentunut tai käytetty. Pyydä uusi omistajalta.",taken:"Tunnus on jo käytössä. Valitse toinen.",error:"Rekisteröinti epäonnistui. Yritä uudelleen tai ota yhteys omistajaan.",signed:"Tili luotu. Kirjaudu valitsemallasi tunnuksella ja salasanalla.",entry:"Tunnus tai sähköposti",test:earlyAccessCopy.fi.short},
 en:{title:"Register by invitation",intro:"Create your account by invitation. Use invented details; a real email is not required.",login:"Username (3–24 Latin letters or digits)",password:"Password (at least 12 characters)",repeat:"Repeat password",submit:"Create account",bad:"Check the username, password and acceptance of terms.",mismatch:"Passwords do not match.",invalid:"Invitation is invalid, expired or used. Ask the owner for another.",taken:"Username is taken. Choose another.",error:"Registration failed. Try again or contact the owner.",signed:"Account created. Sign in with your chosen username and password.",entry:"Username or email",test:earlyAccessCopy.en.short}
};
function inviteRegistrationMarkup(){
 const w=inviteWords[locale],c=entryCopy[locale];
 return '<button type="button" class="entry-back" data-entry-role="back">‹ '+c.back+'</button><article class="entry-login '+entryRole+'"><h1>'+w.title+'</h1><p>'+w.intro+'</p><p class="pilot-policy-note" data-early-access-notice>'+earlyAccessCopy[locale].notice+'</p><strong>'+c[entryRole]+'</strong><label>'+w.login+'<input id="inviteLogin" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="24" pattern="[a-zA-Z0-9]{3,24}" required></label><label>'+w.password+'<input id="invitePassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label><label>'+w.repeat+'<input id="inviteRepeat" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>'+registrationTerms()+'<button type="button" id="registerInvite" class="entry-submit">'+w.submit+'</button></article>';
}
function entryMarkup(){
 const c=entryCopy[locale],docs=registrationCopy[locale];
 if(registrationInvite&&entryRole)return inviteRegistrationMarkup();
 const legal='<details class="entry-legal"><summary>'+c.documents+'</summary><h3>'+docs.termsTitle+' · '+termsVersion+'</h3><ul>'+docs.terms.map(x=>'<li>'+x+'</li>').join('')+'</ul><h3>'+docs.privacyTitle+' · '+privacyVersion+'</h3><p>'+docs.privacy+'</p></details>';
 if(!entryRole)return '<section class="entry-welcome"><h1>'+c.headline+'</h1><p>'+c.intro+'</p></section><div class="entry-choices">'+["customer","helper"].map(role=>'<button type="button" class="entry-choice '+role+'" data-entry-role="'+role+'">'+uiIcon(role==="customer"?"taskList":"helpingHand")+'<span><strong>'+c[role]+'</strong><small>'+c[role+"Hint"]+'</small></span><span aria-hidden="true" class="entry-chevron">›</span></button>').join('')+'</div>'+entryExplanation()+'<p class="entry-tag">'+c.tag+'</p>'+legal;
 return '<button type="button" class="entry-back" data-entry-role="back">‹ '+c.back+'</button><article class="entry-login '+entryRole+'"><div class="entry-login-heading">'+uiIcon(entryRole==="customer"?"taskList":"helpingHand")+'<h1>'+c[entryRole+"Login"]+'</h1></div><p>'+c.invite+'</p><p class="pilot-policy-note">'+earlyAccessCopy[locale].short+'</p>'+'<label>'+inviteWords[locale].entry+'<input id="email" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>'+field(4,'<input id="pwd" type="password" required autocomplete="current-password">')+'<label class="entry-remember"><input id="remember" type="checkbox" checked><span>'+t(5)+'</span></label><button type="button" data-action="7" class="entry-submit">'+t(7)+'</button></article>'+legal;
}
function render() {
  const stepAccount=me?.pilot_role==="helper"?me.id:null;
  if(stepAccount!==helperStepAccount){selectedHelperStep="helperCv";helperStepAccount=stepAccount;}
  if(!me)configureTranslation();
  resetNotificationState(me?.id??null);
  repeatTarget = null;directoryTarget=null;
  if(!me){directoryId=null;directoryOrder=null;directorySeq++;}
  document.documentElement.lang = locale;
  themeController.translate(locale);
  el("lang").value = locale;
  renderBrandMenu();
  showCurrentRole();
  setOffline(offlineMode);
  closeCompactMenus();
  renderCompactSettings();
  const pilot = location.protocol === "https:";
  const ownerLink = '<a href="/admin">' + pilotCopy[locale][1] + '</a>';
  const w = workflow[locale];
  let html = "<h1>" + (me?.pilot_role ? w[Number(me.pilot_role === "helper")] : t(0)) + "</h1>";
  if (!pilot) html += '<a href="/">' + t(27) + "</a> ";
  if (me?.owner) html += '<div id="accountOwnerLink">'+ownerLink+'</div>';
  const [findHelp, offerHelp, orderMunicipality] = roleCopy[locale];
  if (me) html += walletPanel()+'<article id="chatCenter"></article>';
  // Signed-in navigation is rendered as separate screens below.
  if (me?.pilot_role) html += '<p id="offerNotice" role="status" hidden></p><button type="button" id="enablePush">' + pushCopy[locale][0] + '</button>';
  if (!me && pilotRole) {
    const title = pilotRegistration[locale][pilotRole === "helper" ? 1 : 0];
    html += '<article><h2>' + title + '</h2>' + registrationTerms() +
      '<button data-action="6">' + title + '</button></article>';
  } else if (!me && pilot) html=entryMarkup();
  else if (!me)
    html +=
      "<article><h2>" +
      t(1) +
      "</h2><p>" +
      (pilot ? pilotCopy[locale][0] : t(2)) +
      "</p>" +
      field(3, '<input id="email" value="demo-1@example.invalid">') +
      field(4, '<input id="pwd" type="password" autocomplete="off">') +
      field(5, '<input id="remember" type="checkbox" checked>') +
      (pilot ? "" : registrationTerms()) +
      '<div class="actions">' +
      (pilot
        ? button(7)
        : button(6) + button(7) + "</div>" + field(8, '<input id="code">') +
          '<div class="actions">' + button(9) + button(10) + button(11)) +
      "</div></article>";
  else
    html += '<article id="providerProfile"><h2>'+personalCopy[locale].title+
      '</h2><div class="helper-card-header"><button type="button" id="ownAvatarPreview" class="own-avatar-preview"><canvas width="48" height="48" id="avatar"></canvas></button><div><strong id="cardAlias"></strong><p id="cardDetails"></p><span id="cardRole" class="current-role"></span></div></div>'+
      '<button type="button" id="editPersonal" class="profile-edit-button" aria-expanded="false" aria-controls="personalFields">✎ '+personalCopy[locale].edit+'</button>'+
      '<div id="personalFields" hidden><p class="profile-test-hint">'+personalCopy[locale].hint+'</p>'+
      '<label>'+personalCopy[locale].name+'<input id="profileAlias" required minlength="2" maxlength="40" autocomplete="off"></label>'+
      '<label><span id="municipalityLabel"></span><select id="municipality" required></select></label>' +
      field(
        13,
        '<select id="city" required></select>',
      ) +
      '<fieldset><legend>' + {fi:"Puhutut kielet",ru:"Языки общения",en:"Spoken languages"}[locale] +
      '</legend><div id="spokenLanguages" class="actions"></div></fieldset>' +
      '<button type="button" id="savePersonal" class="profile-edit-button">'+personalCopy[locale].save+'</button>'+
      field(51,'<input id="photo" type="file" accept="image/png,image/jpeg,image/webp">')+button(52)+'</div>'+
      '<div id="helperSettings"'+(me.pilot_role==="customer"?" hidden":"")+'><hr><h2>'+personalCopy[locale].services+'</h2>'+(me.pilot_role==="helper"?helperSteps()+'<div class="helper-dashboard"><div class="helper-main">'+cvMarkup()+businessMarkup()+'</div><div class="helper-side">':"")+
      '<fieldset class="service-fieldset" id="serviceFieldset"><legend>'+panelCopy[locale].categories+'</legend><p class="service-hint">'+panelCopy[locale].access+'</p><p class="service-hint">'+servicesCopy[locale].hint+'</p><div id="serviceChoices" class="service-choices"></div><div id="profileSpecialties"></div><p id="serviceCount" aria-live="polite"></p><button id="saveServices" data-action="16" type="button">'+servicesCopy[locale].save+'</button><p id="serviceNotice" role="status"></p></fieldset>' +
      (me.pilot_role==="helper"?'<section class="helper-cv" id="helperReview"><h3>'+panelCopy[locale].review+'</h3><p>'+panelCopy[locale].reviewHint+'</p><p class="pilot-policy-note">'+panelCopy[locale].draft+'</p>':"")+(me.pilot_role==="helper"?'<button type="button" data-screen-link="calendar">'+calendarTitle(locale)+' ›</button>':"")+'<div '+(me.pilot_role==="helper"?"hidden":"")+'>'+field(15, '<input id="available" type="checkbox">') +
      "<details><summary>" +
      t(53) +
      '</summary><select id="day"></select><input type="date" id="date"><div class="actions"><input type="time" id="begin" value="09:00"><input type="time" id="end" value="17:00">' +
      button(54) +
      button(55) +
      button(56) +
      '</div><p id="intervals"></p></details>' +
      button(16) + '</div>' + (me.pilot_role==="helper"?"</section></div></div>":"")+
      '</div></article><article id="customerOrders"><h2>' +
      (me.pilot_role === "helper" ? w[3] : w[2]) +
      '</h2><div id="createOrderFields"'  + (me.pilot_role === 'helper' ? ' hidden' : '') + '>'+catalogueMarkup()+'<p class="pilot-policy-note" data-early-access-order>'+earlyAccessCopy[locale].order+'</p><p>' + w[9] + '</p><label><span id="orderMunicipalityLabel">' + orderMunicipality + '</span><select id="orderMunicipality" required></select></label>' +
      field(13, '<select id="orderCity" required></select>') +
      '<div id="orderSpecialty" hidden></div>' +
      '<label class="task-description-field"><strong>'+taskCopy[locale].title+'</strong><textarea id="orderDescription" required minlength="10" maxlength="2000" rows="4" aria-describedby="orderDescriptionHint" placeholder="'+taskCopy[locale].placeholder+'"></textarea><small id="orderDescriptionHint">'+taskCopy[locale].hint+'</small></label>' +
      '<p id="volunteerPriceNote" class="pilot-policy-note" hidden>'+panelCopy[locale].volunteerDesc+'</p><label><strong>' + priceLabels[locale][0] + '</strong><input id="labour" inputmode="decimal" required placeholder="25"></label>' +
      '<p>Europe/Helsinki</p><div class="actions create-order-time">' +
      field(58, '<input type="date" id="orderDate">') +
      field(59, '<input type="time" id="orderStart" value="12:00">') +
      field(60, '<input type="time" id="orderEnd" value="13:00">') +
      "</div>" +
      '<details><summary>' + w[5] + '</summary>' +
      '<label>' + priceLabels[locale][1] + '<input id="expenses" inputmode="decimal" placeholder="0"></label>' +
      field(
        47,
        '<select id="model"><option value="online">' +
          t(48) +
          '</option><option value="split">' +
          t(49) +
          '</option><option value="cash">' +
          t(50) +
          "</option></select>",
      ) +
      '<input id="audience" type="hidden" value="all">' +
      field(61, '<input id="fold" type="checkbox">') +
      '</details><div id="repeatOrder" hidden><p role="status"></p><div class="actions">' +
      '<button data-send-repeat="1">' + repeatCopy[locale][2] + '</button>' +
      '<button data-search-alternatives="1">' + repeatCopy[locale][3] + '</button></div></div>' +
      '<div class="booking-modes"><div>'+uiIcon("person")+'<strong>' + {fi:"Valitse auttaja",en:"Choose a helper",ru:"Выбрать исполнителя"}[locale] +
      '</strong><p>' + {fi:"Pyyntö lähetetään vain valitsemallesi auttajalle.",en:"Only the chosen helper receives your request.",ru:"Заявка поступит только выбранному исполнителю."}[locale] +
      '</p><button data-action="31">'+displayCopy[locale].find+'</button></div><div>'+uiIcon("people")+'<strong>' + {fi:"Avoin pyyntö",en:"Open request",ru:"Открытая заявка"}[locale] +
      '</strong><p>' + {fi:"Kaikki sopivat auttajat saavat pyynnön. Hyväksyt ensimmäisen vastaajan.",en:"All matching helpers receive it. You approve the first responder.",ru:"Все подходящие исполнители получат предложение. Вы одобряете первого откликнувшегося."}[locale] +
      '</p><button data-action="18">' + displayCopy[locale].broadcast + '</button></div></div><div id="matches" aria-live="polite"></div></div>' +
      '<div id="orderHistory">' + (me.pilot_role === "helper" ? "" : "<h2>" + w[4] + "</h2>") +
      '<p id="sentNotice" role="status" hidden></p><div class="actions">' + button(19) +
      '<span id="unread" role="status" aria-live="polite" aria-atomic="true"></span></div><ul id="orders"></ul></div></article>' +
      '<div id="accountLogout">'+(me.pilot_role&&!pilotRole?'<button type="button" class="entry-switch" data-switch-role="'+(me.pilot_role==="customer"?"helper":"customer")+'">'+entryCopy[locale].switch+' · '+entryCopy[locale][(me.pilot_role==="customer"?"helper":"customer")+"Login"]+'</button>':'')+(pilotRole ? '<a href="/cdn-cgi/access/logout">' + t(21) + "</a>" : button(21))+'</div>';
  // Both roles use the shared personal profile editor.
  if(me)html+=navMarkup();
  document.body.classList.toggle("has-bottom-nav",!!me);
  el("app").innerHTML = html;
  if(me){el("profileAlias").value=me.alias||("Demo "+me.id);for(const k of cvFields){const field=el("cv-"+k);if(field)field.value=me["helper_"+k]||"";}if(el("businessId")){el("businessId").value=me.business?.business_id==="0000000-0"?"":me.business?.business_id||"";el("businessName").value=me.business?.business_id==="0000000-0"?"":me.business?.business_name||"";for(const field of [el("businessId"),el("businessName")])field.addEventListener("input",()=>validateBusinessForm());validateBusinessForm();const decision=el("businessDecisionReason");if(decision){decision.textContent=reviewReasonText(me.business?.review_reason,locale);decision.hidden=!decision.textContent;} }}
  if(me){characterCounter(el("orderDescription"),"order",locale);for(const k of cvFields)characterCounter(el("cv-"+k),k,locale);}
  chatUI.mount(el("chatCenter"));
  if (me) {
    el("orderDate").value = helsinkiDate(Date.now() + 86400000);
    for (const id of ["orderMunicipality","orderCity","orderCategory","orderDate","orderStart","orderEnd","fold"]) {
      el(id).addEventListener("change", () => el("matches").replaceChildren());
    }
    const day = el("day");
    for (let i = 0; i < 7; i++)
      day.add(
        new Option(
          new Intl.DateTimeFormat(locale, {
            weekday: "long",
            timeZone: "UTC",
          }).format(Date.UTC(2026, 10, 22 + i)),
          i,
        ),
      );
    day.onchange = showIntervals;
    el("date").onchange = showIntervals;
    showIntervals();
    displayThumbnail(el("avatar"), pixels);
    const syncAvatarPreview=avatarPreviewButton(el("ownAvatarPreview"),()=>pixels,()=>me?.alias||"",()=>locale,()=>api("avatar?photo=1"));
    el("photo").onchange = async (e) => {
      try {
        const value = await uploadAvatarPhoto(e.target.files[0]);
        await api("avatar", value);
        pixels = value.pixels;
        displayThumbnail(el("avatar"), pixels);syncAvatarPreview();
        noticeToast(personalCopy[locale].saved,{dest:"profile"});
      } catch (err) {
        noticeToast(err.message,{error:true});
      }
    };
    showServiceChoices();
    setLocationSelects({
      municipality: el("municipality"),
      city: el("city"),
      label: el("municipalityLabel"),
      locations,
      locale,
      required: true,
      selectedCity: me.city,
    });
    showSavedServices();
    showLanguageChoices(el("spokenLanguages"), locale, JSON.parse(me.languages || "[]"));
    orderHelpMode="paid";lastPaidAmounts={labour:"",expenses:""};setOrderHelpMode("paid",{category:me.category||3});
    setLocationSelects({
      municipality: el("orderMunicipality"),
      city: el("orderCity"),
      label: el("orderMunicipalityLabel"),
      locations,
      locale,
      required: true,
      selectedCity: me.city,
    });
    el("orderMunicipalityLabel").textContent = orderMunicipality;
    el("available").checked = !!me.available;
    organizeScreens();
    if(me.pilot_role==="helper")selectHelperStep(selectedHelperStep);
    formBaselines={};for(const key of ["order","personal","services","cv","business"])markFormSaved(key);
    chatUI.refresh();
  }
}
function slotKey() {
  return el("date").value
    ? ["overrides", el("date").value]
    : ["weekly", el("day").value];
}
function showIntervals() {
  const [type, k] = slotKey();
  const rows =
    draft[type]?.[k] ??
    (type === "overrides"
      ? draft.weekly?.[new Date(k + "T00:00:00Z").getUTCDay()]
      : []);
  el("intervals").textContent =
    (rows || []).map((r) => r.start + "–" + r.end).join(", ") || "—";
}
const ratingStepCopy={ru:{save:"Сохранить оценку",saved:"Оценка сохранена",pay:"Оплатить выполненную работу",finish:"Подтвердить выполнение",low:"Можно оплатить работу с низкой оценкой или открыть спор. Выбор за вами.",change:"Изменить оценку"},fi:{save:"Tallenna arvio",saved:"Arvio tallennettu",pay:"Maksa tehty työ",finish:"Vahvista työn suoritus",low:"Voit maksaa työn matalalla arvosanalla tai avata riidan.",change:"Muuta arviota"},en:{save:"Save rating",saved:"Rating saved",pay:"Pay for completed work",finish:"Confirm completion",low:"You can pay with a low rating or open a dispute. The choice is yours.",change:"Change rating"}};
const completionRatingCopy={
 ru:{title:"Оцените выполненную работу",select:"Выберите от 1 до 5 звёзд",stars:"Оценка",low:"Если вы недовольны результатом, не подтверждайте работу — откройте спор.",finish:"Подтвердить работу и оценку",pay:"Подтвердить оценку и завершить оплату",held:"Окончательный расчёт после подтверждения. Предварительный резерв средств защищает обе стороны.",cash:"Подтвердите качество работы перед окончательным расчётом."},
 fi:{title:"Arvioi tehty työ",select:"Valitse 1–5 tähteä",stars:"Arvosana",low:"Jos et ole tyytyväinen, älä vahvista työtä – avaa riita.",finish:"Vahvista työ ja arvio",pay:"Vahvista arvio ja viimeistele maksu",held:"Lopullinen maksu vahvistuksen jälkeen. Ennakkovaraus suojaa molempia osapuolia.",cash:"Vahvista työn laatu ennen lopullista maksua."},
 en:{title:"Rate the completed work",select:"Choose 1–5 stars",stars:"Rating",low:"If you are dissatisfied, do not confirm the work – open a dispute.",finish:"Confirm work and rating",pay:"Confirm rating and finalize payment",held:"Final settlement follows confirmation. A prior hold protects both parties.",cash:"Confirm work quality before final settlement."}
};
function makeOrderStars(id,submit,initial=0){
 const w=completionRatingCopy[locale],box=document.createElement("div"),title=document.createElement("strong"),select=document.createElement("select"),picker=document.createElement("div"),status=document.createElement("p"),hint=document.createElement("p");
 box.className="order-rating-box";title.textContent=w.title;select.id="stars-"+id;select.hidden=true;select.setAttribute("aria-hidden","true");select.tabIndex=-1;select.add(new Option("—",""));picker.className="order-star-picker";picker.setAttribute("role","group");picker.setAttribute("aria-label",w.title);status.className="order-rating-value";status.setAttribute("aria-live","polite");hint.className="order-rating-value";hint.textContent=ratingStepCopy[locale].low;hint.hidden=true;submit.disabled=true;
 const buttons=[];const paint=value=>{select.value=value?String(value):"";for(const [i,b] of buttons.entries()){b.classList.toggle("selected",i<value);b.setAttribute("aria-pressed",String(i+1===value));}status.textContent=value?w.stars+": "+value+" / 5":w.select;hint.hidden=!(value&&value<=3);submit.disabled=!value;};
 for(let i=1;i<=5;i++){select.add(new Option(i+"/5",i));const b=document.createElement("button");b.type="button";b.textContent="★";b.setAttribute("aria-label",w.stars+" "+i+" / 5");b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>paint(i));b.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();const next=e.key==="Home"?1:e.key==="End"?5:Math.max(1,Math.min(5,i+(e.key==="ArrowRight"?1:-1)));paint(next);buttons[next-1].focus();});buttons.push(b);picker.append(b);}
 let drag=false;const pickAt=e=>{const b=document.elementFromPoint(e.clientX,e.clientY)?.closest(".order-star-picker button");const i=buttons.indexOf(b);if(i>=0)paint(i+1);};picker.addEventListener("pointerdown",e=>{drag=true;pickAt(e);});picker.addEventListener("pointermove",e=>{if(drag&&(e.buttons||e.pointerType!=="mouse"))pickAt(e);});for(const type of ["pointerup","pointercancel","pointerleave"])picker.addEventListener(type,()=>{drag=false;});select.onchange=()=>paint(Number(select.value));paint(initial);box.append(title,picker,status,hint,select);return box;
}
const ratingCopy = {
  fi: ["Arvioi tekijä", "Lähetä arvio", "Arvio", "Ei arvioita vielä"],
  ru: ["Оцените помощника", "Отправить оценку", "Оценка", "Пока без оценок"],
  en: ["Rate helper", "Submit rating", "Rating", "No ratings yet"],
};
let pushSync=null,lastPushSync=0,pushAccount=null,pushEnabled=false;
async function syncPhonePush(interactive=false){
 if(!me?.pilot_role||offlineMode||!("serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window))return false;
 const account=me.id;
 if(interactive&&await Notification.requestPermission()!=="granted")return false;
 if(Notification.permission!=="granted"){pushEnabled=false;paintPhonePush();return false;}
 if(pushSync)return pushSync;
 if(!interactive&&pushAccount===account&&Date.now()-lastPushSync<60000){paintPhonePush();return pushEnabled;}
 pushSync=(async()=>{
  const registration=await navigator.serviceWorker.register("/pilot-push.js",{scope:"/"});
  const ready=await navigator.serviceWorker.ready;
  if(ready.scope!==registration.scope)return false;
  let sub=await ready.pushManager.getSubscription();
  if(!sub&&interactive){const {key}=await api("push/key");const bytes=Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(key.length/4)*4,"=")),x=>x.charCodeAt(0));sub=await ready.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
  if(!sub||me?.id!==account){pushEnabled=false;return false;}
  await api("push/subscribe",{endpoint:sub.endpoint});
  ready.active?.postMessage({type:"apukaveri-push-destination",path:"/#home"});
  pushAccount=account;lastPushSync=Date.now();pushEnabled=true;return true;
 })().finally(()=>{pushSync=null;paintPhonePush();});
 return pushSync;
}
function paintPhonePush(){const b=el("enablePush");if(b){b.textContent=pushCopy[locale][pushEnabled&&pushAccount===me?.id?1:0];b.setAttribute("aria-pressed",String(pushEnabled&&pushAccount===me?.id));}}
const pushCopy = {
  ru:["Включить уведомления на телефоне","Уведомления включены","На iPhone добавьте сайт на экран «Домой» и откройте его с иконки.","Разрешите уведомления в настройках устройства.","Новые заявки"],
  fi:["Ota ilmoitukset käyttöön","Ilmoitukset käytössä","Lisää sivusto iPhonen Koti-valikkoon ja avaa se kuvakkeesta.","Salli ilmoitukset laitteen asetuksissa.","Uudet pyynnöt"],
  en:["Enable phone notifications","Notifications enabled","On iPhone, add this site to your Home Screen and open its icon.","Allow notifications in device settings.","New requests"]
};
async function refreshUnread() {
  const badge = el("unread");
  if (!badge) return;
  const inbox = await api("inbox");
  if (!badge.isConnected) return;
  const notice = el("offerNotice");
  if(notice){notice.hidden=true;notice.textContent="";}
  badge.textContent="";badge.hidden=true;
}
const repeatCopy = {
  fi: ["Pyydä samaa tekijää uudelleen", "Valitse uusi aika ja tarkista hinta.", "Lähetä samalle tekijälle", "Etsi muita tekijöitä", "Odotetaan tekijän vastausta.", "Ajankohta meni ohi. Kukaan ei ottanut pyyntöä vastaan.", "Valitse uusi aika", "Ei vapaita tekijöitä valittuna aikana. Kokeile toista aikaa."],
  ru: ["Позвать снова", "Выберите новое время и проверьте цену.", "Отправить тому же помощнику", "Найти других помощников", "Ждём, пока помощник примет заявку.", "Выбранное время прошло. Никто не принял заявку.", "Выбрать новое время", "На это время нет свободных помощников. Попробуйте другое время."],
  en: ["Invite again", "Choose a new time and check the price.", "Send to the same helper", "Find other helpers", "Waiting for a helper to accept.", "The requested time passed without an acceptance.", "Choose a new time", "No helpers are available at this time. Try another time."],
};
function openOrderDraft(order, target) {
  directoryTarget=null;paintDirectoryTarget();
  repeatTarget = target;
  setLocationSelects({
    municipality: el("orderMunicipality"), city: el("orderCity"),
    label: el("orderMunicipalityLabel"), locations, locale,
    required: true, selectedCity: order.city,
  });
  setOrderHelpMode(order.labour||order.reimbursement?"paid":"free",{category:order.category,keepPrice:true});renderOrderSpecialty(order.specialty);
  el("orderDescription").value=order.task_description||"";el("orderDescription").dispatchEvent(new Event("input"));
  el("orderDate").value = helsinkiDate(Date.now() + 86400000);
  el("fold").checked = false;
  el("labour").value = new Intl.NumberFormat(locale, {useGrouping:false}).format(order.labour / 100);
  el("expenses").value = 0;
  el("model").value = "online";applyVolunteerPrice();
  el("matches").replaceChildren();
  const panel = el("repeatOrder");
  panel.hidden = !target;
  panel.querySelector("p").textContent = repeatCopy[locale][1];
  navigateScreen("create");
  el("orderDate").focus();
}

const orderWords={"ru":{"incoming":"Новые","pending":"Ожидание","active":"Активные","disputes":"Споры","history":"История","your":"Требуют ответа","waiting":"Ожидается ответ исполнителя","customer":"Ожидается ответ заказчика","approve":"Одобрите исполнителя","declined":"Исполнитель отказался — выберите другого","pay":"Подтвердите оплату","waitPay":"Ожидается оплата заказчика","confirm":"Подтвердите выполнение работы","waitConfirm":"Ожидается подтверждение выполнения заказчиком","agreed":"Заказ согласован","during":"Время выполнения работы","dispute":"Открыт спор","yourReply":"Требуется ваш ответ","yourCounter":"Отправьте встречное предложение","admin":"Ожидается решение администрации","round":"Попытка","refund":"Предлагаемый возврат","frozen":"Выплата приостановлена до разрешения спора","reply":"Ответить по спору","view":"Открыть спор и переписку","expiry":"До окончания приёма заявок","reserve":"До окончания временного резерва","expired":"Срок истёк — исполнитель не найден","unavailable":"Заявка больше недоступна","reschedule":"Выбрать новое время","draft":"Сначала сохраните незавершённые данные или отмените редактирование.","resolved":"Спор решён"},"fi":{"incoming":"Uudet","pending":"Odottaa","active":"Aktiiviset","disputes":"Riidat","history":"Historia","your":"Vastausta vaativat","waiting":"Odottaa auttajan vastausta","customer":"Odottaa tilaajan vastausta","approve":"Hyväksy auttaja","declined":"Auttaja kieltäytyi – valitse toinen","pay":"Vahvista maksu","waitPay":"Odottaa tilaajan maksua","confirm":"Vahvista työn suoritus","waitConfirm":"Odottaa tilaajan vahvistusta","agreed":"Tilaus sovittu","during":"Työn suoritusaika","dispute":"Riita avattu","yourReply":"Vastauksesi tarvitaan","yourCounter":"Lähetä vastaehdotus","admin":"Odottaa ylläpidon päätöstä","round":"Kierros","refund":"Ehdotettu palautus","frozen":"Maksu keskeytetty riidan ajaksi","reply":"Vastaa riitaan","view":"Avaa riita ja keskustelu","expiry":"Aikaa pyynnön hyväksymiseen","reserve":"Varausaikaa jäljellä","expired":"Aika päättyi – auttajaa ei löytynyt","unavailable":"Pyyntö ei ole enää saatavilla","reschedule":"Valitse uusi aika","draft":"Tallenna keskeneräiset tiedot tai peru muokkaus ensin.","resolved":"Riita ratkaistu"},"en":{"incoming":"New","pending":"Waiting","active":"Active","disputes":"Disputes","history":"History","your":"Needs a reply","waiting":"Waiting for helper response","customer":"Waiting for customer response","approve":"Approve the helper","declined":"Helper declined – choose another","pay":"Confirm payment","waitPay":"Waiting for customer payment","confirm":"Confirm work completed","waitConfirm":"Waiting for customer completion confirmation","agreed":"Order agreed","during":"Scheduled work time","dispute":"Dispute opened","yourReply":"Your response is required","yourCounter":"Send a counteroffer","admin":"Waiting for administration decision","round":"Attempt","refund":"Proposed refund","frozen":"Payment paused until the dispute is resolved","reply":"Respond to dispute","view":"Open dispute and chat","expiry":"Time left to accept","reserve":"Temporary reservation expires in","expired":"Expired – no helper found","unavailable":"Request no longer available","reschedule":"Choose a new time","draft":"Save unfinished data or cancel editing first.","resolved":"Dispute resolved"}};
let selectedOrderTab=null,orderSnapshot="",orderRequest=0,lastOrderRows=[],deadlineRefresh=false,deadlinePending=false;
function isDisputed(row){return row.dispute_status==="open"||(!row.dispute_status&&row.confirmations.some(c=>c.answer==="dispute"));}
function disputeAttention(row,id){
 if(!isDisputed(row))return null;
 if(row.dispute_escalated||!row.dispute_status)return "admin";
 if(row.dispute_offer_status==="pending")return row.dispute_proposer===id?"other":"yourReply";
 if(row.dispute_offer_status==="rejected")return row.dispute_decided_by===id?"yourCounter":"other";
 return "other";
}
function selectOrderTab(key){
 const tabs=el("orderTabs");if(!tabs)return;
 if(!["incoming","pending","active","disputes","history"].includes(key)||!tabs.querySelector('[data-order-tab="'+key+'"]'))key=tabs.querySelector("button")?.dataset.orderTab||"pending";
 selectedOrderTab=key;
 for(const b of tabs.querySelectorAll("button"))b.setAttribute("aria-selected",String(b.dataset.orderTab===key));
 for(const section of document.querySelectorAll("[data-order-section]"))section.hidden=section.dataset.orderSection!==key;
}
function tickOrderDeadlines(){
 const now=Date.now();let elapsed=false;
 for(const item of document.querySelectorAll("[data-order-deadline]")){
  const seconds=Math.max(0,Math.ceil((Number(item.dataset.orderDeadline)-now)/1000));
  const time=[Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(x=>String(x).padStart(2,"0")).join(":");
  item.querySelector("strong").textContent=seconds?time:item.dataset.reservation==="1"?({ru:"Временный резерв истёк",fi:"Varausaika päättyi",en:"Temporary reservation expired"}[locale]):orderWords[locale].unavailable;
  item.dataset.urgency=seconds===0?"expired":seconds<=300?"soon":"normal";
  if(seconds===0&&!item.dataset.elapsed){item.dataset.elapsed="1";const card=item.closest(".order-card");for(const b of card.querySelectorAll("[data-claim],[data-decision],[data-chat-helper],[data-choose-helper],[data-reopen],[data-decline]"))b.disabled=true;elapsed=true;}
 }
 if(elapsed)deadlinePending=true;
 if(deadlinePending&&!deadlineRefresh&&me&&!offlineMode&&!pendingWrites&&!document.querySelector(".order-time-editor:not([hidden])")&&![...document.querySelectorAll("#orders select[id^=stars-]")].some(s=>s.value)){
  deadlinePending=false;deadlineRefresh=true;orders().catch(()=>{deadlinePending=true;}).finally(()=>{deadlineRefresh=false;});
 }
}
setInterval(tickOrderDeadlines,1000);

async function orders(onlyIfChanged=false) {
  const request=++orderRequest;
  const ul = el("orders");
  if (!ul) return;
  const rows = await api("orders");
  if(offlineMode&&onlyIfChanged)return;
  await Promise.allSettled([refreshUnread(), refreshWallet()]);
  if (!ul.isConnected || request!==orderRequest) return;
  // Live refresh may never replace an open date editor or a selected unsent rating.
  if(onlyIfChanged&&(ul.querySelector(".order-time-editor:not([hidden])")||[...ul.querySelectorAll("select[id^=stars-]")].some(s=>s.value))){deadlinePending=true;return;}
  observeOrders(rows);
  const snapshot=JSON.stringify(rows);
  if(onlyIfChanged && snapshot===orderSnapshot&&!deadlineRefresh)return;
  orderSnapshot=snapshot;
  ul.replaceChildren();
  const consent = consentCopy[locale];
  const helper = me.pilot_role === "helper";
  const sections = {},words=orderWords[locale],tabs=el("orderTabs");
  tabs.replaceChildren();lastOrderRows=rows;if(activeScreen==="calendar")calendarController?.refresh();
  for (const key of ["incoming","pending","active","disputes","history"]) {
    const label=words[key];
    if (!helper && key==="incoming" && me.pilot_role==="customer") continue;
    const section=document.createElement("li");
    section.className="order-section";section.dataset.orderSection=key;
    const tab=document.createElement("button");tab.type="button";tab.dataset.orderTab=key;tab.setAttribute("role","tab");tab.textContent=label;tabs.append(tab);
    const heading=document.createElement("h3"); heading.textContent=label;
    const list=document.createElement("ul"); list.className="order-list";
    section.append(heading,list); ul.append(section); sections[key]=list;
  }
  const isCompleted = row => row.confirmations.some(c =>
    c.actor === row.customer && c.topic === "completion" && c.answer === "yes");
  const disputeRows=rows.filter(isDisputed),attention=disputeRows.filter(r=>["yourReply","yourCounter"].includes(disputeAttention(r,me.id))).length;
  homeCounts={active:rows.filter(r=>!r.cancelled&&r.provider&&!isCompleted(r)&&!isDisputed(r)).length,
    pending:rows.filter(r=>!r.cancelled&&!r.provider&&r.start>Date.now()&&(r.customer===me.id||r.candidate===me.id)).length,
    incoming:rows.filter(r=>r.can_claim&&r.start>Date.now()).length,disputes:disputeRows.length,disputeAttention:attention,
    attention:attention+rows.filter(r=>!r.cancelled&&!isDisputed(r)&&(r.can_claim&&r.start>Date.now()||r.customer===me.id&&(r.candidate&&!r.provider&&r.start>Date.now()||r.provider&&!isCompleted(r)&&r.end<=Date.now()))).length};
  updateHomeCounts();
  const priority = row => row.can_claim ? 0 : row.cancelled || isCompleted(row) ? 3 :
    row.provider ? 1 : 2;
  rows.sort((a,b) => priority(a)-priority(b) || a.start-b.start || b.id-a.id);
  for (const row of rows) {
    const li = document.createElement("li");
    const buyer = row.customer === me.id;if(!buyer&&!row.provider&&row.start<=Date.now())continue;
    const disputed=isDisputed(row),attention=disputeAttention(row,me.id),stage=disputed||row.dispute_status==="resolved"?disputeStage(row,me.id,locale):null;
    const completed = !disputed &&
      row.confirmations.some(c => c.actor === row.customer && c.topic === "completion" && c.answer === "yes");
    const completion = completionCopy[locale];
    const offer = offerCopy[locale];
    const openOffer = !buyer && !row.provider && !row.candidate && !row.cancelled;
    const pendingCandidate = !row.provider && !!row.candidate && !row.cancelled;
    const expired = !row.provider && row.start <= Date.now();
    const unpaid = row.provider && row.model==="online" && row.labour+row.reimbursement>0 && !row.wallet_paid && row.card_status!=="reserved" && row.card_status!=="captured";
    const disputeStatus={ru:"Спор рассмотрен",fi:"Riita ratkaistu",en:"Dispute resolved"}[locale];
    const status=stage?stage.title:row.dispute_total!=null?words.resolved:row.cancelled?t(63):completed?completion[3]:expired?words.expired:pendingCandidate?words[buyer?"approve":"customer"]:row.provider?unpaid?words[buyer?"pay":"waitPay"]:row.end<=Date.now()?words[buyer?"confirm":"waitConfirm"]:row.start<=Date.now()?words.during:words.agreed:buyer?row.target_declined?words.declined:row.target?words.waiting:consent.search:consent.new;
    li.className="order-card";if(disputed)li.dataset.disputeTone=attention==="admin"?"admin":["yourReply","yourCounter"].includes(attention)?"action":"negotiation";
    const category=cats.find(c=>c.id===row.category);
    const head=document.createElement("div"); head.className="order-head";
    const title=document.createElement("strong"); title.textContent=(category?.icon||"🤝")+" "+(category?.[locale]||"");
    const state=document.createElement("span"); state.className="order-state"; state.textContent=openOffer&&!expired?displayCopy[locale].new:status;
    if(openOffer&&!expired)state.classList.add("new-state");
    head.append(title,state); li.append(head);
    const task=document.createElement("div");task.className="task-description-card";const taskTitle=document.createElement("strong"),taskText=document.createElement("p");taskTitle.textContent=taskCopy[locale].label;if(row.task_description)translationText(taskText,row.task_description,locale,"order");else taskText.textContent=taskCopy[locale].legacy;task.append(taskTitle,taskText);li.append(task);
    if(disputed){const banner=document.createElement("div");banner.className="dispute-banner";const h=document.createElement("strong");h.textContent="⚖ "+words.dispute+(row.dispute_round?" · "+words.round+" "+row.dispute_round+"/3":"");const p=document.createElement("p");p.textContent=status;banner.append(h,p);for(const line of disputeAmountLines(locale,row.dispute_original_refund,row.dispute_round?row.dispute_offer_cents:row.dispute_original_refund,row.paid_amount??row.dispute_refund)){const sum=document.createElement("p");sum.textContent=line;banner.append(sum);}const lock=document.createElement("p");lock.textContent=stage.hint;banner.append(lock);li.append(banner);}
    if(row.specialty){const p=document.createElement("p");p.className="order-hint";p.textContent=specialtyLabel(row.specialty,locale);li.append(p);}
    const meta=document.createElement("div"); meta.className="order-meta";
    const date=new Intl.DateTimeFormat(locale,{timeZone:"Europe/Helsinki",dateStyle:"long"});
    const time=new Intl.DateTimeFormat(locale,{timeZone:"Europe/Helsinki",timeStyle:"short"});
    const range=time.format(row.start)+"–"+(date.format(row.start)===date.format(row.end)?"":date.format(row.end)+" ")+time.format(row.end);
    for(const [icon,value] of [["calendar",date.format(row.start)],["clock",range],["pin",row.city]]) {
      const line=document.createElement("div"); line.className="order-meta-line";
      line.innerHTML=uiIcon(icon);
      const span=document.createElement("span");span.textContent=value;
      line.append(span);meta.append(line);
    }
    li.append(meta);
    if(!row.provider&&!row.cancelled&&!expired){
      const timer=document.createElement("div");timer.className="order-deadline";timer.dataset.orderDeadline=String(Math.min(row.start,row.candidate_until||row.start));timer.dataset.reservation=String(Number(!!row.candidate&&row.candidate_until<row.start));const label=document.createElement("span");label.textContent=words[pendingCandidate?"reserve":"expiry"];timer.append(label,document.createElement("strong"));li.append(timer);
    }
    const amount = (cents) =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "EUR",
      }).format(cents / 100);
    const card = cardCopy[locale];
    const needsPayment = row.model === "online" && row.labour + row.reimbursement > 0;
    const alreadyAnswered = row.confirmations.some(c => c.actor === me.id && c.topic === "completion");
    if (!row.cancelled && row.provider && !completed && !disputed &&
        (buyer || row.provider === me.id)) {
      const hint = document.createElement("p");
      hint.textContent = completion[0] + ". " + completion[buyer ? 1 : 2];
      li.append(hint);
    }
    const copy = repeatCopy[locale];
    if (buyer && !row.cancelled && completed) {
      const expired = !row.provider && row.start <= Date.now();
      if (!completed) {
        const status = document.createElement("p");
        status.textContent = copy[expired ? 5 : 4];
        li.append(status);
      }
      if (completed || expired) {
        const restart = document.createElement("button");
        restart.textContent = copy[completed ? 0 : 6];
        restart.addEventListener("click", event => {
          event.stopPropagation();
          openOrderDraft(row, completed ? row.provider : null);
        });
        li.append(restart);
      }
    }
    const gross = row.labour + row.reimbursement;
    const amounts = document.createElement("div");
    amounts.className="order-money";
    const total=document.createElement("strong");
    total.className="order-total";
    const earning=row.wallet_paid || !needsPayment ? gross-row.fee : gross;
    const moneyLabel=document.createElement("span");moneyLabel.className="order-money-label";
    moneyLabel.textContent=displayCopy[locale][buyer?"total":"earning"];
    total.textContent=amount(buyer?(needsPayment && !row.wallet_paid?gross+row.fee:gross):earning);
    const detail=document.createElement("details");detail.className="order-money-detail";
    const summary=document.createElement("summary");summary.textContent=displayCopy[locale].breakdown+" · #"+row.id;
    const breakdown=document.createElement("p");
    breakdown.textContent=[t(45)+" "+amount(row.labour),t(46)+" "+amount(row.reimbursement),t(30)+" "+row.percent+"% ("+amount(row.fee)+")"].join(" · ");
    detail.append(summary,breakdown);
    amounts.append(moneyLabel,total);
    li.append(amounts);
    const paid=paidDisputeDetails(row,locale);if(paid){const box=document.createElement("div");box.className="dispute-banner";for(const text of paid.lines){const p=document.createElement("p");p.textContent=text;box.append(p);}li.append(box);}
    if(row.dispute_total!=null){const result=document.createElement("p");result.textContent=({ru:"Решение по спору: возврат / выплата",fi:"Riidan ratkaisu: palautus / maksu",en:"Dispute decision: refund / payout"}[locale])+" · "+amount(row.dispute_refund)+" / "+amount(row.dispute_earning);li.append(result);}
    const action = (label,data,secondary=false) => {
      const b=document.createElement("button"); b.type="button"; b.textContent=label;
      Object.assign(b.dataset,data); if(secondary)b.className="secondary-action"; return b;
    };
    const hint = value => {const p=document.createElement("p");p.className="order-hint";p.textContent=value;li.append(p);};
    const decisionActions=document.createElement("div"); decisionActions.className="decision-actions";
    if(buyer&&(row.provider||row.target||row.candidate)){const view=document.createElement("button");view.type="button";view.className="secondary-action";view.textContent=directoryWords[locale].view;view.onclick=()=>openHelperDirectory(row.provider||row.candidate||row.target);li.append(view);}
    if(buyer&&!row.provider&&!row.candidate&&!row.cancelled&&!expired&&(!row.target||row.target_declined)){const find=document.createElement("button");find.type="button";find.className="secondary-action";find.textContent=directoryWords[locale].title;find.onclick=()=>openHelperDirectory(null,row);li.append(find);}
    if (openOffer && row.can_claim && !expired) {
      hint(consent.pendingHint);
      decisionActions.append(action(consent[row.target?"accept":"respond"],{claim:row.id,revision:row.revision??0}),action(consent.decline,{decline:row.id,revision:row.revision??0},true));
    } else if (pendingCandidate&&!expired) {
      hint(consent[buyer?"buyerHint":"heldHint"]);
      if (buyer) {
        const profile=document.createElement("div"); profile.className="candidate-profile";
        const name=document.createElement("strong"); name.textContent=row.candidate_alias||"#"+row.candidate;
        const rating=document.createElement("p"); rating.textContent=row.candidate_rating==null?ratingCopy[locale][3]:"★ "+Number(row.candidate_rating).toFixed(1);
        profile.append(name,rating,publicCv(row,"candidate_")); li.append(profile);
        decisionActions.append(action(consent.approve,{decision:"approve",order:row.id,candidate:row.candidate}),action(consent.reject,{decision:"reject",order:row.id,candidate:row.candidate},true));
      } else decisionActions.append(action(consent.decline,{decline:row.id,revision:row.revision??0},true));
    } else if (buyer && row.target_declined && !row.cancelled && !expired && !row.provider) {
      decisionActions.append(action(consent.choose,{chooseHelper:row.id}),action(consent.reopen,{reopen:row.id},true));
    } else if (buyer && !row.provider && !row.cancelled && !expired) hint(consent.buyerHint);
    if (decisionActions.children.length) li.append(decisionActions);
    if (row.card_status || (row.wallet_paid && !row.cancelled)) {
      const payment = document.createElement("p");
      const index = ["reserved", "captured", "released", "expired"].indexOf(row.card_status);
      payment.textContent = index < 0 ? walletCopy[locale][5] : card[index + 1];
      li.append(payment);
    }
    if (buyer && row.provider && !row.cancelled && needsPayment && !row.wallet_paid &&
        !disputed && (!row.card_status || row.card_status === "expired") && (row.end>Date.now()||row.rating_prepared)) {
      const actions = document.createElement("div");
      actions.className = "actions";
      if (row.end <= Date.now() + 518400000) {
        const reserve = document.createElement("button");
        reserve.dataset.cardReserve = row.id;
        reserve.textContent = card[0] + " · " + amount(gross + row.fee);
        actions.append(reserve);
      } else {
        const wait = document.createElement("p");
        wait.textContent = card[5];
        li.append(wait);
      }
      if (!row.card_status && !row.confirmations.length && row.rating_prepared) {
        const pay = document.createElement("button");
        pay.dataset.walletPay = row.id;
        pay.textContent = walletCopy[locale][4] + " · " + amount(gross);
        actions.append(pay);
      }
      li.append(actions);
    }
    if (row.customer === me.id && !row.cancelled &&
        row.confirmations.some(c => c.actor === row.customer && c.topic === "completion" && c.answer === "yes") &&
        !row.confirmations.some(c => c.answer === "dispute")) {
      const label = document.createElement("label");
      const copy = ratingCopy[locale];
      if (row.stars) label.textContent = copy[2] + " " + row.stars + "/5";
      else {
        const submit = document.createElement("button");
        submit.dataset.rateOrder = row.id;
        submit.textContent = copy[1];
        li.append(makeOrderStars(row.id,submit),submit);
      }
      if (row.stars) li.append(label);
    }
    if (row.confirmations.length&&!disputed) {
      const summary = document.createElement("p");
      summary.textContent = [
        completed ? completion[3] : disputed ? completion[4] : completion[0],
        ...(["cash", "split"].includes(row.model)
          ? [
              t(67) +
                " " +
                row.confirmations.filter(
                  (c) => c.topic === "cash" && c.answer === "yes",
                ).length +
                "/2",
            ]
          : []),
        ...(row.confirmations.some((c) => c.answer === "dispute")
          ? [t(68)]
          : []),
      ].join(" · ");
      li.append(summary);
    }
    if (!row.cancelled && !row.confirmations.length && buyer && !row.provider) {
      const cancel = document.createElement("button");
      cancel.textContent = t(62);
      cancel.dataset.cancel = row.id;
      li.append(cancel);
    }
    if (
      !row.cancelled &&
      row.provider &&
      (row.customer === me.id || row.provider === me.id)
    ) {
      for (const k of [
        ...(buyer && !alreadyAnswered && !disputed && row.end<=Date.now() ? [42] : []),
        ...(!disputed&&["cash", "split"].includes(row.model)&&(!buyer||row.rating_prepared||completed) ? [43] : []),
        ...(!row.dispute_status ? [44] : []),
      ]) {
        const btn = document.createElement("button");
        btn.textContent = k === 42 ? card[8] : k === 44 ? ({ru:"Открыть спор",fi:"Avaa riita",en:"Open dispute"}[locale]) : t(k);
        btn.dataset.confirm = row.id;
        btn.dataset.key = k;if(k===44)btn.classList.add("dispute-open");
        if(k===42){
          const w=completionRatingCopy[locale],step=ratingStepCopy[locale],save=document.createElement("button");save.type="button";save.dataset.prepareRating=row.id;save.textContent=step.save;
          if(row.rating_prepared){const saved=document.createElement("p");saved.className="order-rating-value";saved.textContent=step.saved+" · "+ "★".repeat(row.rating_prepared)+" ("+row.rating_prepared+"/5)";li.append(saved);if(row.rating_prepared<=3){const hint=document.createElement("p");hint.textContent=step.low;li.append(hint);}}
          const ratingBox=makeOrderStars(row.id,save);if(row.rating_prepared){const edit=document.createElement("details"),summary=document.createElement("summary");summary.textContent=step.change;edit.append(summary,ratingBox,save);li.append(edit);}else li.append(ratingBox,save);
          const note=document.createElement("p");note.className="order-rating-value";note.textContent=needsPayment?w.held:w.cash;li.append(note);
          if(!row.rating_prepared||needsPayment&&!row.wallet_paid&&row.card_status!=="reserved")continue;
          btn.textContent=needsPayment?step.pay:step.finish;
        }
        li.append(btn);
      }
    }
    if(!row.provider&&!row.cancelled&&!expired&&(row.can_claim||pendingCandidate||(buyer&&row.target&&!row.target_declined))){
      const helper=buyer?(row.candidate||row.target):me.id;
      if(helper&&helper!==row.customer){const chatActions=document.createElement("div");chatActions.className="decision-actions order-management";chatActions.append(action("💬 "+chatUI.labels()[buyer?"askHelper":"ask"],{chatOrder:row.id,chatHelper:helper}));li.append(chatActions);}
    }
    if(row.provider&&row.provider!==row.customer&&(buyer||row.provider===me.id)){
      const chatActions=document.createElement("div");chatActions.className="decision-actions order-management";
      const labels=chatUI.labels();
      chatActions.append(action(stage?"⚖ "+stage.button:"💬 "+labels.open,{chatOrder:row.id}));
      if(!row.cancelled&&!disputed&&!row.confirmations.length&&row.start>Date.now()){
        chatActions.append(action(labels.move,{chatOrder:row.id,chatKind:"move"}),action(labels.cancel,{chatOrder:row.id,chatKind:"cancel"},true));
      }
      li.append(chatActions);
    }
    if (row.can_edit || row.can_repeat || row.can_delete) {
      const management=document.createElement("div");management.className="decision-actions order-management";
      if(row.can_edit||row.can_repeat) management.append(action(expired&&!row.cancelled?words.reschedule:taskCopy[locale][row.can_repeat?"repeat":"edit"],{editTime:row.id}));
      if(row.can_delete)management.append(action(editCopy[locale].remove,{deleteOrder:row.id,revision:row.revision??0},true));
      li.append(management);
      if(row.can_edit||row.can_repeat)li.append(orderTimeEditor(row));
    }
    li.append(detail);
    const group=disputed?"disputes":row.cancelled||completed||expired||row.dispute_total!=null||row.dispute_status==="resolved"?"history":row.provider?"active":openOffer?"incoming":"pending";
    (sections[group]||sections.pending).append(li);
  }
  for(const [key,list] of Object.entries(sections)){const tab=tabs.querySelector('[data-order-tab="'+key+'"]');if(list.children.length)tab.textContent=words[key]+" · "+list.children.length;}
  selectOrderTab(selectedOrderTab||(me.pilot_role==="helper"?"incoming":"pending"));tickOrderDeadlines();
  for (const list of Object.values(sections)) if(!list.children.length) {
    const item=document.createElement("li"); item.className="order-empty"; item.textContent=consent.empty; list.append(item);
  }
}
async function refresh() {
  const previous=me,account=await api("me");
  me=account;
  try{
  resetNotificationState(me.id);
  pixels = (await api("avatar").catch(()=>({}))).pixels;
  draft = JSON.parse(me.schedule||"{}");
  draft.weekly ??= Object.fromEntries(
    Array.from({ length: 7 }, (_, n) => [
      n,
      [{ start: "09:00", end: "17:00" }],
    ]),
  );
  draft.overrides ??= {};
  [cats, locations] = await Promise.all([api("categories"), api("locations")]);
  if(me.pilot_role){const config=await api("translation").catch(()=>null);if(config?.policy)setTextPolicy(config.policy);}
  offlineBoot=offlineMode;
  }catch(error){me=previous;throw error;}
  render();
  await orders();
  ensureLiveConnection();syncPhonePush().catch(()=>{});
}
el("lang").onchange = async (e) => {
  if(offlineMode&&me){el("lang").value=locale;noticeToast(offlineWords().blocked,{error:true});return;}
  if(!permitDraftDiscard()){el("lang").value=locale;return;}
  locale = e.target.value;
  localStorage.setItem(key, locale);
  el("status").textContent = "";
  render();
  if (me) await orders();
};
el("app").onclick = async (e) => {
  const entry=e.target.closest("button[data-entry-role]");if(entry&&!me){entryRole=entry.dataset.entryRole==="back"?null:entry.dataset.entryRole;render();return;}
  if(e.target.id==="registerInvite"&&!me&&registrationInvite&&entryRole){
    const w=inviteWords[locale],button=e.target,login=el("inviteLogin").value.trim().toLowerCase(),password=el("invitePassword").value;
    if(!/^[a-z0-9]{3,24}$/.test(login)||password.length<12||password.length>128||!el("acceptTerms").checked||!el("ackPrivacy").checked){noticeToast(w.bad,{error:true});return;}
    if(password!==el("inviteRepeat").value){noticeToast(w.mismatch,{error:true});return;}
    button.disabled=true;
    try{
      await api("pilot/register",{invite:registrationInvite,login,password,role:entryRole,termsVersion,privacyVersion,locale,acceptTerms:true,ackPrivacy:true});
      registrationInvite=null;history.replaceState(null,"",location.pathname+location.search);
      await refresh();noticeToast(w.signed);
    }catch(err){noticeToast(err.code==="invalid_invitation"?w.invalid:err.code==="login_taken"?w.taken:w.error,{error:true});}
    finally{button.disabled=false;}
    return;
  }
  const switcher=e.target.closest("button[data-switch-role]");
  if(switcher&&me){
    const role=switcher.dataset.switchRole;if(role===me.pilot_role)return;
    if(offlineMode||!permitDraftDiscard())return;
    const enableRole=!me.linked_account;if(enableRole&&!confirm(roleMenuCopy[locale].confirm))return;
    for(const b of document.querySelectorAll("[data-switch-role]"))b.disabled=true;
    chatUI.stopCalls();
    try{
      await api("workspace/switch",{role,enableRole});
      clearOfflineSnapshot();stopLiveConnection();clearToasts();chatUI.discardDrafts();
      orderSnapshot="";lastOrderRows=[];selectedOrderTab=null;chatUnread=0;homeCounts={active:0,pending:0,incoming:0};activeScreen=activeNav="home";
      pushAccount=null;lastPushSync=0;history.replaceState(null,"",location.pathname+location.search+"#home");await refresh();
    }catch(err){chatUI.resumeCalls();noticeToast(roleMenuCopy[locale].fail,{error:true});}
    finally{for(const b of document.querySelectorAll("[data-switch-role]"))b.disabled=false;}return;
  }
  const modeButton=e.target.closest("button[data-help-mode]");if(modeButton){setOrderHelpMode(modeButton.dataset.helpMode);if(directoryTarget)paintDirectoryTarget();else{repeatTarget=null;el("repeatOrder").hidden=true;}return;}
  const viewButton=e.target.closest("button[data-catalogue-view]");if(viewButton){catalogueView=viewButton.dataset.catalogueView;try{localStorage.setItem("apukaveri-catalogue-view",catalogueView);}catch{}drawCatalogue();return;}
  const categoryButton=e.target.closest("button[data-catalogue-category]");if(categoryButton&&!categoryButton.disabled){const id=Number(categoryButton.dataset.catalogueCategory);setOrderHelpMode(orderHelpMode,{category:id});if(directoryTarget)paintDirectoryTarget();else{repeatTarget=null;el("repeatOrder").hidden=true;}el("catalogueChoices").querySelector('[data-catalogue-category="'+id+'"]')?.focus({preventScroll:true});return;}
  const calendarBack=e.target.closest("#calendarBack");
  const step=e.target.closest("button[data-helper-step]");
  if(calendarBack||step){
   const id=step?.dataset.helperStep||selectedHelperStep;
   if(activeScreen==="calendar"){navigateScreen("profile");selectHelperStep(id);el("helperSettings")?.querySelector("h2")?.scrollIntoView({block:"start"});}
   else selectHelperStep(id,{scroll:true});
   return;
  }
  if(e.target.closest("button[data-volunteer-go]")){if(me.pilot_role==="helper"){navigateScreen("profile");selectHelperStep("serviceFieldset");el("helperSettings")?.querySelector("h2")?.scrollIntoView({block:"start"});const v=el("serviceChoices")?.querySelector('input[value="13"]');if(v&&!v.disabled){v.checked=true;v.dispatchEvent(new Event("change"));}}else{navigateScreen("create");setOrderHelpMode("free",{category:13});el("orderCatalogue").scrollIntoView({block:"start"});}return;}
  const orderTab=e.target.closest("button[data-order-tab]");if(orderTab){selectOrderTab(orderTab.dataset.orderTab);return;}
  const navButton=e.target.closest("button[data-nav],button[data-screen-link]");
  if(navButton?.dataset.nav==="chat"&&navButton.closest("#bottomNav")){
    if(document.querySelector("#chatCenter .chat-proposal-form > *")&&!window.confirm(draftWarning[locale]||draftWarning.fi))return;
    navigateScreen("chat");chatUI.openCenter({all:true});window.scrollTo(0,0);return;
  }
  if(navButton){if(navButton.dataset.screenLink==="helpers"){directoryId=null;directoryOrder=null;}if(navButton.dataset.catalogueOpen){directoryTarget=null;paintDirectoryTarget();setOrderHelpMode(navButton.dataset.catalogueOpen);repeatTarget=null;el("repeatOrder").hidden=true;}navigateScreen(navButton.dataset.nav||navButton.dataset.screenLink);const tab=navButton.dataset.targetTab||({"homeCount-attention":homeCounts.disputeAttention?"disputes":me?.pilot_role==="helper"?"incoming":"pending","homeCount-active":"active"}[navButton.querySelector(".home-count")?.id]);if(tab)selectOrderTab(tab);if(navButton.dataset.focusField){const field=el(navButton.dataset.focusField);field?.scrollIntoView({block:"start"});if(field?.matches("input,select,textarea"))field.focus();}return;}
  if (!e.target.matches("button")) return;
  const i = Number(e.target.dataset.action),
    val = (id) => el(id).value;
  try {
    if(e.target.id==="saveBusiness"){
      if(!validateBusinessForm({showEmpty:true}))return;
      if(Object.keys(formBaselines).some(k=>k!=="business"&&formBaselines[k]!==formFingerprint(k))&&!confirm(draftWarning[locale]))return;
      const w=businessCopy[locale];e.target.disabled=true;
      try{await api("profile/business",{businessId:el("businessId").value.trim(),name:el("businessName").value.trim()});me=await api("me");markFormSaved("business");render();await orders();noticeToast(w.sent,{dest:"profile"});}
      catch(err){const v=businessValidationCopy[locale];if(err.code==="invalid_business_id"){validateBusinessForm({showEmpty:true,serverError:true});noticeToast(v.invalid,{error:true});el("businessId")?.focus();}else{validateBusinessForm();noticeToast(v.failed,{error:true});}}finally{if(e.target.isConnected&&el("businessId")?.getAttribute("aria-invalid")!=="true")validateBusinessForm();}return;
    }
    if(e.target.id==="saveHelperCv"){
      const w=cvCopy[locale],data=Object.fromEntries(cvFields.map(k=>[k,el("cv-"+k).value.trim()]));
      if(data.bio.length<30||data.experience.length<10){noticeToast(w.invalid,{error:true});return;}
      e.target.disabled=true;try{await api("profile/cv",data);me=await api("me");const status=el("cvStatus");status.textContent=w.ready;status.classList.add("ready");markFormSaved("cv");noticeToast(w.saved,{dest:"profile"});}
      catch(err){noticeToast(err.message,{error:true});}finally{e.target.disabled=false;}return;
    }
    if(e.target.id==="editPersonal"){
      const panel=el("personalFields"),opening=panel.hidden;
      panel.hidden=!opening;e.target.setAttribute("aria-expanded",String(opening));
      e.target.textContent=(opening?"× ":"✎ ")+personalCopy[locale][opening?"close":"edit"];
      return;
    }
    if(e.target.id==="savePersonal"){
      const alias=el("profileAlias"),city=el("city"),target=e.target;
      if(!alias.reportValidity()||!city.reportValidity())return;
      target.disabled=true;
      try{
        await api("profile/personal",{alias:alias.value.trim(),city:city.value,languages:readLanguageChoices(el("spokenLanguages"))});
        me=await api("me");alias.value=me.alias;showSavedServices();markFormSaved("personal");
        noticeToast(personalCopy[locale].saved,{dest:"profile"});await orders();
      }catch(error){noticeToast(personalCopy[locale].error,{error:true});}
      finally{target.disabled=false;}
      return;
    }
    if (e.target.id === "enablePush") {
      const button = e.target;
      if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
        noticeToast(pushCopy[locale][2],{error:true});return;
      }
      button.disabled=true;
      try{if(!await syncPhonePush(true))noticeToast(pushCopy[locale][3],{error:true});}finally{button.disabled=false;}
      return;
    }
    if (e.target.dataset.wallet) {
      const amount = el("walletAmount");
      if (!amount.reportValidity() || !amount.value) return;
      e.target.disabled = true;
      try {
        const cents=Math.round(amount.valueAsNumber*100);
        if(e.target.dataset.wallet==="checkout"){
          const x=checkoutCopy[locale],formatted=new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(cents/100);
          if(!confirm(x.confirm+" "+formatted+"?"))return;
          const result=await api("wallet/topup/checkout",{cents,ref:crypto.randomUUID(),outcome:el("walletCheckoutOutcome").value});
          await refreshWallet();noticeToast(result.outcome==="approved"?x.done:result.outcome==="declined"?x.reject:x.cancel,{error:result.outcome==="declined"});return;
        }
        await api("wallet/" + e.target.dataset.wallet, {
          cents,
          ref: crypto.randomUUID(),
        });
      } finally {
        e.target.disabled = false;
      }
    }
    if (e.target.dataset.cardReserve) await api("payment/reserve", { id: Number(e.target.dataset.cardReserve) });
    if (e.target.dataset.walletPay) await api("wallet/pay", { id: Number(e.target.dataset.walletPay) });
    if(e.target.dataset.prepareRating){const id=Number(e.target.dataset.prepareRating);await api("rating/prepare",{id,stars:Number(val("stars-"+id))});}
    if (e.target.dataset.rateOrder) {
      const id = Number(e.target.dataset.rateOrder);
      await api("rating", { id, stars: Number(val("stars-" + id)) });
    }
    if(e.target.dataset.chatOrder){navigateScreen("chat");await chatUI.openOrder(Number(e.target.dataset.chatOrder),e.target.dataset.chatKind,Number(e.target.dataset.chatHelper)||undefined);return;}
    if(e.target.dataset.editTime || e.target.dataset.closeTime){
      const panel=e.target.closest(".order-card").querySelector(".order-time-editor");
      panel.hidden=!!e.target.dataset.closeTime;
      if(!panel.hidden)panel.querySelector("input").focus();else requestLiveSync();
      return;
    }
    if(e.target.dataset.saveTime){
      const target=e.target,panel=target.closest(".order-time-editor"),copy=editCopy[locale];
      const field=key=>panel.querySelector('[data-edit-field="'+key+'"]');
      const start=resolveHelsinki(field("startDate").value,field("startTime").value,field("foldStart").checked);
      const end=resolveHelsinki(field("endDate").value,field("endTime").value,field("foldEnd").checked);
      const notice=panel.querySelector(".edit-notice");
      if(!start||!end||start<=Date.now()||end<=start||end-start>86400000||end>Date.now()+366*86400000){noticeToast(copy.invalid,{error:true});return;}
      target.disabled=true;
      try{
        const description=field("description")?.value.trim()||"";if(description.length<10||description.length>textLimit("order")){field("description")?.focus();panel.querySelector(".edit-notice").textContent=taskCopy[locale].invalid;return;}
        const result=await api("orders/reschedule",{id:Number(target.dataset.saveTime),revision:Number(panel.dataset.revision),start,end,description,open:!!field("open")?.checked});
        panel.hidden=true;await orders();
        noticeToast(copy[result.repeated?"published":"saved"]+" #"+result.id,{dest:"orders",icon:"📅"});
      }catch(err){noticeToast(err.code==="customer_occupied"||err.code==="helper_unavailable"?err.message:err.code==="invalid_time"?copy.invalid:copy.locked,{error:true});}
      finally{target.disabled=false;}
      return;
    }
    if(e.target.dataset.deleteOrder){
      if(!window.confirm(editCopy[locale].confirm))return;
      const target=e.target;target.disabled=true;
      try{
        await api("orders/delete",{id:Number(target.dataset.deleteOrder),revision:Number(target.dataset.revision)});
        await orders();noticeToast(editCopy[locale].removed,{dest:"orders"});
      }catch(err){await orders();noticeToast(editCopy[locale].locked,{error:true});}
      finally{target.disabled=false;}
      return;
    }
    if (e.target.dataset.cancel)
      await api("cancel", { id: Number(e.target.dataset.cancel) });
    if (e.target.dataset.view)
      await api("offers/view", { id: Number(e.target.dataset.view) });
    if (i === 52) {
      await api("avatar", { pixels: null });
      pixels = null;
      displayThumbnail(el("avatar"), null);el("ownAvatarPreview").disabled=true;
    }
    if ([54, 55, 56].includes(i)) {
      const [type, k] = slotKey();
      if (i === 54) {
        const start = val("begin"),
          end = val("end");
        if (!start || start >= end) throw Error("⏱");
        (draft[type][k] ??= []).push({ start, end });
      } else if (i === 55) draft[type][k] = [];
      else if (type === "overrides") delete draft.overrides[k];
      showIntervals();
    }
    if (e.target.dataset.confirm) {
      const k = Number(e.target.dataset.key);
      if(k===44){navigateScreen("chat");await chatUI.openOrder(Number(e.target.dataset.confirm),"dispute");return;}
      await api("confirm", {
        id: Number(e.target.dataset.confirm),
        topic: k === 43 ? "cash" : "completion",
        answer: k === 44 ? "dispute" : "yes",

      });
    }
    if (e.target.dataset.chooseHelper) {
      const id=Number(e.target.dataset.chooseHelper);
      const row=(await api("orders")).find(o=>o.id===id);
      if(!row)return;
      const matches=await api("search",{city:row.city,category:row.category,specialty:row.specialty,start:row.start,end:row.end,labour:row.labour,reimbursement:row.reimbursement});
      const parent=e.target.closest(".decision-actions");
      for(const m of matches.filter(m=>m.user!==row.target)) {
        const b=document.createElement("button");b.type="button";b.textContent=m.alias; b.dataset.reopen=id;b.dataset.target=m.user;parent.append(b);
      }
      e.target.disabled=true;
      return;
    }
    if (e.target.dataset.decline || e.target.dataset.decision || e.target.dataset.reopen) {
      const data=e.target.dataset, button=e.target;button.disabled=true;
      try {
        if(data.decline) await api("offers/decline",{id:Number(data.decline),revision:Number(data.revision??0)});
        else if(data.decision) await api("offers/decision",{id:Number(data.order),candidate:Number(data.candidate),decision:data.decision});
        else await api("offers/reopen",{id:Number(data.reopen),target:data.target?Number(data.target):null});
        await orders();if(data.decline||data.reopen)noticeToast(consentCopy[locale][data.decline?"declinedNotice":"updated"],{dest:"orders"});
      } catch(error) {
        await orders();noticeToast(consentCopy[locale].error,{error:true});
      } finally {button.disabled=false;}
      return;
    }
    if (e.target.dataset.claim) {
      const id = Number(e.target.dataset.claim);
      const target = e.target;
      target.disabled = true;
      try {
        const result=await api("claim", { id, revision:Number(target.dataset.revision??0) });
        await orders();
        if(result.status==="awaiting_approval")noticeToast(consentCopy[locale].sent+" № "+id,{dest:"orders"});
      } catch (err) {
        await orders();
        noticeToast(err.code==="helper_access_denied"?businessCopy[locale].denied:err.code==="customer_occupied"?conflictCopy[locale].customer_occupied:offerCopy[locale][5],{error:true});
      } finally {
        target.disabled = false;
      }
      return;
    }
    if (i === 6 && (!el("acceptTerms")?.checked || !el("ackPrivacy")?.checked)) {
      noticeToast(registrationCopy[locale].missing,{error:true});
      return;
    }
    if (i === 6 && pilotRole) {
      await api("register", { termsVersion, privacyVersion, locale });
      await refresh();
      el("status").textContent = "";
      return;
    }
    if ([6, 7, 10].includes(i))
      await api({ 6: "register", 7: "login", 10: "recover" }[i], {
        email: i===7&&entryRole&&/^[a-z0-9]{3,24}$/i.test(val("email").trim())?"demo-"+val("email").trim().toLowerCase()+"@example.invalid":val("email").trim().toLowerCase(),
        password: val("pwd"),
        remember: el("remember").checked,
        ...(i===7&&entryRole?{role:entryRole,enableRole:true}:{}),
        ...(i === 6 ? { termsVersion, privacyVersion, locale } : {}),
      });
    if ([9, 11].includes(i))
      await api(i === 9 ? "verify" : "reset", {
        code: val("code"),
        password: val("pwd"),
      });
    if (i === 7) await refresh();
    if (i === 16) {
      const services=selectedServices(),notice=el("serviceNotice"),target=e.target;
      if(me.pilot_role==="helper"&&el("available").checked&&!cvReady(me)){noticeToast(cvCopy[locale].missing,{error:true});selectHelperStep("helperCv",{scroll:true});return;}
      if(!services.length){noticeToast(servicesCopy[locale].empty,{error:true});return;}
      const kinds=cats.filter(c=>services.includes(c.id)&&c.specialty_kind).map(c=>c.specialty_kind),specialties=selectedSpecialties.filter(key=>kinds.some(kind=>validSpecialty(kind,key)));
      if(kinds.some(kind=>!specialties.some(key=>validSpecialty(kind,key)))){noticeToast(specialtyCopy[locale].required,{error:true});return;}
      target.disabled=true;
      try {
        await api("profile", {
          alias: me.alias,
          city: me.city,
          services,specialties,
          available: el("available").checked,
          languages: JSON.parse(me.languages || "[]"),
          schedule: draft,keepAvailability:me.pilot_role==="helper",
        });
        me=await api("me");
        showSavedServices();markFormSaved("services");
        noticeToast(servicesCopy[locale].saved,{dest:"profile"});
        await orders();
      } catch(error) {
        const messages={ru:{invalid_profile_name:"Проверьте отображаемое имя в профиле.",invalid_profile_city:"Выберите доступный город в профиле.",invalid_profile_languages:"Проверьте языки в профиле.",invalid_services:"Выберите доступные услуги заново.",invalid_specialty:"Укажите специализацию выбранных услуг.",helper_cv_required:"Заполните описание и опыт работы.",helper_access_denied:"Для выбранной услуги нет допуска. Проверьте статус исполнителя."},fi:{invalid_profile_name:"Tarkista profiilin nimi.",invalid_profile_city:"Valitse käytettävissä oleva kaupunki.",invalid_profile_languages:"Tarkista profiilin kielet.",invalid_services:"Valitse sallitut palvelut uudelleen.",invalid_specialty:"Valitse palvelun erikoisala.",helper_cv_required:"Täytä esittely ja kokemus.",helper_access_denied:"Palveluun ei ole käyttöoikeutta. Tarkista auttajan asema."},en:{invalid_profile_name:"Check your profile display name.",invalid_profile_city:"Select an available city.",invalid_profile_languages:"Check your profile languages.",invalid_services:"Select eligible services again.",invalid_specialty:"Select the required specialty.",helper_cv_required:"Complete your introduction and experience.",helper_access_denied:"You are not eligible for the selected service. Check your helper status."}}[locale];
        noticeToast(messages[error.code]||servicesCopy[locale].error,{error:true});
      }
      finally{target.disabled=false;updateServiceCount();}
      return;
    }
    const sendRepeat = e.target.dataset.sendRepeat && repeatTarget;
    if (e.target.dataset.nextDay) {
      const date = el("orderDate");
      date.stepUp();
    }
    const search = i === 31 || e.target.dataset.searchAlternatives || e.target.dataset.nextDay;
    if (i === 18 || i === 38 || search || e.target.dataset.book || sendRepeat) {
      const stamp = (id) =>
          resolveHelsinki(val("orderDate"), val(id), el("fold").checked),
        start = stamp("orderStart"),
        end = stamp("orderEnd");
      if (!start || !end || end <= start) throw Error("Europe/Helsinki");
      const categoryId=Number(val("orderCategory")),free=orderHelpMode==="free";
      if(!catalogueCategories().some(c=>c.id===categoryId&&catalogueAllowed(c))){noticeToast(catalogueCopy[locale].choose,{error:true});el("orderCatalogue").scrollIntoView({block:"start"});return;}
      const price=free?0:euroCents(el("labour").value.trim()),extra=free?0:euroCents(el("expenses").value.trim()||"0");
      if(price===null||(!free&&price<=0)||extra===null){noticeToast(catalogueCopy[locale].price,{error:true});return;}
      const specialty=readOrderSpecialty();
      if(cats.find(c=>c.id===Number(val("orderCategory")))?.specialty_kind&&!specialty){noticeToast(specialtyCopy[locale].choose,{error:true});return;}
      const description=el("orderDescription").value.trim();
      if(description.length<10||description.length>textLimit("order")){const input=el("orderDescription");input.focus();input.setCustomValidity(taskCopy[locale].invalid);input.reportValidity();input.setCustomValidity("");return;}
      const slot = {
        description,specialty,city: val("orderCity"),
        category: Number(val("orderCategory")),
        start,
        end,
      };
      if (search) {
        directoryTarget=null;paintDirectoryTarget();repeatTarget = null;
        el("repeatOrder").hidden = true;
        const matches = await api("search", {...slot,labour:price,reimbursement:extra,helpMode:orderHelpMode}),
          favs = await api("favourites"),
          holder = el("matches");
        holder.replaceChildren();
        if (!matches.length) {
          holder.textContent = repeatCopy[locale][7] + " ";
          const next = document.createElement("button");
          next.type = "button";
          next.dataset.nextDay = "1";
          next.textContent = {fi:"Hae seuraavalta päivältä",en:"Search the next day",ru:"Искать на следующий день"}[locale];
          holder.append(next);
        }
        for (const m of matches) {
          const div = document.createElement("p");
          const score = m.rating_count
            ? "★ " + new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(m.rating) + "/5 (" + m.rating_count + ")"
            : ratingCopy[locale][3];
          div.textContent = m.alias + " · " + m.city + " · " + score + " ";
          const fav = document.createElement("button"),
            on = favs.some((f) => f.helper === m.user);
          fav.dataset.fav = m.user;
          fav.dataset.enabled = String(!on);
          fav.textContent = t(on ? 36 : 35);
          const book = document.createElement("button");
          book.dataset.book = m.user;
          book.textContent = workflow[locale][7];
          div.append(publicCv(m),fav, book);
          holder.append(div);
        }
      } else {
        const amounts = {labour:price,expenses:extra};
        for (const name of free?[]:["labour", "expenses"]) {
          const input = el(name);
          amounts[name] = euroCents(input.value.trim() || (name === "expenses" ? "0" : ""));
          if (amounts[name] === null) {
            const options = input.closest("details");
            if (options) options.open = true;
            input.focus();
            input.setCustomValidity(priceLabels[locale][2]);
            input.reportValidity();
            input.setCustomValidity("");
            return;
          }
        }
        const target = sendRepeat || Number(e.target.dataset.book) || null;
        e.target.disabled = true;
        try {
          const created = await api("orders", {
            ...slot,
            labour: amounts.labour,
            reimbursement: amounts.expenses,
            helpMode:orderHelpMode,model:free?"free":val("model"),
            kind: target
              ? "planned"
              : i === 38
                ? "listing"
                : "urgent",
            audience: target ? "all" : val("audience"),
            target,
          });
          noticeToast(workflow[locale][8]+" № "+created.id,{dest:"orders"});
          navigateScreen("orders");
          directoryTarget=null;paintDirectoryTarget();repeatTarget = null;
          el("repeatOrder").hidden = true;
          el("matches").replaceChildren();el("orderDescription").value="";el("orderDescription").dispatchEvent(new Event("input"));markFormSaved("order");
        } catch (error) {
          if (error.code === "customer_occupied") {
            const message = error.message + (error.orderId ? " (#" + error.orderId + ")" : "");
            noticeToast(message,{error:true});
            const input = el("orderStart");
            input.focus();
            input.setCustomValidity(message);
            input.reportValidity();
            input.setCustomValidity("");
            return;
          }
          if (sendRepeat && error.code === "helper_unavailable") {
            el("repeatOrder").querySelector("p").textContent =
              error.message + " " + repeatCopy[locale][1];
            return;
          }
          throw error;
        } finally {
          e.target.disabled = false;
        }
      }
    }
    if (e.target.dataset.fav) {
      const enabled = e.target.dataset.enabled === "true";
      await api("favourites", {
        helper: Number(e.target.dataset.fav),
        enabled,
      });
      e.target.dataset.enabled = String(!enabled);
      e.target.textContent = t(enabled ? 36 : 35);
    }
    if(i===21){if(!permitDraftDiscard())return;await leaveForEntry(null);}
    if (me) await orders();
    // Ordinary successful actions and background refreshes need no global "Done" banner.
    el("status").textContent = "";
  } catch (err) {
    noticeToast(i===7&&entryRole&&err.status===401?entryCopy[locale].wrong:err.message,{error:true});
  }
};
async function leaveForEntry(role){
  chatUI.stopCalls();
  try{await api("logout",{});}catch(error){chatUI.resumeCalls();throw error;}
  pushEnabled=false;pushAccount=null;lastPushSync=0;
  clearOfflineSnapshot();offlineBoot=false;setOffline(false);me=null;stopLiveConnection();
  clearToasts();chatUI.discardDrafts();orderSnapshot="";lastOrderRows=[];selectedOrderTab=null;chatUnread=0;homeCounts={active:0,pending:0,incoming:0};
  activeScreen=activeNav="home";entryRole=role;history.replaceState(null,"",location.pathname+location.search);render();
}
for(const [,buttonId,menuId,selectId] of compactSettings){
  const button=el(buttonId),menu=el(menuId);
  button.addEventListener("click",()=>{
    const opening=menu.hidden;
    closeCompactMenus();closeBrandMenu();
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
el("brandMenuButton").addEventListener("click",()=>{
  if(!me)return;
  closeCompactMenus();
  const panel=el("brandMenu"),button=el("brandMenuButton");
  panel.hidden=!panel.hidden;
  button.setAttribute("aria-expanded",String(!panel.hidden));
});
el("brandMenu").addEventListener("click",event=>{
  const button=event.target.closest("button[data-nav]");
  if(button&&me)navigateScreen(button.dataset.nav);
});
document.addEventListener("click",event=>{
  if(!el("brandMenu").hidden&&!event.target.closest(".brand-menu-wrap"))closeBrandMenu();
  if(!event.target.closest(".header-settings"))closeCompactMenus();
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"){
    if(!el("brandMenu").hidden){closeBrandMenu();el("brandMenuButton").focus();}
    const open=compactSettings.find(([, ,menuId])=>!el(menuId).hidden);
    if(open){closeCompactMenus();el(open[1]).focus();}
  }
});
window.addEventListener("popstate",()=>{if(me)navigateScreen(screenFromLocation(),{historyMode:"none"});});
window.addEventListener("hashchange",()=>{if(me){const next=screenFromLocation();if(activeScreen!==next||next==="helper-profile")navigateScreen(next,{historyMode:"none"});}});
let liveSocket=null,liveReconnect=null,liveRenew=null,liveDelay=1000,syncTimer=null,syncRunning=false,syncAgain=false;
function stopLiveConnection(){
  clearTimeout(liveReconnect);clearTimeout(liveRenew);liveReconnect=liveRenew=null;
  const ws=liveSocket;liveSocket=null;if(ws)try{ws.close();}catch{}
}
function ensureLiveConnection(){
  if(!me||offlineMode||navigator.onLine===false||document.hidden||location.protocol!=="https:"||!("WebSocket" in window)||liveSocket||liveReconnect)return;
  let socket;
  try{socket=new WebSocket("wss://"+location.host+"/api/live");}catch{return;}
  liveSocket=socket;
  socket.onopen=()=>{
    if(socket!==liveSocket)return;
    liveDelay=1000;
    clearTimeout(liveRenew);
    // Reauthorize regularly so a previously valid socket cannot outlive its login indefinitely.
    liveRenew=setTimeout(()=>{if(socket===liveSocket)socket.close();},240000);
    requestLiveSync();checkRelease();
  };
  socket.onmessage=event=>{if(socket===liveSocket&&event.data==="changed"){requestLiveSync();checkRelease();}};
  socket.onerror=()=>{try{socket.close();}catch{}};
  socket.onclose=()=>{
    if(socket!==liveSocket)return;
    liveSocket=null;clearTimeout(liveRenew);liveRenew=null;
    if(!me||document.hidden)return;
    const delay=liveDelay;liveDelay=Math.min(liveDelay*2,30000);
    liveReconnect=setTimeout(()=>{liveReconnect=null;ensureLiveConnection();},delay);
    requestLiveSync();
  };
}
function requestLiveSync(){
  if(!me||offlineMode||navigator.onLine===false||document.hidden)return;
  if(syncRunning){syncAgain=true;return;}
  if(syncTimer)return;
  syncTimer=setTimeout(async()=>{
    syncTimer=null;if(!me||document.hidden)return;
    syncRunning=true;
    try{
      const edit=document.querySelector(".order-time-editor:not([hidden])");
      await Promise.allSettled([refreshBusinessAccess(),refreshSiteFeedback(),chatUI.refresh(),edit?Promise.allSettled([refreshWallet(),refreshUnread()]):orders(true)]);
    }finally{
      syncRunning=false;
      if(syncAgain){syncAgain=false;requestLiveSync();}
    }
  },100);
}
async function restoreConnection(){
  if(sessionCheck||document.hidden||navigator.onLine===false)return;
  sessionCheck=(async()=>{
    try{
      if(!me){await refresh();return;}
      const current=await api("me");
      if(offlineMode)return;
      if(offlineBoot||current.id!==me.id||current.pilot_role!==me.pilot_role){clearToasts();orderSnapshot="";await refresh();return;}
      applyBusinessAccess(current);me=current;showCurrentRole();ensureLiveConnection();requestLiveSync();checkRelease();
    }catch(error){
      if(error.status===401){clearOfflineSnapshot();setOffline(false);me=null;stopLiveConnection();render();noticeToast(offlineWords().expired,{error:true});}
      // A network failure never means that the user has signed out.
    }
  })().finally(()=>{sessionCheck=null;});
  return sessionCheck;
}
try {
  if (location.protocol === "https:" && navigator.onLine!==false) {
    try{pilotRole=(await api("pilot-role")).role;}catch{}
  }
  await refresh();
} catch {if(!el("bottomNav"))render();if(!me&&(navigator.onLine===false||offlineMode))noticeToast(offlineWords().missing,{error:true});}
checkRelease();

if("serviceWorker" in navigator){
  if(location.protocol==="https:"){
    const warm=()=>navigator.serviceWorker.ready.then(registration=>registration.active?.postMessage({type:"apukaveri-warm-shell",version:installedRelease})).catch(()=>{});
    navigator.serviceWorker.addEventListener("controllerchange",warm);
    navigator.serviceWorker.register("/pilot-push.js").then(registration=>{registration.update().catch(()=>{});return warm();}).catch(()=>{});
  }else if(location.protocol!=="https:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
}

function pollUnread(){
  if(document.hidden){stopLiveConnection();clearToasts();return;}
  if(navigator.onLine===false){setOffline(true);return;}
  if(offlineMode){restoreConnection();return;}
  if(!me)return;
  ensureLiveConnection();requestLiveSync();checkRelease();syncPhonePush().catch(()=>{});
}
document.addEventListener("visibilitychange",pollUnread);
window.addEventListener("focus",pollUnread);
window.addEventListener("online",pollUnread);
window.addEventListener("offline",()=>{setOffline(true);stopLiveConnection();if(me)toast({icon:"!",title:toastWords().connection,body:toastWords().retry,error:true});});
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",event=>{
  if(event.data?.type==="apukaveri-changed")requestLiveSync();
});
let lastFallback=0;
setInterval(()=>{
  if(document.hidden||navigator.onLine===false)return;
  if(offlineMode){restoreConnection();return;}
  if(!me)return;
  ensureLiveConnection();checkRelease();
  const interval=liveSocket?.readyState===1?30000:5000;
  if(Date.now()-lastFallback>=interval){lastFallback=Date.now();requestLiveSync();}
},5000);
