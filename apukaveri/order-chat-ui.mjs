import {copyDefaultPolicy,readPolicy,detectTextLanguage} from "./translation-policy.mjs";
import {displayThumbnail,hasAvatar,avatarPreviewButton,uploadAvatarPhoto} from "./profile-tools.mjs";
import {volunteerIcon} from "./service-categories.mjs";
const chatListCopy={
 ru:{all:"Все",active:"Активные",unread:"Непрочитанные",waiting:"Ожидают ответа",closed:"Закрытые",disputes:"Споры",search:"Поиск по чатам",empty:"Нет подходящих чатов",open:"Заказ открыт",clarify:"Уточнение",offerClosed:"Предложение закрыто",complete:"Завершено",cancelled:"Отменён",dispute:"Спор",resolved:"Спор решён",pending:"Ожидает ответа",messages:"Сообщений",unreadCount:"Непрочитанных",rating:"Рейтинг",yesterday:"Вчера"},
 fi:{all:"Kaikki",active:"Aktiiviset",unread:"Lukemattomat",waiting:"Odottaa vastausta",closed:"Suljetut",disputes:"Riidat",search:"Hae keskusteluja",empty:"Ei sopivia keskusteluja",open:"Tilaus avoinna",clarify:"Tarkennus",offerClosed:"Tarjous suljettu",complete:"Valmis",cancelled:"Peruttu",dispute:"Riita",resolved:"Riita ratkaistu",pending:"Odottaa vastausta",messages:"Viestejä",unreadCount:"Lukemattomia",rating:"Arvosana",yesterday:"Eilen"},
 en:{all:"All",active:"Active",unread:"Unread",waiting:"Awaiting reply",closed:"Closed",disputes:"Disputes",search:"Search chats",empty:"No matching chats",open:"Order open",clarify:"Clarification",offerClosed:"Offer closed",complete:"Completed",cancelled:"Cancelled",dispute:"Dispute",resolved:"Dispute resolved",pending:"Awaiting reply",messages:"Messages",unreadCount:"Unread",rating:"Rating",yesterday:"Yesterday"}
};
function chatListState(item){if(item.preliminary)return item.can_write?"clarify":"offerClosed";if(item.dispute_status==="open")return "dispute";if(item.dispute_status==="resolved")return "resolved";if(item.cancelled)return "cancelled";if(item.completed)return "complete";if(item.pending_reply)return "pending";return "open";}

// Private order chat. DOM is independent of the order list so polling never destroys drafts.
const copy = {
 ru:{pre:"Уточнение до принятия",preHint:"Переписка не резервирует заказ и не означает согласие на работу.",preClosed:"Предложение закрыто. История переписки сохранена.",ask:"Написать заказчику",askHelper:"Написать исполнителю",title:"Сообщения",open:"Открыть чат",move:"Предложить другое время",cancel:"Предложить отмену заказа",back:"Все сообщения",empty:"Пока нет согласованных заказов",noMessages:"Начните общение",placeholder:"Написать сообщение…",send:"Отправить",reason:"Причина или комментарий",accept:"Согласиться",reject:"Отклонить",withdraw:"Отозвать предложение",pending:"Ожидает ответа",accepted:"Согласовано",rejected:"Отклонено",withdrawn:"Отозвано",expired:"Срок истёк",old:"Текущее время",new:"Предложенное время",moveTitle:"Предложение изменить время",cancelTitle:"Предложение отменить заказ",notice:"До согласия второй стороны действуют прежние условия.",cancelHint:"При согласии обеих сторон до начала работы резерв снимается или тестовые средства возвращаются.",readOnly:"Заказ закрыт. Переписка доступна для чтения.",error:"Не удалось выполнить действие. Проверьте состояние заказа.",hold:"Действующий резерв карты не покрывает новое время. Выберите более ранний срок или обратитесь к администратору.",conflict:"Новое время пересекается с другим заказом.",unavailable:"Исполнитель недоступен в выбранное время.",invalid:"Укажите корректное время в будущем.",locked:"Заказ изменился или уже закрыт. Обновите переписку.",startDate:"Дата начала",startTime:"Время начала",endDate:"Дата окончания",endTime:"Время окончания",fold:"Второе время при переводе часов",submit:"Отправить предложение",close:"Закрыть",older:"Более ранние сообщения",read:"Прочитано",support:"Обратиться к администратору",supportConfirm:"Отправить администратору запрос на рассмотрение? Он сможет прочитать переписку этого заказа.",supportSent:"Запрос администратору отправлен.",cancelled:"Отменён",order:"Заказ",you:"Вы"},
 fi:{pre:"Keskustelu ennen hyväksyntää",preHint:"Viestit eivät varaa tilausta eivätkä tarkoita työn hyväksymistä.",preClosed:"Tarjous suljettu. Keskustelu säilyy.",ask:"Kirjoita tilaajalle",askHelper:"Kirjoita auttajalle",title:"Viestit",open:"Avaa keskustelu",move:"Ehdota uutta aikaa",cancel:"Ehdota peruutusta",back:"Kaikki viestit",empty:"Ei sovittuja tilauksia",noMessages:"Aloita keskustelu",placeholder:"Kirjoita viesti…",send:"Lähetä",reason:"Syy tai kommentti",accept:"Hyväksy",reject:"Hylkää",withdraw:"Peru ehdotus",pending:"Odottaa vastausta",accepted:"Sovittu",rejected:"Hylätty",withdrawn:"Peruttu",expired:"Vanhentunut",old:"Nykyinen aika",new:"Ehdotettu aika",moveTitle:"Ehdotus ajan muuttamisesta",cancelTitle:"Peruutusehdotus",notice:"Alkuperäiset ehdot ovat voimassa, kunnes toinen osapuoli hyväksyy.",cancelHint:"Ennen työn alkua yhteinen peruutus vapauttaa katevarauksen tai palauttaa testivarat.",readOnly:"Tilaus on suljettu. Viestit ovat luettavissa.",error:"Toiminto epäonnistui. Tarkista tilauksen tila.",hold:"Kortin katevaraus ei kata uutta aikaa. Valitse aiempi aika tai ota yhteyttä ylläpitoon.",conflict:"Uusi aika on päällekkäinen toisen tilauksen kanssa.",unavailable:"Auttaja ei ole vapaa valittuna aikana.",invalid:"Valitse kelvollinen tuleva aika.",locked:"Tilaus muuttui tai suljettiin. Päivitä keskustelu.",startDate:"Alkamispäivä",startTime:"Alkamisaika",endDate:"Päättymispäivä",endTime:"Päättymisaika",fold:"Myöhempi aika kellonsiirrossa",submit:"Lähetä ehdotus",close:"Sulje",older:"Aiemmat viestit",read:"Luettu",support:"Ota yhteyttä ylläpitoon",supportConfirm:"Lähetetäänkö tukipyyntö? Ylläpito voi lukea tämän tilauksen viestit.",supportSent:"Tukipyyntö lähetetty.",cancelled:"Peruttu",order:"Tilaus",you:"Sinä"},
 en:{pre:"Discuss before accepting",preHint:"Messages do not reserve the order or accept the work.",preClosed:"Offer closed. Conversation history is retained.",ask:"Message customer",askHelper:"Message helper",title:"Messages",open:"Open chat",move:"Propose another time",cancel:"Propose cancellation",back:"All messages",empty:"No agreed orders yet",noMessages:"Start the conversation",placeholder:"Write a message…",send:"Send",reason:"Reason or comment",accept:"Agree",reject:"Decline",withdraw:"Withdraw proposal",pending:"Waiting for reply",accepted:"Agreed",rejected:"Declined",withdrawn:"Withdrawn",expired:"Expired",old:"Current time",new:"Proposed time",moveTitle:"Time change proposal",cancelTitle:"Cancellation proposal",notice:"Original terms apply until the other party agrees.",cancelHint:"Mutual cancellation before work starts releases the card hold or refunds test funds.",readOnly:"Order closed. Conversation is read-only.",error:"Action failed. Check the order status.",hold:"The card hold does not cover the new time. Choose an earlier time or contact support.",conflict:"The new time overlaps another order.",unavailable:"The helper is unavailable at the selected time.",invalid:"Choose a valid future time.",locked:"The order changed or is closed. Refresh the conversation.",startDate:"Start date",startTime:"Start time",endDate:"End date",endTime:"End time",fold:"Later time during clock change",submit:"Send proposal",close:"Close",older:"Earlier messages",read:"Read",support:"Contact administrator",supportConfirm:"Send a support request? The administrator can read this order conversation.",supportSent:"Support request sent.",cancelled:"Cancelled",order:"Order",you:"You"}
};
const disputeCopy={
 ru:{open:"Открыть спор",title:"Спор по заказу",why:"Причина спора",description:"Что произошло? Опишите ситуацию.",request:"Желаемое решение",submit:"Отправить спор администратору",sent:"Спор открыт. Обе стороны уведомлены.",active:"Спор рассматривается",resolved:"Спор рассмотрен",frozen:"Пока спор открыт, оплата и подтверждение работы приостановлены. Администрация увидит переписку.",admin:"Администрация Apukaveri",not_done:"Работа не выполнена",quality:"Ненадлежащее качество",no_show:"Сторона не явилась",payment:"Проблема с оплатой",conditions:"Нарушение договорённостей",conduct:"Недопустимое поведение",other:"Другое",full_refund:"Полный возврат",partial_refund:"Частичный возврат",payment_request:"Оплата выполненной работы",other_request:"Другое решение",refund:"Возврат заказчику",earning:"Выплата исполнителю",fee:"Комиссия",test:"Тестовые средства"},
 fi:{open:"Avaa riita",title:"Tilausta koskeva riita",why:"Riidan syy",description:"Kuvaile tapahtunutta.",request:"Toivottu ratkaisu",submit:"Lähetä riita ylläpidolle",sent:"Riita avattu. Molemmille ilmoitettu.",active:"Riita käsittelyssä",resolved:"Riita ratkaistu",frozen:"Maksu ja työn vahvistus keskeytetään riidan ajaksi. Ylläpito näkee keskustelun.",admin:"Apukaverin ylläpito",not_done:"Työtä ei tehty",quality:"Puutteellinen laatu",no_show:"Osapuoli ei saapunut",payment:"Maksuongelma",conditions:"Sopimusta rikottu",conduct:"Sopimaton käytös",other:"Muu",full_refund:"Täysi palautus",partial_refund:"Osittainen palautus",payment_request:"Maksu tehdystä työstä",other_request:"Muu ratkaisu",refund:"Palautus tilaajalle",earning:"Maksu auttajalle",fee:"Palvelumaksu",test:"Testivarat"},
 en:{open:"Open dispute",title:"Order dispute",why:"Reason for dispute",description:"Describe what happened.",request:"Requested outcome",submit:"Submit dispute to administrator",sent:"Dispute opened. Both parties notified.",active:"Dispute under review",resolved:"Dispute resolved",frozen:"Payment and completion are paused during the dispute. The administrator can read the conversation.",admin:"Apukaveri administration",not_done:"Work not performed",quality:"Unsatisfactory quality",no_show:"Party did not arrive",payment:"Payment problem",conditions:"Agreement not followed",conduct:"Inappropriate conduct",other:"Other",full_refund:"Full refund",partial_refund:"Partial refund",payment_request:"Payment for completed work",other_request:"Other outcome",refund:"Refund to customer",earning:"Payment to helper",fee:"Service fee",test:"Test funds"}
};
const negotiationCopy={"ru":{"submit":"Отправить предложение","sent":"Предложение отправлено другой стороне.","frozen":"Оплата и завершение приостановлены до согласия сторон.","requestedAmount":"Сумма возврата, €","paidAmount":"Оплачено или зарезервировано","invalidAmount":"Введите допустимую сумму с точностью до цента.","noPayment":"Электронная оплата не зарегистрирована. Опишите требование словами.","negotiating":"Переговоры между сторонами","escalated":"Передано администрации","round":"Попытка","waiting":"Ожидается ответ другой стороны","accept":"Принять предложение","reject":"Отклонить","counter":"Встречное предложение","sendCounter":"Отправить встречное предложение","rejectLast":"Отклонить и передать администратору","accepted":"Принято","rejected":"Отклонено","pending":"Ожидает ответа","noMoney":"Без автоматических финансовых действий","notAvailable":"Автоматическое распределение этих средств недоступно. Можно предложить другое решение.","confirmAccept":"Принять предложение и завершить спор на этих условиях?","confirmReject":"Отклонить предложение?","mutual":"Спор решён по взаимному согласию","negotiationHint":"До трёх предложений. После третьего отказа спор автоматически передаётся администратору.","note":"Обоснование предложения","decision":"Предложение","you":"Вы","otherSide":"Другая сторона"},"fi":{"submit":"Lähetä ehdotus","sent":"Ehdotus lähetetty toiselle osapuolelle.","frozen":"Maksu ja työn vahvistus keskeytetään sopimukseen asti.","requestedAmount":"Palautussumma, €","paidAmount":"Maksettu tai varattu","invalidAmount":"Anna sallittu summa sentin tarkkuudella.","noPayment":"Sähköistä maksua ei ole kirjattu. Kuvaile pyyntö.","negotiating":"Osapuolten neuvottelu","escalated":"Siirretty ylläpidolle","round":"Kierros","waiting":"Odotetaan toisen osapuolen vastausta","accept":"Hyväksy ehdotus","reject":"Hylkää","counter":"Vastaehdotus","sendCounter":"Lähetä vastaehdotus","rejectLast":"Hylkää ja siirrä ylläpidolle","accepted":"Hyväksytty","rejected":"Hylätty","pending":"Odottaa vastausta","noMoney":"Ei automaattisia maksutoimia","notAvailable":"Automaattinen maksujako ei ole mahdollinen. Ehdota muuta ratkaisua.","confirmAccept":"Hyväksytäänkö ehdotus ja ratkaistaanko riita?","confirmReject":"Hylätäänkö ehdotus?","mutual":"Riita ratkaistu yhteisymmärryksessä","negotiationHint":"Enintään kolme ehdotusta. Kolmannen hylkäyksen jälkeen riita siirtyy ylläpidolle.","note":"Ehdotuksen perustelu","decision":"Ehdotus","you":"Sinä","otherSide":"Toinen osapuoli"},"en":{"submit":"Send proposal","sent":"Proposal sent to the other party.","frozen":"Payment and completion are paused until agreement.","requestedAmount":"Refund amount, €","paidAmount":"Paid or reserved","invalidAmount":"Enter a valid amount to the nearest cent.","noPayment":"No electronic payment recorded. Describe your request.","negotiating":"Negotiation between parties","escalated":"Escalated to administration","round":"Attempt","waiting":"Awaiting the other party's reply","accept":"Accept proposal","reject":"Reject","counter":"Counteroffer","sendCounter":"Send counteroffer","rejectLast":"Reject and escalate to admin","accepted":"Accepted","rejected":"Rejected","pending":"Awaiting reply","noMoney":"No automatic financial action","notAvailable":"Automatic settlement is unavailable. Propose another outcome.","confirmAccept":"Accept the proposal and resolve the dispute on these terms?","confirmReject":"Reject the proposal?","mutual":"Resolved by mutual agreement","negotiationHint":"Up to three proposals. After the third rejection the case goes to administration.","note":"Reason for proposal","decision":"Proposal","you":"You","otherSide":"Other party"}};

// A missing monetary request is not the same as a zero-euro loss.
export function disputeAmountLines(locale,original,current,settled){
 const labels=({ru:["Первоначальная сумма возврата","Последнее предложение о возврате","Утверждённая сумма решения","Не указана / без автоматического возврата"],fi:["Alkuperäinen palautuspyyntö","Viimeisin palautusehdotus","Päätöksen summa","Ei ilmoitettu / ei automaattista palautusta"],en:["Original refund request","Latest refund proposal","Recorded decision amount","Not specified / no automatic refund"]})[locale]||["Original refund request","Latest refund proposal","Recorded decision amount","Not specified / no automatic refund"];
 const format=v=>Number.isSafeInteger(v)&&v>=0?new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(v/100):labels[3];
 return [labels[0]+": "+format(original),labels[1]+": "+format(current),...(settled!=null?[labels[2]+": "+format(settled)]:[])];
}
const evidenceLinkCopy={
 ru:{label:"Ссылка на PDF, чек или видео (необязательно)",hint:"Google Drive, Dropbox, OneDrive или iCloud. Предоставьте доступ только другой стороне и администрации при рассмотрении спора. Ссылка не заменяет оригинал: внешний файл может быть изменён или удалён. Сохраните оригинал.",open:"Открыть внешний материал",warning:"Внешний файл не хранится и не проверяется Apukaveri. Не вводите пароли по подозрительным ссылкам.",invalid:"Введите HTTPS-ссылку на поддерживаемый файлообменник.",statement:"Пояснение / ссылка"},
 fi:{label:"Linkki PDF-tiedostoon, kuittiin tai videoon (valinnainen)",hint:"Google Drive, Dropbox, OneDrive tai iCloud. Jaa käyttöoikeus vain vastapuolelle ja riitaa käsittelevälle ylläpidolle. Ulkoista tiedostoa voi muuttaa tai poistaa. Säilytä alkuperäinen.",open:"Avaa ulkoinen aineisto",warning:"Apukaveri ei säilytä eikä tarkista ulkoista tiedostoa. Älä anna salasanoja epäilyttävillä sivuilla.",invalid:"Anna tuetun tiedostopalvelun HTTPS-linkki.",statement:"Selvitys / linkki"},
 en:{label:"Link to PDF, receipt or video (optional)",hint:"Google Drive, Dropbox, OneDrive or iCloud. Grant access only to the other party and the administration handling the dispute. External files may be changed or deleted. Keep the original.",open:"Open external evidence",warning:"Apukaveri does not store or verify this external file. Never enter passwords on suspicious pages.",invalid:"Enter an HTTPS sharing link from a supported service.",statement:"Statement / link"}
};
const directEvidenceCopy={
 ru:{label:"Загрузить оригинал документа, фото или видео",hint:"PDF, JPG, PNG — до 2 МБ; MP4, MOV, WebM — до 5 МБ. До 15 МБ на спор. Выберите один оригинал или обычную фотографию. Крупные файлы можно прикрепить ссылкой.",download:"Скачать оригинал",bad:"Недопустимый формат или размер файла.",unavailable:"Хранилище оригиналов пока недоступно. Попробуйте позже.",warning:"Файл предоставлен участником спора и не проверен антивирусом.",upload:"Загрузка файла…",file:"Файл"},
 fi:{label:"Lataa alkuperäinen asiakirja, kuva tai video",hint:"PDF, JPG, PNG enintään 2 Mt; MP4, MOV, WebM enintään 5 Mt. Riitaa kohti enintään 15 Mt. Valitse alkuperäinen tiedosto tai tavallinen kuva. Suurempia tiedostoja voi liittää linkillä.",download:"Lataa alkuperäinen",bad:"Tiedostomuoto tai koko ei kelpaa.",unavailable:"Tiedostotallennus ei ole tällä hetkellä käytettävissä.",warning:"Osapuolen toimittamaa tiedostoa ei ole tarkistettu virusten varalta.",upload:"Lähetetään tiedostoa…",file:"Tiedosto"},
 en:{label:"Upload original document, photo or video",hint:"PDF, JPG, PNG up to 2 MB; MP4, MOV, WebM up to 5 MB. 15 MB per dispute. Select an original file or a regular photo. Use a link for larger files.",download:"Download original",bad:"Invalid file type or size.",unavailable:"Original file storage is currently unavailable. Try again later.",warning:"This file was supplied by a party and has not been malware-scanned.",upload:"Uploading file…",file:"File"}
};
const evidenceMime=Object.freeze({pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",mp4:"video/mp4",mov:"video/quicktime",webm:"video/webm"});
function originalFileType(file){
 const mime=evidenceMime[file.name.split(".").pop().toLowerCase()];
 return mime&&(!file.type||file.type===mime||file.type==="application/octet-stream")&&file.size>0&&file.size<=(mime.startsWith("video/")?5:2)*1048576&&file.name.length<=120?mime:null;
}
function readOriginalFile(file,mime){
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error("file"));reader.onabort=()=>reject(Error("file"));reader.onload=()=>{const value=String(reader.result),comma=value.indexOf(",");if(comma<0)return reject(Error("file"));resolve({name:file.name,mime,base64:value.slice(comma+1)});};reader.readAsDataURL(file);});
}
function evidenceLinkUrl(value){
 if(typeof value!=="string"||value.length>2048)return null;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&["drive.google.com","docs.google.com","dropbox.com","www.dropbox.com","1drv.ms","onedrive.live.com","icloud.com","www.icloud.com"].includes(u.hostname)?u:null;}catch{return null;}
}
// Evidence is loaded only on explicit request; no private payload in chat polling.
export function disputeEvidencePanel({api,locale,id,customer,provider,viewer,admin=false,open=false}){
 const w=({ru:["Доказательства сторон","Загрузить / обновить доказательства","Нет приложенных материалов","Заказчик","Исполнитель","Пояснение","Фотография / скриншот","Открыть материал","Добавить доказательство","Опишите, что подтверждает материал. Если доказательств нет — объясните почему.","Выбрать фотографию (необязательно)","Отправить доказательство","Материал сохранён","Не удалось загрузить или отправить материал. Проверьте лимит и доступ.","До 10 материалов от каждой стороны. Отправленные материалы нельзя изменять. Они не подтверждают ущерб автоматически.","Обрабатывается…"],fi:["Osapuolten todisteet","Lataa / päivitä todisteet","Ei liitteitä","Tilaaja","Auttaja","Selvitys","Kuva / kuvakaappaus","Avaa aineisto","Lisää todiste","Kuvaile, mitä aineisto osoittaa. Jos todisteita ei ole, kerro miksi.","Valitse kuva (valinnainen)","Lähetä todiste","Aineisto tallennettu","Aineiston lataus tai lähetys epäonnistui. Tarkista käyttöoikeus ja raja.","Enintään 10 aineistoa kummaltakin. Lähetettyä aineistoa ei voi muuttaa. Aineisto ei yksin osoita vahinkoa.","Käsitellään…"],en:["Evidence from both parties","Load / refresh evidence","No evidence attached","Customer","Helper","Statement","Photo / screenshot","Open evidence","Add evidence","Explain what this evidence shows. If unavailable, explain why.","Choose photo (optional)","Submit evidence","Evidence saved","Could not load or submit evidence. Check access and limits.","Up to 10 items per party. Submitted items cannot be edited. Evidence does not automatically establish loss.","Processing…"]})[locale];
 const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const linkWords=evidenceLinkCopy[locale],directWords=directEvidenceCopy[locale];
 const root=n("details",null,"dispute-evidence-panel"),summary=n("summary",w[0]),body=n("div"),items=n("div"),status=n("p");status.setAttribute("role","status");root.append(summary,body);
 const path=admin?"admin/disputes/evidence":"chat/dispute/evidence",query=path+"?id="+encodeURIComponent(id);
 const button=(label,fn)=>{const b=n("button",label);b.type="button";b.onclick=async()=>{b.disabled=true;try{await fn();}catch{status.textContent=w[13];}finally{b.disabled=false;}};return b;};
 async function load(){const list=await api(query);items.replaceChildren();if(!list.length)items.append(n("p",w[2]));for(const row of list){const card=n("div",null,"dispute-evidence-item"),who=row.sender===customer?w[3]:row.sender===provider?w[4]:"#"+row.sender;card.append(n("strong",who+" · "+(row.kind==="photo"?w[6]:linkWords.statement)),n("p",new Date(row.created).toLocaleString(locale,{timeZone:"Europe/Helsinki"})));const view=n("div");const show=button(w[7],async()=>{const data=await api(query+"&evidence="+encodeURIComponent(row.id));if(!card.isConnected)return;view.replaceChildren(n("p",data.note));if(data.file&&typeof data.file.name==="string"&&Number.isSafeInteger(data.file.size)){const a=n("a",directWords.download);a.href="/api/"+query+"&evidence="+encodeURIComponent(row.id)+"&download=1";a.target="_blank";a.rel="noopener noreferrer";view.append(n("p",directWords.file+": "+data.file.name+" · "+new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(data.file.size/1048576)+" MB"),a,n("p",directWords.warning));}const external=evidenceLinkUrl(data.link);if(external){const a=n("a",linkWords.open+" · "+external.hostname);a.href=external.href;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";view.append(a,n("p",linkWords.warning));}if(typeof data.jpeg==="string"&&/^[A-Za-z0-9+/]+={0,2}$/.test(data.jpeg)){const img=n("img");img.src="data:image/jpeg;base64,"+data.jpeg;img.alt=w[6];img.style.cssText="max-width:100%;max-height:60vh;object-fit:contain;display:block;border-radius:8px";view.append(img);}});card.append(show,view);items.append(card);}}
 body.append(button(w[1],load),items,status);root.addEventListener("toggle",()=>{if(root.open)load().catch(()=>status.textContent=w[13]);else items.replaceChildren();});
 if(!admin&&open){const heading=n("strong",w[8]),note=n("textarea");note.maxLength=1000;note.rows=3;note.placeholder=w[9];note.setAttribute("aria-label",w[9]);const label=n("label",w[10]),file=n("input");file.type="file";file.accept="image/png,image/jpeg,image/webp";label.append(file);const originalLabel=n("label",directWords.label),original=n("input");original.type="file";original.accept=".pdf,.jpg,.jpeg,.png,.mp4,.mov,.webm";original.setAttribute("aria-label",directWords.label);originalLabel.append(original);const linkLabel=n("label",linkWords.label),link=n("input");link.type="url";link.maxLength=2048;link.placeholder="https://";link.autocomplete="off";link.spellcheck=false;link.setAttribute("aria-label",linkWords.label);linkLabel.append(link);const preview=n("img");preview.hidden=true;preview.alt=w[6];preview.style.cssText="max-width:100%;max-height:180px;object-fit:contain";let jpeg=null,version=0,processing=false;
  original.onchange=()=>{++version;jpeg=null;processing=false;file.value="";preview.hidden=true;preview.removeAttribute("src");const picked=original.files?.[0];if(picked&&!originalFileType(picked)){original.value="";status.textContent=directWords.bad;}else status.textContent="";};
  file.onchange=async()=>{original.value="";const current=++version;jpeg=null;preview.hidden=true;preview.removeAttribute("src");processing=!!file.files?.[0];if(!processing)return;status.textContent=w[15];try{const p=await uploadAvatarPhoto(file.files[0]);if(current!==version)return;jpeg=p.jpeg;preview.src="data:image/jpeg;base64,"+jpeg;preview.hidden=false;status.textContent="";}catch{if(current===version){status.textContent=w[13];file.value="";}}finally{if(current===version)processing=false;}};
  body.append(heading,n("p",w[14]),note,originalLabel,n("p",directWords.hint),label,preview,linkLabel,n("p",linkWords.hint),button(w[11],async()=>{if(processing||note.value.trim().length<3){note.focus();return;}const external=link.value.trim();if(external&&!evidenceLinkUrl(external)){status.textContent=linkWords.invalid;link.focus();return;}const picked=original.files?.[0],mime=picked?originalFileType(picked):null;if(picked&&!mime){status.textContent=directWords.bad;return;}const payload={id,note:note.value.trim(),...(jpeg?{jpeg}:{}),...(external?{link:external}:{})};for(const e of [note,file,original,link])e.disabled=true;try{if(picked){status.textContent=directWords.upload;payload.file=await readOriginalFile(picked,mime);}await api(path,payload);}catch(error){if(error.code==="invalid_evidence_link"){status.textContent=linkWords.invalid;return;}if(error.code==="invalid_evidence_file"){status.textContent=directWords.bad;return;}if(error.code==="evidence_storage_unavailable"){status.textContent=directWords.unavailable;return;}throw error;}finally{for(const e of [note,file,original,link])e.disabled=false;}note.value="";file.value="";original.value="";link.value="";jpeg=null;preview.hidden=true;preview.removeAttribute("src");status.textContent=w[12];await load();}));}
 return root;
}
const disputeStages={
 ru:["Спор рассматривает администрация","Ожидайте официального решения. Вы можете дополнить переписку. Ваше подтверждение сейчас не требуется.","Ожидается ответ заказчика","Ожидается ответ исполнителя","Ожидается встречное предложение заказчика","Ожидается встречное предложение исполнителя","От вас сейчас не требуется действие.","Примите или отклоните последнее предложение.","Отправьте встречное предложение.","Стадия требует уточнения","Обновите данные. Сообщение в чате не является официальным решением.","Спор разрешён","Официальное решение сохранено."," Автоматический возврат или выплата не зафиксированы.","Посмотреть спор","Ответить по спору","Посмотреть решение"],
 fi:["Ylläpito käsittelee riitaa","Odota virallista päätöstä. Voit täydentää keskustelua. Vahvistustasi ei tarvita nyt.","Odotetaan tilaajan vastausta","Odotetaan auttajan vastausta","Odotetaan tilaajan vastaehdotusta","Odotetaan auttajan vastaehdotusta","Sinulta ei nyt tarvita toimia.","Hyväksy tai hylkää viimeisin ehdotus.","Lähetä vastaehdotus.","Vaihe on selvitettävä","Päivitä tiedot. Viesti ei ole virallinen päätös.","Riita ratkaistu","Virallinen päätös on tallennettu."," Automaattista palautusta tai maksua ei ole kirjattu.","Katso riita","Vastaa riitaan","Katso päätös"],
 en:["Administration is reviewing the dispute","Wait for the official decision. You can add information in chat. No confirmation is required from you now.","Waiting for customer response","Waiting for helper response","Waiting for customer counteroffer","Waiting for helper counteroffer","No action is required from you now.","Accept or decline the latest offer.","Send a counteroffer.","Dispute stage needs clarification","Refresh the data. A chat message is not an official decision.","Dispute resolved","The official decision is recorded."," No automatic refund or payout is recorded.","View dispute","Respond to dispute","View decision"]
};
const paidStatusCopy={
 ru:{pending:"Решение принято — возврат ожидается",done:"Возврат выполнен",denied:"В возврате отказано",amount:"Сумма решения",returned:"Зачислено в тестовый кошелёк заказчика",debt:"Осталось возместить",fee:"Возврат комиссии",damage:"Компенсация ущерба (тест)",refund:"Возврат оплаты (тест)",hint:"Сумма решения и фактический возврат учитываются отдельно."},
 fi:{pending:"Päätös tehty – palautus kesken",done:"Palautus tehty",denied:"Palautus hylätty",amount:"Päätöksen summa",returned:"Hyvitetty tilaajan testilompakkoon",debt:"Korvausta jäljellä",fee:"Palvelumaksun palautus",damage:"Vahingonkorvaus (testi)",refund:"Maksun palautus (testi)",hint:"Päätös ja toteutunut palautus kirjataan erikseen."},
 en:{pending:"Decision recorded — refund outstanding",done:"Refund completed",denied:"Refund declined",amount:"Decision amount",returned:"Credited to customer test wallet",debt:"Outstanding compensation",fee:"Service fee refund",damage:"Damage compensation (test)",refund:"Payment refund (test)",hint:"The award and actual refund are recorded separately."}
};
export function paidDisputeDetails(row,locale){
 if(row.paid_amount==null)return null;
 const c=paidStatusCopy[locale]||paidStatusCopy.fi,money=v=>new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(v/100);
 return {title:row.paid_kind==="reject"?c.denied:row.paid_debt>0?c.pending:c.done,hint:c.hint,lines:[row.paid_kind==="reject"?c.denied:row.paid_kind==="damage"?c.damage:c.refund,c.amount+": "+money(row.paid_amount),c.returned+": "+money(row.paid_returned),c.debt+": "+money(row.paid_debt),...(row.paid_fee_credit!=null?[c.fee+": "+money(row.paid_fee_credit)]:[])]};
}
export function disputeStage(row,my,locale){
 const c=disputeStages[locale]||disputeStages.fi;
 const result=(key,title,hint)=>({key,title,hint,button:c[key==="resolved"?16:key==="yourReply"||key==="yourCounter"?15:14]});
 if(row.dispute_status==="resolved"){const paid=paidDisputeDetails(row,locale);return paid?result("resolved",paid.title,paid.hint):result("resolved",c[11],c[12]+(row.dispute_total==null?c[13]:""));}
 if(row.dispute_status!=="open")return result("unknown",c[9],c[10]);
 if(row.dispute_escalated)return result("admin",c[0],c[1]);
 const pending=row.dispute_offer_status==="pending",rejected=row.dispute_offer_status==="rejected"&&row.dispute_round<3;
 if(!pending&&!rejected)return result("unknown",c[9],c[10]);
 const actor=pending?(row.dispute_proposer===row.customer?row.provider:row.dispute_proposer===row.provider?row.customer:null):row.dispute_decided_by;
 if(actor==null||(actor!==row.customer&&actor!==row.provider))return result("unknown",c[9],c[10]);
 return result(actor===my?(pending?"yourReply":"yourCounter"):"other",c[(pending?2:4)+(actor===row.customer?0:1)],actor===my?c[pending?7:8]:c[6]);
}

const centsInput=value=>{const s=String(value).trim().replace(",",".");if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;const n=Math.round(Number(s)*100);return Number.isSafeInteger(n)?n:null;};
const messageActionsCopy={
 ru:{edit:"Редактировать",remove:"Удалить",save:"Сохранить",cancel:"Отмена",edited:"Изменено",deleted:"Сообщение удалено",confirm:"Удалить это сообщение у обоих участников? В архиве разбирательства исходный текст сохраняется.",customer:"Заказчик",helper:"Исполнитель",you:"Вы",to:"Получатель",task:"Описание задачи",legacy:"Описание не было указано в старой заявке.",self:"Нельзя начать переписку с самим собой."},
 fi:{edit:"Muokkaa",remove:"Poista",save:"Tallenna",cancel:"Peruuta",edited:"Muokattu",deleted:"Viesti poistettu",confirm:"Poistetaanko viesti molemmilta? Alkuperäinen teksti säilyy riidan selvittämistä varten.",customer:"Tilaaja",helper:"Auttaja",you:"Sinä",to:"Vastaanottaja",task:"Tehtävän kuvaus",legacy:"Vanhaan pyyntöön ei lisätty kuvausta.",self:"Et voi keskustella itsesi kanssa."},
 en:{edit:"Edit",remove:"Delete",save:"Save",cancel:"Cancel",edited:"Edited",deleted:"Message deleted",confirm:"Delete this message for both participants? The original is retained for dispute review.",customer:"Customer",helper:"Helper",you:"You",to:"Recipient",task:"Task description",legacy:"No description was provided for this older request.",self:"You cannot start a conversation with yourself."}
};
const translationLabels={
 ru:{translated:"Машинный перевод",original:"Показать оригинал",back:"Показать перевод",enable:"Автоматически переводить анкеты",hint:"Чаты, заказы и поддержка переводятся только по нажатию. Для перевода Cloudflare AI обрабатывает текст; используйте вымышленные тестовые данные. Перевод может содержать ошибки.",consent:"Разрешить отправку этого текста в Cloudflare AI для машинного перевода? Используйте только вымышленные тестовые данные.",limit:"Лимит перевода исчерпан. Оригинал доступен.",field:"Текст слишком длинный для перевода.",unavailable:"Перевод пока недоступен.",same:"Текст уже на выбранном языке.",loading:"Переводим…",chars:"симв."},
 fi:{translated:"Konekäännös",original:"Näytä alkuperäinen",back:"Näytä käännös",enable:"Käännä profiilit automaattisesti",hint:"Viestit, tilaukset ja tukipyynnöt käännetään vain painamalla. Cloudflare AI käsittelee tekstin; käytä keksittyjä testitietoja. Käännös voi sisältää virheitä.",consent:"Sallitaanko tekstin lähettäminen Cloudflare AI:lle käännöstä varten? Käytä vain keksittyjä testitietoja.",limit:"Käännösraja täynnä. Alkuperäinen on saatavilla.",field:"Teksti on liian pitkä käännettäväksi.",unavailable:"Käännös ei ole saatavilla.",same:"Teksti on jo valitulla kielellä.",loading:"Käännetään…",chars:"merkkiä"},
 en:{translated:"Machine translation",original:"Show original",back:"Show translation",enable:"Automatically translate profiles",hint:"Chats, orders and support are translated only on request. Cloudflare AI processes the text; use invented test data. Translations may contain errors.",consent:"Allow this text to be sent to Cloudflare AI for translation? Use invented test data only.",limit:"Translation limit reached. Original remains available.",field:"Text is too long to translate.",unavailable:"Translation is currently unavailable.",same:"Text is already in the selected language.",loading:"Translating…",chars:"chars"}
};
let translationScope="",translationOn=false,translationAdmin=false,translationGeneration=0;
let policy=copyDefaultPolicy();
const translationNodes=new WeakMap(),translationMemory=new Map(),translationPending=new Map(),shown=new Set(),originalRequested=new Set();
let translationObserver=null;
const words=locale=>translationLabels[locale]||translationLabels.fi;
export function setTextPolicy(value){policy=readPolicy(JSON.stringify(value));}
export function textLimit(field){return policy.write[field]||2000;}
const briefHints={
 ru:{chat:"Кратко обсудите детали заказа…",order:"Кратко опишите задачу и ожидаемый результат…",bio:"Кратко расскажите о себе…",experience:"Кратко опишите опыт работы…",qualifications:"Кратко перечислите квалификации…",references:"Кратко укажите рекомендации…",support:"Кратко опишите вопрос или предложение…",proposal:"Кратко объясните причину…",dispute:"Кратко изложите обстоятельства и факты…",chatRule:"Чат предназначен для обсуждения заказа. Пожалуйста, формулируйте сообщения кратко и по существу.",chatWarning:"Сегодня вы отправили много текста. Пожалуйста, используйте переписку только для согласования заказа, а не для личного общения. Важные сообщения по заказу по-прежнему доступны.",today:"Сегодня отправлено"},
 fi:{chat:"Sovi tilauksen yksityiskohdista lyhyesti…",order:"Kuvaile tehtävä ja tavoite lyhyesti…",bio:"Kerro lyhyesti itsestäsi…",experience:"Kuvaile kokemustasi lyhyesti…",qualifications:"Luettele pätevyytesi lyhyesti…",references:"Kerro suosituksista lyhyesti…",support:"Kuvaile kysymys tai ehdotus lyhyesti…",proposal:"Kerro syy lyhyesti…",dispute:"Kuvaile tilanne ja tosiasiat lyhyesti…",chatRule:"Keskustelu on tarkoitettu tilauksen asioihin. Kirjoita lyhyesti ja pysy asiassa.",chatWarning:"Olet lähettänyt tänään paljon tekstiä. Käytä keskustelua vain tilauksen sopimiseen, ei yksityiseen jutusteluun. Tärkeiden tilausviestien lähettäminen on edelleen mahdollista.",today:"Lähetetty tänään"},
 en:{chat:"Briefly discuss the order details…",order:"Briefly describe the task and expected result…",bio:"Briefly introduce yourself…",experience:"Briefly describe your experience…",qualifications:"Briefly list your qualifications…",references:"Briefly list your references…",support:"Briefly describe your question or suggestion…",proposal:"Briefly explain the reason…",dispute:"Briefly describe the facts and circumstances…",chatRule:"This chat is for discussing the order. Please keep messages brief and relevant.",chatWarning:"You have sent a lot of text today. Please use this chat for arranging the order, not personal conversations. Important order messages remain available.",today:"Sent today"}
};
export function characterCounter(input,field,locale){
 if(!input||input.dataset.characterCounter)return;
 input.dataset.characterCounter="1";input.maxLength=textLimit(field);input.placeholder=briefHints[locale]?.[field]||input.placeholder;
 const counter=document.createElement("small");counter.className="character-counter";
 const update=()=>{const label={ru:"Для перевода",fi:"Käännösraja",en:"For translation"}[locale],limit=policy.translate[field];counter.textContent=input.value.length+" / "+input.maxLength+" "+words(locale).chars+(limit>0&&limit<input.maxLength?" · "+label+": "+limit:"");counter.classList.toggle("over",input.value.length>input.maxLength);};
 input.addEventListener("input",update);input.after(counter);update();return counter;
}
export function configureTranslation({scope="",enabled=false,admin=false}={}){
 const changed=scope!==translationScope||enabled!==translationOn||admin!==translationAdmin;
 if(scope!==translationScope||admin!==translationAdmin){translationMemory.clear();translationPending.clear();shown.clear();originalRequested.clear();}
 if(changed)translationGeneration++;
 translationScope=scope;translationOn=!!scope&&enabled;translationAdmin=admin;
 if(!changed)return;
 translationObserver?.disconnect();
 for(const el of document.querySelectorAll("[data-machine-text]")){const info=translationNodes.get(el);if(info)renderTranslation(el,info);}
}
export function translationPreference(locale,scope,admin=false){
 const w=words(locale),label=document.createElement("label"),input=document.createElement("input"),title=document.createElement("span"),hint=document.createElement("small");
 label.className="translation-preference";input.type="checkbox";const key="apukaveri-translation-optin-"+scope;
 input.checked=localStorage.getItem(key)==="1";title.textContent=w.enable;hint.textContent=w.hint;label.append(input,title,hint);
 input.onchange=()=>{localStorage.setItem(key,input.checked?"1":"0");configureTranslation({scope,enabled:input.checked,admin});};
 configureTranslation({scope,enabled:input.checked,admin});return label;
}
function watchTranslation(el){
 if(!translationOn)return;
 if(!translationObserver&&typeof IntersectionObserver!=="undefined")translationObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){translationObserver.unobserve(entry.target);applyTranslation(entry.target,true);}});
 if(translationObserver)translationObserver.observe(el);else setTimeout(()=>{if(el.isConnected&&el.getClientRects().length)applyTranslation(el,true);},0);
}
const keyFor=info=>translationScope+"\0"+info.locale+"\0"+info.text+"\0"+JSON.stringify(info.chat??null);
export function translationText(el,text,locale,field="chat",chat){
 el.textContent=text;if(typeof text!=="string"||!text.trim()||text.length>2000)return el;
 el.dataset.machineText="1";const info={text,locale,field,chat,source:detectTextLanguage(text)};translationNodes.set(el,info);renderTranslation(el,info);return el;
}
function renderTranslation(el,info){
 const original=document.createElement("span");original.className="translation-original";original.textContent=info.text;el.replaceChildren(original);
 if(!translationScope||info.source===info.locale||info.source==="neutral")return;
 const w=words(info.locale),key=keyFor(info);
 if(shown.has(key)&&translationMemory.has(key)){paintTranslation(el,info,translationMemory.get(key));return;}
 const meta=document.createElement("span"),button=document.createElement("button");
 meta.className="translation-meta";button.type="button";button.className="translation-toggle";button.textContent=w.back;meta.append(button);el.append(meta);
 button.onclick=e=>{e.stopPropagation();applyTranslation(el,false,button);};
 if(["bio","experience","qualifications","references"].includes(info.field)&&info.source&&translationOn&&!originalRequested.has(key))watchTranslation(el);
}
function paintTranslation(el,info,translated){
 const w=words(info.locale),content=document.createElement("span"),meta=document.createElement("span"),toggle=document.createElement("button");
 content.textContent=translated;meta.className="translation-meta";toggle.type="button";toggle.className="translation-toggle";toggle.textContent=w.original;meta.append(document.createTextNode(w.translated+" · "),toggle);
 toggle.onclick=e=>{e.stopPropagation();shown.delete(keyFor(info));originalRequested.add(keyFor(info));renderTranslation(el,info);};
 el.replaceChildren(content,meta);
}
async function applyTranslation(el,automatic=false,button){
 const info=translationNodes.get(el);if(!info||!translationScope||!el.isConnected||automatic&&!translationOn)return;
 const w=words(info.locale),key=keyFor(info),generation=translationGeneration;
 if(!automatic&&localStorage.getItem("apukaveri-translation-consent-"+translationScope)!=="1"&&!translationOn){
  if(!confirm(w.consent))return;
  localStorage.setItem("apukaveri-translation-consent-"+translationScope,"1");
 }
 if(button){button.disabled=true;button.textContent=w.loading;}
 try{
  let data=translationMemory.has(key)?{status:"ok",text:translationMemory.get(key)}:null;
  if(!data){
   let task=translationPending.get(key);
   if(!task){task=(async()=>{for(let i=0;i<5;i++){const r=await fetch(translationAdmin?"/api/admin/translation/text":"/api/translation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:info.text,target:info.locale,field:info.field,consent:true,automatic,...(info.chat?{chat:info.chat}:{})})});if(!r.ok)throw Error("translation");const data=await r.json();if(data.status!=="busy"||i===4||generation!==translationGeneration)return data;await new Promise(resolve=>setTimeout(resolve,800));}})();translationPending.set(key,task);}
   try{data=await task;}finally{if(translationPending.get(key)===task)translationPending.delete(key);}
  }
  if(generation!==translationGeneration)return;
  if(data.status==="ok"&&typeof data.text==="string"){
   if(translationMemory.size>=500){translationMemory.clear();shown.clear();}
   translationMemory.set(key,data.text);shown.add(key);originalRequested.delete(key);
   if(el.isConnected&&translationNodes.get(el)===info&&data.text.trim()!==info.text.trim())paintTranslation(el,info,data.text);
   else if(button)button.textContent=w.same;
  }else if(button){button.textContent=data.status==="limit"?w.limit:data.status==="field_limit"?w.field:data.status==="same"?w.same:data.status==="busy"?({ru:"Перевод готовится. Нажмите ещё раз",fi:"Käännös on kesken. Yritä uudelleen",en:"Translation in progress. Try again"}[info.locale]||w.unavailable):w.unavailable;}
 }catch{if(button)button.textContent=w.unavailable;}
 finally{if(button)button.disabled=false;}
}
export function messengerSend(button,label){
 button.classList.add("messenger-send");button.setAttribute("aria-label",label);button.title=label;
 button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/></svg>';
 return button;
}
export function messengerTime(stamp,locale){return new Intl.DateTimeFormat(locale,{timeZone:"Europe/Helsinki",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(stamp);}
export function messengerBubble({text,own=false,stamp,locale,sender,translate=true,field="support"}){
 const b=document.createElement("div");b.className="messenger-bubble"+(own?" own":"");
 if(sender){const label=document.createElement("strong");label.className="messenger-sender";label.textContent=sender;b.append(label);}
 const p=document.createElement("p");if(translate)translationText(p,text,locale,field);else p.textContent=text;b.append(p);
 if(Number.isFinite(stamp)){const time=document.createElement("small");time.textContent=messengerTime(stamp,locale);time.title=new Date(stamp).toLocaleString(locale,{timeZone:"Europe/Helsinki"});b.append(time);}
 return b;
}
function messageMenu(bubble,actions,label){
 const menu=document.createElement("details");menu.className="message-menu";
 const trigger=document.createElement("summary");trigger.setAttribute("aria-label",label);trigger.title=label;trigger.textContent="⋯";
 const panel=document.createElement("div");panel.className="message-menu-items";panel.append(...actions);menu.append(trigger,panel);
 menu.addEventListener("toggle",()=>{if(menu.open)for(const other of bubble.parentElement?.querySelectorAll(".message-menu[open]")||[])if(other!==menu)other.open=false;});
 let timer=null,start=null;const clear=()=>{if(timer!==null)clearTimeout(timer);timer=null;start=null;};
 bubble.addEventListener("contextmenu",e=>{if(e.target.closest("button,summary,textarea"))return;e.preventDefault();menu.open=true;});
 bubble.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"||e.target.closest("button,summary,textarea"))return;clear();start=[e.clientX,e.clientY];timer=setTimeout(()=>{menu.open=true;clear();},500);});
 bubble.addEventListener("pointermove",e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)clear();});
 for(const event of ["pointerup","pointercancel","pointerleave"])bubble.addEventListener(event,clear);
 menu.addEventListener("keydown",e=>{if(e.key==="Escape"){menu.open=false;trigger.focus();}});
 bubble.append(menu);
}
const voiceCopy={
 ru:{message:"Голосовое сообщение",record:"Записать голосовое сообщение",stop:"Остановить",cancel:"Удалить запись",send:"Отправить голосовое",play:"Воспроизвести",expired:"Запись недоступна или срок хранения истёк",error:"Не удалось записать или воспроизвести голос",limit:"Лимит голосовых сообщений исчерпан",unsupported:"Этот браузер не поддерживает запись голоса",hint:"До 30 секунд · хранение 30 дней",recording:"Запись…"},
 fi:{message:"Ääniviesti",record:"Tallenna ääniviesti",stop:"Pysäytä",cancel:"Poista tallenne",send:"Lähetä ääniviesti",play:"Toista",expired:"Tallenne ei ole saatavilla tai säilytysaika päättyi",error:"Äänitys tai toisto epäonnistui",limit:"Ääniviestien raja täynnä",unsupported:"Selain ei tue äänitystä",hint:"Enintään 30 s · säilytys 30 päivää",recording:"Tallennetaan…"},
 en:{message:"Voice message",record:"Record voice message",stop:"Stop",cancel:"Discard recording",send:"Send voice message",play:"Play",expired:"Recording unavailable or expired",error:"Could not record or play audio",limit:"Voice message limit reached",unsupported:"This browser cannot record audio",hint:"Up to 30 seconds · kept for 30 days",recording:"Recording…"}
};
const isVoice=body=>typeof body==="string"&&/^\[\[ak-voice:[a-f0-9-]{36}\]\]$/.test(body);
// RUN-031: report only bounded, localized failure categories; never display raw errors or network metadata.
const callFailureCopy={
 ru:{permission:"Разрешите доступ к микрофону и, для видео, к камере в настройках браузера. Затем повторите попытку.",device:"Микрофон или камера недоступны. Проверьте подключение и закройте другие приложения, использующие их.",session:"Звонок недоступен. Проверьте вход в аккаунт и доступ к переписке.",busy:"Вызов уже недоступен или один из участников занят.",service:"Сервис звонков временно недоступен. Повторите попытку позже.",network:"Не удалось установить соединение. Проверьте интернет или попробуйте другую сеть.",unknown:"Не удалось выполнить звонок. Повторите попытку."},
 fi:{permission:"Salli mikrofonin ja videopuhelussa kameran käyttö selaimen asetuksissa. Yritä sitten uudelleen.",device:"Mikrofoni tai kamera ei ole käytettävissä. Tarkista laitteet ja sulje niitä käyttävät muut sovellukset.",session:"Puhelu ei ole käytettävissä. Tarkista kirjautuminen ja keskustelun käyttöoikeus.",busy:"Puhelu ei ole enää käytettävissä tai toinen osallistuja on varattu.",service:"Puhelupalvelu ei ole tilapäisesti käytettävissä. Yritä myöhemmin uudelleen.",network:"Yhteyttä ei voitu muodostaa. Tarkista internetyhteys tai kokeile toista verkkoa.",unknown:"Puhelu epäonnistui. Yritä uudelleen."},
 en:{permission:"Allow microphone access and, for video, camera access in browser settings. Then try again.",device:"The microphone or camera is unavailable. Check your devices and close other apps using them.",session:"The call is unavailable. Check your sign-in and conversation access.",busy:"The call is no longer available or a participant is busy.",service:"The calling service is temporarily unavailable. Try again later.",network:"Could not establish a connection. Check your internet connection or try a different network.",unknown:"The call could not be completed. Try again."}
};
export function callFailureText(locale,phase,error){
 let reason="unknown";
 if(phase==="media"){
  if(["NotAllowedError","PermissionDeniedError","SecurityError"].includes(error?.name))reason="permission";
  else if(["NotFoundError","DevicesNotFoundError","NotReadableError","TrackStartError","OverconstrainedError","AbortError","MediaTrackUnavailable"].includes(error?.name))reason="device";
 }else if(["request","signal","connection","poll"].includes(phase)){
  if([401,403,404].includes(error?.status))reason="session";
  else if(error?.status===409||error?.code==="call_unavailable")reason="busy";
  else if(error?.status===429||Number.isInteger(error?.status)&&error.status>=500)reason="service";
  else if(phase==="connection"||phase==="signal"||["TypeError","AbortError","NetworkError"].includes(error?.name)||error?.code==="offline")reason="network";
 }
 return (callFailureCopy[locale]||callFailureCopy.fi)[reason];
}
// RUN-031: local foreground ringtone and ringback. No media capture, recording, downloads or external service.
// AudioContext is created/resumed only by a trusted user gesture. Never bypass autoplay policy.
export function createCallRinger({makeContext=()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;return C?new C():null;},schedule=setInterval,cancel=clearInterval,clock=()=>Date.now(),onChange=()=>{},onStop=()=>{},volume=()=>80}={}){
 let context=null,outgoing=false,failed=false,active=false,interval=null,until=0;
 let audioIssue="",pulseAt=null;
 const chime="/qa-apukaveri-chime.mp3";
 let buffer=null,loading=null,loadTimer=null,cancelLoad=null,preview=false;
 function level(){
  const v=volume();
  return Number.isFinite(v)?Math.min(100,Math.max(10,v))/100:.8;
 }
 function forgetLoad(){
  if(loadTimer!==null)clearTimeout(loadTimer);
  loadTimer=null;loading=null;
  if(cancelLoad)cancelLoad();cancelLoad=null;
 }
 function loadChime(){
  if(loading)return loading;
  const owner=context;
  const job=new Promise((resolve,reject)=>{
   cancelLoad=reject;loadTimer=setTimeout(reject,6000);
   globalThis.fetch(chime,{mode:"same-origin",credentials:"same-origin",redirect:"error"})
    .then(response=>{
     if(!response.ok)throw Error("Unavailable");
     return response.arrayBuffer();
    }).then(data=>{
     // Safari 12 supports callback-based decodeAudioData.
     return owner.decodeAudioData(data,resolve,reject);
    }).catch(reject);
  });
  const result=job.then(decoded=>{
   if(loading!==result||owner!==context)return false;
   forgetLoad();
   if(!decoded||!(decoded.duration>0)){failed=true;onChange();return false;}
   buffer=decoded;sync();onChange();return !failed;
  },()=>{
   if(loading===result){forgetLoad();failed=true;onChange();}
   return false;
  });
  loading=result;
  return result;
 }
 let media=null,expiry=null,playing=false;
 function releaseMedia(){
  const audio=media;media=null;playing=false;
  if(expiry!==null){clearTimeout(expiry);expiry=null;}
  if(audio){
   audio.onpause=audio.onerror=null;
   try{audio.pause();audio.removeAttribute("src");audio.load();}catch{}
  }
 }
 function limitMedia(){
  if(expiry!==null)clearTimeout(expiry);
  expiry=setTimeout(()=>{stop();onChange();},Math.max(0,until-clock()));
 }
 async function playLocal(){
  if(!active||outgoing||clock()>=until||media)return false;
  forgetLoad();silence();
  let audio;
  try{
   audio=new globalThis.Audio();
   media=audio;audio.loop=!preview;audioIssue="";
   try{audio.volume=level();}catch{} // Some iOS versions reserve media volume for hardware controls.
   audio.onerror=()=>{if(media===audio){audioIssue="failed";releaseMedia();if(!preview)sync();onChange();}};
   // A browser can pause a looping MP3 without hiding the page or rejecting play().
   // Release that element; only a new trusted tap can call play() again.
   audio.onpause=()=>{
    if(media!==audio||!playing||!audio.paused)return;
    audioIssue="mediaPaused";releaseMedia();onChange();
   };
   audio.src=chime;
   limitMedia();
   await audio.play();
   if(media!==audio)return false;
   playing=true;
   if(audio.paused){audio.onpause();return false;}
   return true;
  }catch(error){if(media===audio){audioIssue=error?.name==="NotAllowedError"?"blocked":"failed";releaseMedia();}return false;}
 }
 const nodes=new Set();
 function release(node){if(!nodes.delete(node))return;try{node.osc.disconnect();}catch{}try{node.gain.disconnect();}catch{}}
 function stop(){failed=false;preview=false;forgetLoad();active=false;until=0;if(audioIssue==="mediaPaused")audioIssue="";releaseMedia();silence();onStop();}
 function silence(){
  if(!media&&expiry!==null){clearTimeout(expiry);expiry=null;}
  pulseAt=null;if(interval!==null){cancel(interval);interval=null;}for(const node of [...nodes]){node.osc.onended=null;try{node.osc.stop();}catch{}release(node);}}
 function pulse(){
  if(!active)return;
  if(clock()>=until){stop();return;}
  if(context?.state!=="running")return;
  let node;
  try{
   const t=context.currentTime,osc=outgoing?context.createOscillator():context.createBufferSource(),gain=context.createGain();
   node={osc,gain};nodes.add(node);osc.onended=()=>release(node);
   if(outgoing){
    osc.type="sine";
    osc.frequency.setValueAtTime(425,t);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.12,t+.03);
    gain.gain.setValueAtTime(.12,t+.92);gain.gain.linearRampToValueAtTime(0,t+.99);
   }else{
    osc.buffer=buffer;osc.loop=!preview;
    gain.gain.setValueAtTime(level(),t);
   }
   osc.connect(gain);gain.connect(context.destination);osc.start(t);
   if(outgoing)osc.stop(t+Math.max(.001,Math.min(1,(until-clock())/1000)));
   else{
    pulseAt={wall:clock(),audio:t};
    osc.stop(t+(until-clock())/1000);
    limitMedia();
   }
  }catch{failed=true;silence();onChange();}
 }
 function sync(){
  if(!active)return;
  if(clock()>=until){stop();return;}
  if(media||failed||context?.state!=="running"||interval!==null)return;
  if(!outgoing){
   if(!buffer){void loadChime();return;}
   if(!pulseAt)pulse();
   return;
  }
  pulse();if(active&&!failed)interval=schedule(pulse,4000);
 }
 function setRinging(value,expires,caller=false,sample=false,manual=false){
  preview=sample;
  if(outgoing!==caller){forgetLoad();failed=false;releaseMedia();silence();outgoing=caller;}
  if(!value){stop();return;}
  const deadline=Number.isFinite(expires)?expires:Infinity;
  const prior=until;
  until=active?Math.min(until,deadline):Math.min(clock()+45000,deadline);
  active=true;
  if(!manual)sync();
  if(prior!==until&&(media||pulseAt))limitMedia();
 }
 async function arm(sample=false){
  try{
   failed=false;audioIssue="";
   if(!context||context.state==="closed"){
    const created=makeContext();
    if(!created)return false;
    forgetLoad();buffer=null;context=created;
    created.onstatechange=()=>{
     if(context!==created)return;
     if(created.state==="running")sync();else silence();
     onChange();
    };
   }
   const c=context;
   // Each trusted gesture gets its own synchronous resume, even if an earlier promise hangs.
   if(c.state!=="running")await c.resume();
   if(context!==c||c.state!=="running")return false;
   if((sample||active&&!outgoing)&&!buffer)return loadChime();
   sync();return !failed;
  }catch(error){
   audioIssue=error?.name==="NotAllowedError"?"blocked":"failed";return false;
  }
 }
 function signalState(){
  if(playing)return "mp3";
  if(media)return "pending";
  if(loading)return "pending";
  if((pulseAt||interval!==null)&&context?.state==="running"){
   if(pulseAt&&clock()-pulseAt.wall>800&&context.currentTime<=pulseAt.audio)return "stalled";
   return "scheduled";
  }
  if(failed)return "failed";
  if(audioIssue)return audioIssue;
  if(!context)return "cold";
  return context.state==="interrupted"?"interrupted":"suspended";
 }
 function dispose(){stop();buffer=null;const c=context;context=null;if(c)c.onstatechange=null;try{Promise.resolve(c?.close()).catch(()=>{});}catch{}}
 return {signalState,get ready(){return media?playing:!failed&&!loading&&context?.state==="running";},playLocal,releaseMedia,arm,setRinging,stop,dispose};

}
// A transient WebRTC disconnect is not a terminal failure. One bounded grace period per outage.
export function createCallRecovery({schedule=setTimeout,cancel=clearTimeout,onChange=()=>{},onExpired=()=>{},grace=15000}={}){
 let pending=null,generation=0,reconnecting=false;
 function reset(){generation++;if(pending!==null)cancel(pending);pending=null;const changed=reconnecting;reconnecting=false;if(changed)onChange(false);}
 function update(state){
  if(state==="connected"){reset();return;}
  if(state==="failed"||state==="closed"){reset();onExpired();return;}
  if(state!=="disconnected"||reconnecting)return;
  reconnecting=true;const version=++generation;
  pending=schedule(()=>{if(version!==generation||!reconnecting)return;pending=null;reset();onExpired();},grace);
  onChange(true);
 }
 return {get reconnecting(){return reconnecting;},update,reset};
}
// Only transient read failures may extend an already established call, never authorization failures.
export function isTransientCallPollError(error){
 return Number.isInteger(error?.status)?error.status>=500&&error.status<=599:["TypeError","NetworkError","AbortError"].includes(error?.name)||error?.code==="offline";
}
// RUN-031: authenticated foreground calls survive navigation. Optional public STUN; no TURN or recording.
function createCallController({api,lang,peerAvatar,onEnabled,onNotice,beforeMedia}){
 const words=()=>({ru:{audio:"Голосовой звонок",video:"Видеозвонок",incoming:"Входящий звонок",ring:"Вызов…",connecting:"Соединение…",reconnecting:"Восстановление соединения…",accept:"Ответить",end:"Завершить",decline:"Отклонить",mic:"Микрофон",camera:"Камера",sound:"Возобновить воспроизведение",swap:"Поменять видео местами",flip:"Переключить камеру",singleCamera:"Доступна одна камера",cameraFailed:"Не удалось переключить камеру.",cameraDenied:"Нет доступа к камере. Проверьте разрешения.",cameraLost:"Видео недоступно. Нажмите «Камера», чтобы повторить.",ringtone:"Включить звук вызова",outgoingRetry:"Звук недоступен. Повторить",error:"Звонок недоступен. Проверьте разрешения и соединение.",closed:"Звонок завершён"},fi:{audio:"Äänipuhelu",video:"Videopuhelu",incoming:"Saapuva puhelu",ring:"Soitetaan…",connecting:"Yhdistetään…",reconnecting:"Yhteyttä palautetaan…",accept:"Vastaa",end:"Lopeta",decline:"Hylkää",mic:"Mikrofoni",camera:"Kamera",sound:"Jatka toistoa",swap:"Vaihda videoiden paikkoja",flip:"Vaihda kameraa",singleCamera:"Vain yksi kamera",cameraFailed:"Kameran vaihto epäonnistui.",cameraDenied:"Tarkista kameran käyttöoikeudet.",cameraLost:"Video ei ole käytettävissä. Yritä uudelleen Kamera-painikkeella.",ringtone:"Ota soittoääni käyttöön",outgoingRetry:"Ääni ei ole käytettävissä. Yritä uudelleen",error:"Puhelu ei onnistu. Tarkista käyttöoikeudet ja yhteys.",closed:"Puhelu päättyi"},en:{audio:"Audio call",video:"Video call",incoming:"Incoming call",ring:"Calling…",connecting:"Connecting…",reconnecting:"Reconnecting…",accept:"Answer",end:"End",decline:"Decline",mic:"Microphone",camera:"Camera",sound:"Resume playback",swap:"Swap videos",flip:"Switch camera",singleCamera:"Only one camera available",cameraFailed:"Could not switch cameras.",cameraDenied:"Check camera permissions.",cameraLost:"Video unavailable. Tap Camera to retry.",ringtone:"Enable ringtone",outgoingRetry:"Sound unavailable. Retry",error:"Call unavailable. Check permissions and connection.",closed:"Call ended"}}[lang()]||{});
 const icons={switch:'<path d="M3 11V7a2 2 0 0 1 2-2h3l2-2h4l2 2h3a2 2 0 0 1 2 2v4M21 15v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3"/><path d="M7 12a5 5 0 0 1 9-2l1 2m0-4v4h-4m4 2a5 5 0 0 1-9 2l-1-2m0 4v-4h4"/>',audio:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-8-2.9 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.9-8A2 2 0 0 1 5.4 3h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 2l-1.3 1.3a14 14 0 0 0 5 5l1.3-1.3a2 2 0 0 1 2-.6l3 .5a2 2 0 0 1 1.7 2Z"/>',video:'<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>',end:'<path d="m3 17 2-5c4-3 10-3 14 0l2 5-5 1-1-4H9l-1 4z"/>'};
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const action=(type,label,fn)=>{const b=make("button","ak-call-action ak-call-"+type);b.type="button";b.title=label;b.setAttribute("aria-label",label);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[type]+'</svg>';b.onclick=e=>{e.stopPropagation();fn(b,e);};return b;};
 let enabled=false,timer=null,working=false,polling=false,epoch=0,call=null,stream=null,pc=null,overlay=null,remote=null,local=null,avatar=null,status=null,diagnostic=null,controls=null,started=0,negotiated=false,remoteApplied=false,failures=0,ending=null,remoteStream=null,stunEnabled=false,ignoredCallId=null;
 const capable=()=>typeof RTCPeerConnection!=="undefined"&&!!navigator.mediaDevices?.getUserMedia;
 let triedSound=false,soundAttempt=null,useLocal=false;
 let visibilityVersion=0,refreshOutgoing=false;
 let incomingTimeout=null,incomingDeadline=0;
 function cancelIncomingTimeout(){
  if(incomingTimeout!==null)clearTimeout(incomingTimeout);
  incomingTimeout=null;incomingDeadline=0;
 }
 function trackIncomingExpiry(){
  if(!call?.incoming||call.state!=="ringing"||!Number.isFinite(call.expires)){
   cancelIncomingTimeout();return;
  }
  if(call.expires<=Date.now()){clear();return;}
  if(incomingDeadline===call.expires)return;
  cancelIncomingTimeout();
  const id=call.id;
  incomingDeadline=call.expires;
  incomingTimeout=setTimeout(()=>{
   if(call?.id===id&&call.incoming&&call.state==="ringing")clear();
  },incomingDeadline-Date.now());
 }
 function cancelAttempt(){
  if(soundAttempt!==null)clearTimeout(soundAttempt);
  soundAttempt=null;
 }
 // Session-only diagnostics. No call IDs, names, media, storage or telemetry.
 const ringMessages={
  ru:{none:"Входящих за сеанс нет",received:"Вызов получен",expired:"Срок вызова истёк",hidden:"Страница скрыта",offline:"Нет сети",cold:"Нужно касание",suspended:"Звук приостановлен",interrupted:"Звук прерван",pending:"Запуск звука…",blocked:"Браузер запретил звук",failed:"Ошибка запуска",timeout:"Запуск не завершён",stalled:"Аудиочасы не идут",scheduled:"Сигнал Web Audio запланирован",mp3:"Запущен MP3. На iOS громкость может зависеть от кнопок устройства.",dialog:"Окно создано",hint:"Если не слышно, коснитесь имени"},
  fi:{none:"Ei saapuvia puheluja tässä istunnossa",received:"Puhelu saapui",expired:"Puhelu vanheni",hidden:"Sivu piilossa",offline:"Ei verkkoyhteyttä",cold:"Kosketus tarvitaan",suspended:"Ääni keskeytetty",interrupted:"Ääni katkesi",pending:"Käynnistetään…",blocked:"Selain esti äänen",failed:"Käynnistys epäonnistui",timeout:"Käynnistys viipyy",stalled:"Äänikello pysähtyi",scheduled:"Web Audio ajastettu",mp3:"MP3 käynnistyi. iOS voi säätää ääntä laitteen painikkeilla.",dialog:"Puheluikkuna luotu",hint:"Jos et kuule ääntä, kosketa nimeä"},
  en:{none:"No incoming calls this session",received:"Incoming event received",expired:"Call expired",hidden:"Page hidden",offline:"Offline",cold:"Tap needed",suspended:"Audio suspended",interrupted:"Audio interrupted",pending:"Starting audio…",blocked:"Browser blocked playback",failed:"Playback failed",timeout:"Playback timed out",stalled:"Audio clock stalled",scheduled:"Web Audio tone scheduled",mp3:"MP3 playback started. iOS may use the device volume buttons.",dialog:"Dialog created",hint:"If silent, tap the name"}
 };
 let lastRing="none",ringHint=null,timedOut=false;
 function paintRingState(){
  const labels=ringMessages[lang()]||ringMessages.en;
  const info=volumePanel?.querySelector(".ak-ring-last");
  if(info){
   info.dataset.state=lastRing;
   const prefix=["none","received","expired"].includes(lastRing)?"":labels.dialog+" · ";
   info.textContent=prefix+(lastRing==="mediaPaused"?labels.interrupted:labels[lastRing]);
  }
  if(ringHint){
   ringHint.hidden=working||!call?.incoming||call.state!=="ringing"||["mp3","pending","hidden","offline"].includes(lastRing)||(lastRing==="scheduled"&&!globalThis.Audio);
   ringHint.textContent=(["failed","blocked","timeout"].includes(lastRing)?labels[lastRing]+" · ":"")+labels.hint;
  }
 }
 function observeIncoming(){
  if(!working&&call?.incoming&&call.state==="ringing"&&overlay){
   const state=ringer.signalState();
   lastRing=document.hidden?"hidden":navigator.onLine===false?"offline":
    state==="scheduled"||state==="mp3"?state:soundAttempt!==null?"pending":timedOut?"timeout":state;
  }
  paintRingState();
 }
 function enableIncomingSound(event,explicit=false){
  if(!event.isTrusted||soundAttempt!==null||!timer||!enabled||working||document.hidden||navigator.onLine===false)return;
  if(!call?.incoming||call.state!=="ringing"||Number.isFinite(call.expires)&&call.expires<=Date.now())return;
  const state=ringer.signalState();
  // An advancing Web Audio clock cannot prove audibility. A deliberate tap can try MP3.
  const alternate=explicit&&(state==="scheduled"||state==="stalled");
  if(ringer.ready&&(!alternate||!globalThis.Audio))return;
  const local=!!globalThis.Audio&&(alternate||state==="mediaPaused"||useLocal||!(globalThis.AudioContext||globalThis.webkitAudioContext));
  function finish(ok){
   if(soundAttempt!==token)return;
   cancelAttempt();
   if(!ok&&local){ringer.releaseMedia();syncRinger();}
   useLocal=!ok&&!local;
   observeIncoming();
  }
  timedOut=false;
  const token=setTimeout(()=>{if(soundAttempt===token){timedOut=true;finish(false);}},2000);
  soundAttempt=token;observeIncoming();
  // Only this gesture may start audio, never a timeout or a rejected promise.
  const result=local?ringer.playLocal():ringer.arm();
  result.then(finish,()=>finish(false));
 }
 const volumeKey="apukaveri.ringtone.volume.v1";
 let volume=80,previewTimer=null,volumePanel=null;
 try{
  const saved=Number(globalThis.localStorage.getItem(volumeKey));
  if(Number.isInteger(saved)&&saved>=10&&saved<=100)volume=saved;
 }catch{}
 const ringer=createCallRinger({onChange:updateSoundButton,onStop:cancelAttempt,volume:()=>volume});
 function stopPreview(){
  if(previewTimer===null)return;
  clearTimeout(previewTimer);previewTimer=null;ringer.stop();
 }
 function volumeControl(){
  const labels={
   ru:["Громкость мелодии звонка","Прослушать","Только до закрытия страницы","Не удалось воспроизвести. Попробуйте ещё раз."],
   fi:["Soittoäänen voimakkuus","Kuuntele","Vain sivun sulkemiseen asti","Toisto epäonnistui. Yritä uudelleen."],
   en:["Ringtone volume","Preview","Only until this page closes","Playback failed. Try again."]
  }[lang()]||["Ringtone volume","Preview","Session only","Try again"];
  const panel=make("details","ak-ring-settings"),summary=make("summary","",labels[0]);
  const slider=make("input","ak-ring-volume"),value=make("span","ak-ring-value",volume+"%");
  slider.type="range";slider.min="10";slider.max="100";slider.step="1";slider.value=String(volume);
  slider.setAttribute("aria-valuetext",volume+"%");slider.setAttribute("aria-label",labels[0]);slider.style.cssText="width:100%;min-height:44px";
  const preview=make("button","ak-ring-preview",labels[1]),note=make("span","ak-ring-storage"),status=make("span","ak-ring-result");
  preview.type="button";preview.style.cssText="min-height:44px;margin:4px 12px";
  note.setAttribute("role","status");status.setAttribute("role","status");
  slider.oninput=()=>{
   const next=Number(slider.value);
   if(!Number.isInteger(next)||next<10||next>100)return;
   stopPreview();status.textContent="";volume=next;value.textContent=volume+"%";slider.setAttribute("aria-valuetext",value.textContent);
   try{globalThis.localStorage.setItem(volumeKey,String(volume));note.textContent="";}
   catch{note.textContent=labels[2];}
  };
  let retryLocal=false;
  preview.onclick=event=>{
   if(!event.isTrusted||!timer||!enabled||call||working||ending||document.hidden)return;
   stopPreview();status.textContent="";
   const local=!!globalThis.Audio&&(retryLocal||!(globalThis.AudioContext||globalThis.webkitAudioContext));
   const fail=()=>{stopPreview();retryLocal=!local;status.textContent=labels[3];};
   const token=setTimeout(fail,6500);
   previewTimer=token;
   const sampleMs=7632; // One Apukaveri chime, also bounded on legacy media elements.
   // Only start one sample. Never overlap a live call or await microphone access.
   if(local)ringer.setRinging(true,Date.now()+sampleMs+2000,false,true,true);
   const sample=local?ringer.playLocal():ringer.arm(true);
   void sample.then(ok=>{
    if(previewTimer!==token)return;
    if(!ok||call||working||!enabled||document.hidden){fail();return;}
    clearTimeout(token);
    if(!local)ringer.setRinging(true,Date.now()+sampleMs+100,false,true);
    if(!ringer.ready){fail();return;}
    status.textContent=(ringMessages[lang()]||ringMessages.en)[ringer.signalState()];
    retryLocal=local;previewTimer=setTimeout(stopPreview,sampleMs);
   });
  };
  panel.append(summary,slider,value,preview,note,status,make("p","ak-ring-last"));
  panel.hidden=!enabled;volumePanel=panel;paintRingState();return panel;
 }
 function updateSoundButton(){
  observeIncoming();
  if(previewTimer!==null&&ringer.signalState()==="failed"){
   const result=volumePanel?.querySelector(".ak-ring-result");
   if(result)result.textContent=(ringMessages[lang()]||ringMessages.en).failed;
  }
  const button=controls?.querySelector(".ak-call-ringtone");
  if(!button)return;
  button.hidden=ringer.ready;
  button.textContent=(triedSound||!(globalThis.AudioContext||globalThis.webkitAudioContext))?words().outgoingRetry:words().ringtone;
 }
 const recovery=createCallRecovery({onChange:()=>{if(call&&overlay)show();},onExpired:()=>{if(call)fail();}});
 const pollRecovery=createCallRecovery({grace:10000,onExpired:()=>{if(call)fail("poll");}});
 function syncRinger(){
  const ringing=(!refreshOutgoing||call?.incoming)&&!!timer&&enabled&&!working&&!document.hidden&&navigator.onLine!==false&&call?.state==="ringing";
  ringer.setRinging(ringing,call?.expires,call?.incoming===false);updateSoundButton();
 }
 let camera=null,playAttempt=0;
 function playbackNeeded(video,needed){
  if(video!==remote||!video.srcObject)return;
  const button=controls?.querySelector(".ak-call-sound");
  if(button)button.hidden=!needed;
 }
 function playRemote(){
  const video=remote,attempt=++playAttempt;
  if(!video?.srcObject)return;
  const failed=()=>{if(attempt===playAttempt)playbackNeeded(video,video.paused!==false);};
  try{
   Promise.resolve(video.play()).then(()=>{
    if(attempt===playAttempt)playbackNeeded(video,video.paused===true);
   },failed);
  }catch{failed();}
 }
 function updateCameras(){
  syncPreview();
  const flip=controls?.querySelector(".ak-call-switch");
  if(!flip)return;
  const track=stream?.getVideoTracks()[0],toggle=controls.querySelector(".ak-call-video");
  const live=track?.readyState==="live"&&track.enabled;
  const unsupported=!camera?.sender?.replaceTrack||camera.single;
  flip.disabled=!!unsupported||!!camera?.busy||!live;
  flip.title=camera?.single?words().singleCamera:words().flip;
  toggle.disabled=!!camera?.busy;
  toggle.setAttribute("aria-pressed",String(!live));
 }
 function prepareCamera(sender){
  const state={sender,busy:false,single:false,devices:[],pending:null,previous:null};
  camera=state;
  updateCameras();
  const devices=navigator.mediaDevices;
  if(!devices.enumerateDevices)return;
  // Enumerate only after capture permission. An incomplete list is not proof of two cameras.
  Promise.resolve().then(()=>devices.enumerateDevices()).then(list=>{
   if(camera!==state)return;
   state.devices=list.filter(d=>d.kind==="videoinput"&&d.deviceId);
   const current=stream.getVideoTracks()[0]?.getSettings?.().deviceId;
   state.single=state.devices.length===1&&state.devices[0].deviceId===current;
   updateCameras();
  }).catch(()=>{});
 }
 function reportCamera(message){
  diagnostic.textContent=message;diagnostic.hidden=false;
 }
 function sendCamera(enabled){
  const id=call.id,version=epoch;
  api("calls/camera",{id,enabled}).catch(()=>{if(version===epoch)onNotice?.(words().error,true);});
 }
 async function switchCamera(restoreOnly=false){
  const state=camera,media=stream,old=media?.getVideoTracks()[0];
  if(!state||state.busy||!state.sender?.replaceTrack||!old||call?.state!=="accepted")return;
  if(!restoreOnly&&(state.single||!old.enabled||old.readyState!=="live"))return;
  const current=()=>state===camera&&media===stream;
  const settings=restoreOnly?state.previous:old.getSettings?.()||{};
  const id=settings?.deviceId,face=settings?.facingMode;
  const other=state.devices.find(d=>d.deviceId!==id);
  const canRestore=id?!!other:!!face&&state.devices.length>1;
  const desired=face==="environment"?"user":"environment";
  const target=!face&&id&&other?{deviceId:{exact:other.deviceId}}:{facingMode:{exact:desired}};
  const original=id?{deviceId:{exact:id}}:face?{facingMode:{exact:face}}:true;
  state.previous=settings;state.busy=true;clearDiagnostic();updateCameras();
  async function replace(video,restoring){
   let capture;
   try{capture=await navigator.mediaDevices.getUserMedia({audio:false,video});}
   catch(error){
    if(!current())return;
    // Only release a live camera on a capture conflict with a known alternative.
    if(restoring||!canRestore||!["NotReadableError","AbortError","TrackStartError"].includes(error?.name))throw error;
    old.stop();local.hidden=true;
    capture=await navigator.mediaDevices.getUserMedia({audio:false,video});
   }
   const next=capture.getVideoTracks()[0];
   for(const track of capture.getTracks())if(track!==next)track.stop();
   if(!next||next===old)throw Error("No new video");
   if(!current()){next.stop();return;}
   state.pending=next;
   try{
    const actual=next.getSettings?.()||{};
    if(next.readyState!=="live"||(!restoring&&(
     (id&&actual.deviceId===id)||(face&&actual.facingMode===face)
    )))throw Error("Camera unavailable");
    await state.sender.replaceTrack(next);
    if(!current())return;
    media.removeTrack(old);media.addTrack(next);
    state.face=actual.facingMode||(restoring?face||state.face:(face||state.face)==="environment"?"user":"environment");
    state.pending=null;old.stop();
    local.srcObject=media;local.hidden=false;
    try{Promise.resolve(local.play()).catch(()=>{});}catch{}
   }finally{
    if(state.pending===next){state.pending=null;next.stop();}
   }
  }
  try{
   if(restoreOnly){await replace(original,true);if(current())sendCamera(true);return;}
   await replace(target,false);
  }catch(error){
   if(!current())return;
   if(!restoreOnly&&(old.readyState!=="live"||old.muted)){
    try{await replace(original,true);}catch{}
   }
   if(!current())return;
   const live=media.getVideoTracks()[0];
   if(!live||live.readyState!=="live"||live===old&&live.muted){
    if(live)live.enabled=false;
    local.hidden=true;sendCamera(false);reportCamera(words().cameraLost);
   }else reportCamera(error?.name==="NotAllowedError"?words().cameraDenied:words().cameraFailed);
  }finally{
   if(current()){state.busy=false;updateCameras();}
  }
 }
 let swap=null,swapped=false;
 function syncPreview(){
  if(!swap)return;
  const face=stream?.getVideoTracks()[0]?.getSettings?.().facingMode||camera?.face;
  local.classList.toggle("ak-call-rear",face==="environment");
  swap.hidden=remote.hidden||local.hidden;
  if(swap.hidden)swapped=false;
  overlay.classList.toggle("ak-call-swapped",swapped);
  swap.setAttribute("aria-pressed",String(swapped));
 }
 function clear(){
  swap=null;swapped=false;
  playAttempt++;
  if(remote)remote.onplaying=remote.onpause=null;
  camera?.pending?.stop();camera=null;
  ringHint=null;timedOut=false;stopPreview();cancelIncomingTimeout();refreshOutgoing=useLocal=triedSound=false;ringer.stop();epoch++;working=false;call=null;recovery.reset();pollRecovery.reset();negotiated=remoteApplied=false;started=0;failures=0;if(pc){pc.onconnectionstatechange=null;pc.ontrack=null;pc.close();pc=null;}stream?.getTracks().forEach(t=>t.stop());stream=null;remoteStream=null;if(remote)remote.srcObject=null;if(local)local.srcObject=null;overlay?.remove();overlay=remote=local=avatar=status=diagnostic=controls=null;}
 function end(notice=false){const id=call?.id;clear();if(id){const request=api("calls/end",{id}).catch(()=>{});ending=request;request.finally(()=>{if(ending===request)ending=null;});}if(notice)onNotice?.(words().closed);}
 function reportFailure(phase,error){const text=callFailureText(lang(),phase,error);if(phase==="media"&&call?.incoming&&call.state==="ringing"&&diagnostic){diagnostic.textContent=text;diagnostic.hidden=false;}else onNotice?.(text,true);}
 function clearDiagnostic(){if(diagnostic){diagnostic.hidden=true;diagnostic.textContent="";}}
 function fail(phase="connection",error){end();reportFailure(phase,error);}
 async function acquire(mode,version){beforeMedia?.();const s=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==="video"});if(version!==epoch||!s.getAudioTracks().some(t=>t.readyState==="live")||mode==="video"&&!s.getVideoTracks().some(t=>t.readyState==="live")){s.getTracks().forEach(t=>t.stop());throw Object.assign(Error("Required media track unavailable"),{name:"MediaTrackUnavailable"});}stream=s;}
 function portrait(info){const box=make("div","ak-call-avatar"),pixels=peerAvatar(info.peer);if(hasAvatar(pixels)){const canvas=make("canvas");canvas.width=canvas.height=48;displayThumbnail(canvas,pixels);box.append(canvas);}else box.textContent=(info.alias||"?").charAt(0).toUpperCase();return box;}
 function show(){
  stopPreview();
  trackIncomingExpiry();
  if(!call)return;
  const w=words(),incoming=call.state==="ringing"&&call.incoming;
  if(!overlay){overlay=make("div","ak-call-screen");overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label",w[call.mode]);
   remote=make("video","ak-call-remote");remote.autoplay=true;remote.playsInline=true;remote.hidden=true;
   const video=remote;
   video.onplaying=()=>playbackNeeded(video,false);
   video.onpause=()=>playbackNeeded(video,video.paused&&!video.ended);
   local=make("video","ak-call-local");local.autoplay=true;local.playsInline=true;local.muted=true;local.hidden=true;
   avatar=portrait(call);const identity=make("div","ak-call-identity");identity.append(make("p","ak-call-title",w[call.mode]),avatar,make("strong","ak-call-name",call.alias));status=make("p","ak-call-status");diagnostic=make("p","ak-call-diagnostic");diagnostic.setAttribute("role","alert");diagnostic.hidden=true;ringHint=make("p","ak-call-hint");ringHint.hidden=true;
   identity.append(status,diagnostic,ringHint);
   // A direct click target also receives taps on older touch Safari.
   identity.onclick=event=>enableIncomingSound(event,true);
   controls=make("div","ak-call-controls");overlay.append(remote,local,identity,controls);document.body.append(overlay);
  }
  overlay.classList.toggle("ak-call-incoming",!!incoming);
  overlay.setAttribute("aria-label",incoming?w.incoming+" · "+call.alias:w[call.mode]);
  if(stream&&call.mode==="video"){if(local.srcObject!==stream){local.srcObject=stream;local.play().catch(()=>{});}local.hidden=!stream.getVideoTracks().some(t=>t.enabled&&t.readyState==="live");}
  remote.hidden=call.mode!=="video"||!call.peer_video||!remote.srcObject?.getVideoTracks().length;
  overlay.classList.toggle("ak-call-video-active",!remote.hidden);
  status.textContent=call.state==="ringing"?(call.incoming?w.incoming:w.ring):recovery.reconnecting?w.reconnecting:started?Math.floor((Date.now()-started)/60000)+":"+String(Math.floor((Date.now()-started)/1000)%60).padStart(2,"0"):w.connecting;
  const stateKey=call.state+":"+call.incoming;
  if(controls.dataset.state!==stateKey){controls.dataset.state=stateKey;controls.replaceChildren();
   swap?.remove();swap=null;
   if(call.state==="ringing"&&call.incoming){const accept=action("audio",w.accept,async (b,event)=>{
    if(!event.isTrusted||working||stream||call?.state!=="ringing"||!call.incoming||controls?.querySelector(".ak-call-audio")!==b)return;
    working=true;b.disabled=true;ringer.stop();clearDiagnostic();const v=epoch,id=call.id;let phase="media";try{await acquire(call.mode,v);phase="request";await api("calls/accept",{id});if(v!==epoch){return;}call.state="accepted";show();}catch(error){if(v===epoch){if(phase==="media"){b.disabled=false;reportFailure(phase,error);}else{ignoredCallId=id;clear();reportFailure(phase,error);}}}finally{if(v===epoch){working=false;syncRinger();}}});accept.append(make("span","ak-call-caption",w.accept));controls.append(accept);}
   if(call.state==="ringing"&&!call.incoming){
    const ringButton=make("button","ak-call-sound ak-call-ringtone",w.ringtone);
    ringButton.type="button";ringButton.setAttribute("aria-live","polite");
    ringButton.onclick=event=>{
     if(!event.isTrusted||!timer||!enabled||working||document.hidden||navigator.onLine===false||call?.state!=="ringing")return;
     triedSound=true;
     void ringer.arm().then(updateSoundButton);
     updateSoundButton();
    };
    controls.append(ringButton);
   }
   if(call.state==="accepted"){
    for(const type of ["mic",...(call.mode==="video"?["video"]:[])]){
     const b=action(type,type==="mic"?w.mic:w.camera,(button,event)=>{
      if(!event.isTrusted)return;
      const tracks=type==="mic"?stream?.getAudioTracks():stream?.getVideoTracks();
      if(!tracks?.length)return;
      if(type==="video"){
       if(camera?.busy)return;
       if(tracks[0].readyState!=="live"||tracks[0].muted&&!tracks[0].enabled){void switchCamera(true);return;}
      }
      const enabled=!tracks[0].enabled;
      tracks.forEach(t=>t.enabled=enabled);button.setAttribute("aria-pressed",String(!enabled));
      if(type==="video"){local.hidden=!enabled;sendCamera(enabled);updateCameras();}
     });
     const track=type==="mic"?stream?.getAudioTracks()[0]:stream?.getVideoTracks()[0];
     b.setAttribute("aria-pressed",String(!track?.enabled));controls.append(b);
    }
    if(call.mode==="video"){
     swap=make("button","ak-call-swap");
     swap.type="button";swap.title=w.swap;swap.setAttribute("aria-label",w.swap);
     swap.onclick=()=>{swapped=!swapped;syncPreview();};
     overlay.append(swap);
     controls.append(action("switch",w.flip,(_button,event)=>{if(event.isTrusted)void switchCamera();}));
     updateCameras();
    }
    const sound=make("button","ak-call-sound",w.sound);
    sound.type="button";sound.hidden=true;sound.onclick=playRemote;controls.append(sound);
   }
   const hangup=action("end",incoming?w.decline:w.end,()=>end());
   if(incoming)hangup.append(make("span","ak-call-caption",w.decline));
   controls.append(hangup);
  }
  syncPreview();syncRinger();
 }
 async function start(order,mode,alias,peer,helper){if(!enabled||!capable()||call||working||ending)return;stopPreview();working=true;const v=++epoch,visibility=visibilityVersion;let phase="media";try{await acquire(mode,v);phase="request";const result=await api("calls/start",{order,mode,...(helper?{helper}:{})});if(v!==epoch){api("calls/end",{id:result.id}).catch(()=>{});return;}refreshOutgoing=document.hidden||visibility!==visibilityVersion;call={id:result.id,order_id:order,peer,alias,mode,state:"ringing",incoming:false};show();}catch(error){if(v===epoch)fail(phase,error);}finally{if(v===epoch){working=false;syncRinger();}}}
 function ensurePeer(){
  if(pc)return pc;
  pc=new RTCPeerConnection({iceServers:stunEnabled?[{urls:"stun:stun.cloudflare.com:3478"}]:[]});const connection=pc,version=epoch;remoteStream=new MediaStream();
  stream.getTracks().forEach(t=>{
   const sender=connection.addTrack(t,stream);
   if(t.kind==="video")prepareCamera(sender);
  });
  connection.ontrack=e=>{if(version!==epoch||!remote||!remoteStream)return;const track=e.track;if(!remoteStream.getTracks().some(t=>t.id===track.id))remoteStream.addTrack(track);if(remote.srcObject!==remoteStream)remote.srcObject=remoteStream;show();playRemote();track.addEventListener("unmute",()=>{if(version===epoch&&remote){show();playRemote();}});};
  connection.onconnectionstatechange=()=>{if(version!==epoch||connection!==pc)return;const state=connection.connectionState;if(state==="connected")started=started||Date.now();recovery.update(state);if(call&&state==="connected")show();};
  return connection;
 }
 async function gather(connection){if(connection.iceGatheringState==="complete")return;await new Promise(resolve=>{let timeout;const done=()=>{clearTimeout(timeout);connection.removeEventListener("icegatheringstatechange",check);resolve();};const check=()=>{if(connection.iceGatheringState==="complete")done();};connection.addEventListener("icegatheringstatechange",check);timeout=setTimeout(done,8000);});}
 async function tick(){
  if(polling||working||ending||!timer||navigator.onLine===false||(document.hidden&&!call))return;polling=true;const v=epoch,visibility=visibilityVersion;let phase="poll";
  try{const data=await api("calls/current");if(v!==epoch||!timer||working||ending)return;pollRecovery.reset();const next=!!data.enabled&&capable();stunEnabled=next&&data.stun===true;if(next!==enabled){enabled=next;if(!enabled)stopPreview();if(volumePanel)volumePanel.hidden=!enabled;onEnabled?.();}
   if(!next||!data.call){ignoredCallId=null;if(call){clear();onNotice?.(words().closed);}return;}
   if(call&&call.id!==data.call.id){clear();return;}
   // Another tab may share this login. Never terminate its accepted call merely because this tab has no media.
   if(ignoredCallId===data.call.id)return;
   if(!stream&&(data.call.state==="accepted"||!data.call.incoming)){ignoredCallId=data.call.id;if(call)clear();return;}
   if(call?.state==="accepted"&&data.call.state==="ringing")return;
   if(refreshOutgoing&&!document.hidden&&visibility===visibilityVersion)refreshOutgoing=false;
   if(!call&&data.call.incoming&&data.call.state==="ringing"){
    lastRing=Number.isFinite(data.call.expires)&&data.call.expires<=Date.now()?"expired":"received";
    paintRingState();
   }
   call=data.call;show();
   if(call?.state!=="accepted")return;
   if(!stream||!started&&call.accepted&&Date.now()-call.accepted>40000){fail();return;}
   phase="signal";const connection=ensurePeer(),id=call.id;
   if(!call.incoming&&!negotiated){negotiated=true;await connection.setLocalDescription(await connection.createOffer());await gather(connection);if(v!==epoch)return;await api("calls/signal",{id,kind:"offer",sdp:connection.localDescription.sdp});}
   if(call.incoming&&call.offer&&!negotiated){negotiated=true;await connection.setRemoteDescription({type:"offer",sdp:call.offer});await connection.setLocalDescription(await connection.createAnswer());await gather(connection);if(v!==epoch)return;await api("calls/signal",{id,kind:"answer",sdp:connection.localDescription.sdp});}
   if(!call.incoming&&call.answer&&!remoteApplied){remoteApplied=true;await connection.setRemoteDescription({type:"answer",sdp:call.answer});}failures=0;
  }catch(error){if(v===epoch&&call){if(phase==="poll"&&started&&call.state==="accepted"){if(isTransientCallPollError(error))pollRecovery.update("disconnected");else fail(phase,error);}else if(negotiated&&!started||++failures>=2)fail(phase,error);}}finally{
   polling=false;
   if(refreshOutgoing&&!document.hidden&&visibility!==visibilityVersion)void tick();
  }
 }
 function unlockRinger(event){if(event.isTrusted&&timer&&enabled&&!working&&!document.hidden&&!call&&!ringer.ready)void ringer.arm().then(updateSoundButton);}
 document.addEventListener("click",event=>{
  if(event.target?.closest?.(".ak-call-actions, .ak-call-controls, .ak-call-identity"))return;
  if(call?.incoming)enableIncomingSound(event);
  else unlockRinger(event);
 },true);document.addEventListener("touchend",unlockRinger,{passive:true});document.addEventListener("pointerdown",unlockRinger,{passive:true});document.addEventListener("keydown",unlockRinger);
 window.addEventListener("pagehide",()=>{if(stream||pc)end();else clear();ringer.dispose();});
 document.addEventListener("visibilitychange",()=>{
  stopPreview();visibilityVersion++;
  trackIncomingExpiry();
  if(call?.state==="ringing"&&!call.incoming)refreshOutgoing=true;
  syncRinger();
  if(!document.hidden)void tick();
 });
 window.addEventListener("offline",()=>{stopPreview();ringer.stop();updateSoundButton();});window.addEventListener("online",()=>tick());
 return {volumeControl,get enabled(){return enabled;},buttons(info){const row=make("span","ak-call-actions");for(const mode of ["audio","video"])row.append(action(mode,words()[mode],(_button,event)=>{
  // Touch Safari may deliver only a click. Resume before requesting media.
  if(!event.isTrusted)return;
  unlockRinger(event);
  return start(info.order,mode,info.alias,info.peer,info.helper);
 }));return row;},begin(){if(!timer&&capable()){timer=setInterval(tick,1800);tick();}},stop(){lastRing="none";volumePanel=null;if(timer)clearInterval(timer);timer=null;enabled=false;stunEnabled=false;ignoredCallId=null;if(stream||pc)end();else clear();ringer.dispose();},end};
}

export function createOrderChat({api,getLocale,getUser,getOwnAvatar,getCategories,onViewHelper,resolveHelsinki,helsinkiDate,onChanged,onUnread,onList,onNotice}){
  let active=null, host=null, thread=null, list=[], snapshot="", busy=false, generation=0, older=[], lastVisible=0, visible=false;
  const lang=()=>getLocale(), t=key=>(copy[lang()]||copy.fi)[key],d=key=>(negotiationCopy[lang()]||negotiationCopy.fi)[key]??(disputeCopy[lang()]||disputeCopy.fi)[key];
  const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const btn=(text,fn,cls="")=>{const b=node("button",cls,text);b.type="button";b.addEventListener("click",event=>{event.stopPropagation();fn(b);});return b;};
  const fmt=ms=>new Intl.DateTimeFormat(lang(),{timeZone:"Europe/Helsinki",dateStyle:"medium",timeStyle:"short"}).format(ms);
  const category=id=>{const c=getCategories().find(c=>c.id===id);return c?(c.icon||"🤝")+" "+c[lang()]:"";};
  const voiceWords=()=>voiceCopy[lang()]||voiceCopy.fi;
  const showError=err=>{const message=({voice_encryption_unavailable:({ru:"Защищённые голосовые сообщения пока не настроены",fi:"Suojattuja ääniviestejä ei ole vielä määritetty",en:"Secure voice messages are not configured yet"})[lang()],voice_limit:voiceWords().limit,voice_invalid:voiceWords().error,hold_too_short:t("hold"),customer_occupied:t("conflict"),helper_unavailable:t("unavailable"),invalid_time:t("invalid"),order_locked:t("locked")})[err.code]||t("error");onNotice?.(message,true);};
  const composerDrafts=new Map(),editDrafts=new Map();let draftAccount=null,chatFilter="all",chatQuery="";const mw=()=>messageActionsCopy[lang()]||messageActionsCopy.fi;
  const peer=o=>o.customer===getUser()?.id?(o.helper??o.provider):o.customer;
  const party=o=>peer(o)===o.customer?mw().customer:mw().helper;
  const safePeer=o=>Number.isSafeInteger(peer(o))&&peer(o)>0&&peer(o)!==getUser()?.id;
  const hasDraft=()=>editDrafts.size>0||[...composerDrafts.values()].some(v=>v.trim())||!!host?.querySelector(".chat-proposal-form > *");
  const discardDrafts=()=>{editDrafts.clear();composerDrafts.clear();host?.querySelector(".chat-proposal-form")?.replaceChildren();};
  const voicePlayers=new Map();let playingVoice=null;
  const clearVoicePlayers=()=>{for(const p of voicePlayers.values())p.dispose();voicePlayers.clear();playingVoice=null;};
  let stopRecording=null;const calls=createCallController({api,lang,peerAvatar:id=>list.find(item=>peer(item)===id&&hasAvatar(item.avatar))?.avatar,onEnabled:()=>{if(thread&&visible)renderThread();},onNotice,beforeMedia:()=>{stopRecording?.();clearVoicePlayers();}});const reset=()=>{stopRecording?.();clearVoicePlayers();generation++;active=null;thread=null;older=[];snapshot="";lastVisible=0;busy=false;};
  function mount(element){
    const account=getUser()?.id??null;if(account!==draftAccount){calls.stop();editDrafts.clear();composerDrafts.clear();chatFilter="all";chatQuery="";draftAccount=account;}
    reset();list=[];host=element;visible=false;
    if(!host||account===null){calls.stop();return;}
    calls.begin();
    host.replaceChildren();
    const header=node("div","chat-center-heading");
    const open=btn("💬 "+t("title"),()=>{if(active){reset();renderList();refresh();}},"chat-center-button");
    const count=node("span","chat-badge","0");count.hidden=true;open.append(count);header.append(open);
    const panel=node("div","chat-panel");panel.hidden=true;
    panel.append(node("div","chat-content"),node("p","chat-notice"));host.append(header,calls.volumeControl(),panel);
  }
  function renderList(){
    if(!host||active)return;
    const target=host.querySelector(".chat-content"),w=chatListCopy[lang()]||chatListCopy.fi;
    const focusSearch=target.querySelector(".chat-list-search")===document.activeElement;
    const caret=focusSearch?document.activeElement.selectionStart:null;
    target.replaceChildren();
    const toolbar=node("div","chat-list-toolbar"),search=node("input","chat-list-search");search.type="search";search.placeholder=w.search;search.setAttribute("aria-label",w.search);search.value=chatQuery;
    const tabs=node("div","chat-list-tabs");tabs.setAttribute("role","group");const rows=node("div","chat-list-rows");
    const isClosed=state=>["offerClosed","complete","cancelled","resolved"].includes(state);
    const matches=(item,key)=>{const state=chatListState(item);return key==="all"||key==="active"&&!isClosed(state)||key==="unread"&&item.unread>0||key==="waiting"&&state==="pending"||key==="closed"&&isClosed(state)||key==="disputes"&&["dispute","resolved"].includes(state);};
    const keys=["all","active","unread","waiting","closed","disputes"],items=list.filter(safePeer);
    for(const key of keys){const button=btn(w[key]+" · "+items.filter(item=>matches(item,key)).length,()=>{chatFilter=key;for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.chatFilter===key));paintRows();},"chat-filter");button.dataset.chatFilter=key;button.setAttribute("aria-pressed",String(chatFilter===key));tabs.append(button);}
    function stamp(ms){if(!ms)return "";const date=new Date(Number(ms));if(!Number.isFinite(date.getTime()))return "";const zone="Europe/Helsinki",day=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}),time=new Intl.DateTimeFormat(lang(),{timeZone:zone,hour:"2-digit",minute:"2-digit"}).format(date);if(day.format(date)===day.format(Date.now()))return time;if(day.format(date)===day.format(Date.now()-86400000))return w.yesterday+" "+time;return new Intl.DateTimeFormat(lang(),{timeZone:zone,day:"numeric",month:"short",year:date.getFullYear()===new Date().getFullYear()?undefined:"numeric"}).format(date);}
    function paintRows(){
      rows.replaceChildren();
      const query=chatQuery.trim().toLocaleLowerCase(),visibleItems=items.filter(item=>matches(item,chatFilter)&&(!query||[item.alias,category(item.category),"#"+item.id,String(item.id)].some(v=>String(v||"").toLocaleLowerCase().includes(query))));
      if(!visibleItems.length)rows.append(node("p","chat-muted",w.empty));
      for(const item of visibleItems){
        const state=chatListState(item),b=node("div","chat-list-item"+(item.unread?" chat-unread-item":"")),open=btn("",()=>openOrder(item.id,undefined,item.helper),"chat-list-open");open.setAttribute("aria-label",item.alias+" · "+category(item.category));b.dataset.chatOrderId=String(item.id);b.dataset.chatState=state;
        const avatar=node(hasAvatar(item.avatar)?"button":"span","chat-list-avatar");if(hasAvatar(item.avatar)){avatarPreviewButton(avatar,()=>item.avatar,()=>item.alias,lang,()=>api('chat/list?photo='+peer(item)));const canvas=node("canvas");canvas.width=canvas.height=48;displayThumbnail(canvas,item.avatar);avatar.append(canvas);}else{avatar.textContent=String(item.alias||"?").trim().slice(0,1).toLocaleUpperCase()||"?";}
        const body=node("span","chat-list-text"),top=node("span","chat-list-top"),name=node("strong","chat-list-name",item.alias);top.append(name);
        if(item.rating_count>0&&Number.isFinite(Number(item.rating))){const value=new Intl.NumberFormat(lang(),{minimumFractionDigits:1,maximumFractionDigits:1}).format(Number(item.rating));const rating=node("span","chat-list-rating","★ "+value+" ("+item.rating_count+")");rating.setAttribute("aria-label",w.rating+" "+value+" / 5 ("+item.rating_count+")");top.append(rating);}
        const subject=node("span","chat-list-subject"),c=getCategories().find(c=>c.id===item.category),serviceIcon=node("span","chat-list-service-icon");serviceIcon.setAttribute("aria-hidden","true");if(c?.id===13)serviceIcon.innerHTML=volunteerIcon;else serviceIcon.textContent=c?.icon||"🤝";const serviceName=node("span","chat-list-service-name"),serviceLabel=c?.[lang()]||t("order");if(lang()==="ru"&&serviceLabel==="Сборка мебели и мелкий ремонт"){serviceName.append(node("span","chat-service-phrase","Сборка мебели"),document.createTextNode(" "),node("span","chat-service-phrase","и мелкий ремонт"));}else serviceName.textContent=serviceLabel;subject.append(serviceIcon,serviceName);
        const preview=node("span","chat-preview",item.last_kind?item.last_kind==="text"?(item.last_deleted?mw().deleted:isVoice(item.last_body)?"🎤 "+voiceWords().message:(item.last_admin?d("admin")+": ":"")+item.last_body):item.last_kind==="proposal"?t("pending"):t(item.last_body)||t("title"):t("noMessages"));if(item.last_deleted)preview.classList.add("chat-preview-deleted");
        body.append(subject,preview);
        const time=node("span","chat-list-time",stamp(item.last_at)),meta=node("span","chat-list-meta");meta.append(node("span","chat-list-state state-"+state,w[state]));
        const counts=node("span","chat-list-counts"),total=node("span","chat-list-total",String(item.message_count??0));total.title=w.messages+": "+(item.message_count??0);total.setAttribute("aria-label",total.title);counts.append(total);
        if(item.unread){const unread=node("span","chat-badge",String(item.unread));unread.setAttribute("aria-label",w.unreadCount+": "+item.unread);counts.append(unread);}meta.append(counts);b.append(top,time,avatar,body,meta,open);rows.append(b);
      }
    }
    search.addEventListener("input",()=>{chatQuery=search.value;paintRows();});toolbar.append(search,tabs);target.append(toolbar,rows);paintRows();
    if(focusSearch){search.focus({preventScroll:true});try{search.setSelectionRange(caret,caret);}catch{}}
  }
  async function refresh(interactive=false){
    if(!host?.isConnected||!getUser()||busy)return;
    const current=++generation, root=host, id=active;
    try{
      const data=await api("chat/list");
      if(current!==generation||root!==host||!root.isConnected)return;
      const valid=data.filter(safePeer);const changed=JSON.stringify(list)!==JSON.stringify(valid);list=valid;
      onList?.(data);
      const count=list.reduce((sum,x)=>sum+x.unread,0);
      onUnread?.(count);
      const badge=host.querySelector(".chat-center-button .chat-badge");badge.textContent=count;badge.hidden=!count;
      if(!id){if(changed&&!host.querySelector(".chat-panel").hidden)renderList();return;}
      if(!visible||host.querySelector(".chat-panel").hidden||document.hidden)return;
      const next=await api(threadPath(id));
      if(current!==generation||id!==active||root!==host||!visible||document.hidden)return;
      if(next.promoted){const saved=composerDrafts.get(id);if(saved&&!composerDrafts.has(next.id))composerDrafts.set(next.id,saved);composerDrafts.delete(id);await openOrder(next.id);return;}
      if(!next.order||!safePeer(next.order)){reset();renderList();onNotice?.(mw().self,true);return;}
      thread=next;
      const key=JSON.stringify(next);
      if(key!==snapshot){
        snapshot=key;
        renderThread();
      }
      const last=next.messages.at(-1)?.id||0;
      if(last>lastVisible){await api(chatRoute(id,"read"),{...chatArgs(id),last});if(active===id)lastVisible=last;}
    }catch(err){if(interactive&&id===active&&root===host&&!host.querySelector(".chat-panel").hidden)showError(err);}
  }
  function showScreen(){
    if(!host)return;
    visible=true;calls.begin();
    const panel=host.querySelector(".chat-panel");
    if(panel.hidden){panel.hidden=false;if(!active)renderList();}
    refresh();
  }
  function hideScreen(){stopRecording?.();clearVoicePlayers();snapshot="";visible=false;generation++;}
  async function openCenter({all=false}={}){
    if(!host||busy)return;
    if(all){chatFilter="all";chatQuery="";}
    reset();visible=true;calls.begin();host.querySelector(".chat-panel").hidden=false;renderList();
    await refresh(true);
  }
  const chatArgs=key=>typeof key==="string"?{id:Number(key.split(":")[1]),helper:Number(key.split(":")[2])}:{id:key};
  const chatRoute=(key,action)=>"chat/"+(typeof key==="string"?"pre/":"")+action;
  const threadPath=(key,before)=>chatRoute(key,"thread")+"?"+new URLSearchParams({...chatArgs(key),...(before?{before}:{})}).toString();
  async function openOrder(id,kind,helper){
    if(!host)return;
    reset();visible=true;calls.begin();active=helper?"pre:"+Number(id)+":"+Number(helper):Number(id);host.querySelector(".chat-panel").hidden=false;
    host.querySelector(".chat-content").replaceChildren(node("p","chat-muted",t("title")+"…"));
    await refresh(true);
    if(kind==="dispute"&&thread&&!thread.preliminary&&!thread.dispute)showDisputeForm();else if(kind&&thread?.can_propose&&!thread.pending_id)showProposalForm(kind);
  }
  function proposalCard(message){
    const p=node("div","chat-proposal");
    p.append(node("strong","",t(message.proposal_kind==="move"?"moveTitle":"cancelTitle")));
    if(message.reason)p.append(translationText(node("p",""),message.reason,lang(),"proposal"));
    if(message.proposal_kind==="move"){
      p.append(node("span","chat-muted",t("new")),node("strong","chat-new-time",fmt(message.new_start)+" – "+fmt(message.new_end)));
    }
    p.append(node("p","chat-muted",t(message.status)));
    if(message.status==="pending"&&thread.can_propose){
      const actions=node("div","decision-actions");
      if(message.proposer===getUser().id)actions.append(btn(t("withdraw"),()=>decide(message.proposal_id,"withdrawn"),"secondary-action"));
      else actions.append(btn(t("accept"),()=>decide(message.proposal_id,"accepted")),btn(t("reject"),()=>decide(message.proposal_id,"rejected"),"secondary-action"));
      p.append(actions);
    }
    return p;
  }
  function renderThread(){
    const target=host.querySelector(".chat-content");
    let shell=target.querySelector(".chat-thread");
    if(!shell){
      target.replaceChildren();shell=node("div","chat-thread");
      shell.append(btn("‹ "+t("back"),()=>{reset();renderList();refresh();},"chat-back"),node("h3","chat-person"),node("p","chat-order-meta"),node("div","chat-commands"),node("div","chat-proposal-form"),node("div","chat-messages"),node("p","chat-usage-rule"),node("div","chat-compose"));target.append(shell);
    }
    const o=thread.order,heading=shell.querySelector(".chat-person");heading.textContent=party(o)+" · "+o.alias+" (#"+peer(o)+")";const photo=list.find(item=>peer(item)===peer(o)&&hasAvatar(item.avatar))?.avatar;if(photo){const avatar=node("button","chat-thread-avatar"),canvas=node("canvas");canvas.width=canvas.height=48;displayThumbnail(canvas,photo);avatar.append(canvas);avatarPreviewButton(avatar,()=>photo,()=>o.alias,lang,()=>api('chat/list?photo='+peer(o)));heading.prepend(avatar); }
    if(getUser().pilot_role==="customer"&&onViewHelper){const view=btn({ru:"Посмотреть анкету",fi:"Katso esittely",en:"View profile"}[lang()],()=>onViewHelper(peer(o)),"secondary-action chat-profile-link");heading.append(view);}
    if(calls.enabled&&thread.can_write&&!thread.dispute)heading.append(calls.buttons({order:o.id,alias:o.alias,peer:peer(o),helper:thread.preliminary?o.helper:undefined}));
    shell.querySelector(".chat-order-meta").textContent=category(o.category)+" · #"+o.id+" · "+fmt(o.start)+" – "+fmt(o.end);
    const command=shell.querySelector(".chat-commands");const oldEvidence=command.querySelector(".dispute-evidence-panel");command.replaceChildren();
    const task=node("div","task-description-card");task.append(node("strong","",mw().task),o.task_description?translationText(node("p",""),o.task_description,lang(),"order"):node("p","",mw().legacy));command.append(task,node("p","chat-recipient",mw().you+": "+(o.customer===getUser().id?mw().customer:mw().helper)+" · #"+getUser().id+" → "+mw().to+": "+party(o)+" · #"+peer(o)));
    const pending=!!thread.pending_id;
    if(thread.can_propose&&!pending)command.append(btn(t("move"),()=>showProposalForm("move")),btn(t("cancel"),()=>showProposalForm("cancel"),"secondary-action"));
    if(thread.preliminary)command.append(node("p","chat-muted",t("preHint")));
    else if(!thread.dispute)command.append(btn(d("open"),showDisputeForm,"secondary-action dispute-open"));
    else{
      const info=node("div","chat-proposal dispute-info");
      const q=thread.dispute;
      const last=thread.negotiation?.at(-1),stage=disputeStage({customer:o.customer,provider:o.provider,dispute_status:q.status,dispute_escalated:q.escalated,dispute_round:last?.round,dispute_offer_status:last?.status,dispute_proposer:last?.proposer,dispute_decided_by:last?.decided_by,dispute_total:q.settlement_total,paid_kind:q.paid_kind,paid_amount:q.paid_amount,paid_returned:q.paid_returned,paid_debt:q.paid_debt},getUser().id,lang());
      info.append(node("strong","","⚖ "+stage.title),node("p","",stage.hint),node("p","",d(q.reason)),node("p","chat-muted",d("request")+": "+d(q.requested==="payment"?"payment_request":q.requested==="other"?"other_request":q.requested)));
      const money=x=>new Intl.NumberFormat(lang(),{style:"currency",currency:"EUR"}).format(x/100);
      const totals=node("div","dispute-amount-summary");for(const line of disputeAmountLines(lang(),q.requested_refund_cents,last?last.refund_cents:q.requested_refund_cents,q.paid_amount??q.settlement_refund))totals.append(node("p","",line));info.append(totals);
      if(q.status==="open"&&!q.escalated)info.append(node("p","chat-muted",d("frozen")));
      if(thread.negotiation?.length)renderNegotiation(info,q);
      if(q.resolution)info.append(translationText(node("p",""),q.resolution,lang(),"dispute"));
      const paid=paidDisputeDetails(q,lang());if(paid)for(const line of paid.lines)info.append(node("p","",line));
      if(q.settlement_total!=null){const money=x=>new Intl.NumberFormat(lang(),{style:"currency",currency:"EUR"}).format(x/100);info.append(node("p","chat-muted",d("test")),node("p","",d("refund")+": "+money(q.settlement_refund)),node("p","",d("earning")+": "+money(q.settlement_helper)),node("p","",d("fee")+": "+money(q.settlement_fee)));}
      const evidenceKey=String(o.id)+":"+String(q.status)+":"+String(getUser().id)+":"+lang();const evidence=oldEvidence?.dataset.caseKey===evidenceKey?oldEvidence:disputeEvidencePanel({api,locale:lang(),id:o.id,customer:o.customer,provider:o.provider,viewer:getUser().id,open:q.status==="open"});evidence.dataset.caseKey=evidenceKey;info.append(evidence);
      command.append(info);
    }
    const formRoot=shell.querySelector(".chat-proposal-form");
    const lastOffer=thread.negotiation?.at(-1);
    const keepCounter=formRoot.querySelector(".negotiation-form")&&thread.dispute?.status==="open"&&!thread.dispute.escalated&&lastOffer?.status==="rejected"&&lastOffer.decided_by===getUser().id;
    if(!keepCounter&&((!thread.can_propose||pending)&&!formRoot.querySelector(".dispute-form")||thread.dispute))formRoot.replaceChildren();
    const messages=shell.querySelector(".chat-messages"),atBottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<60;
    const openMenu=messages.querySelector(".message-menu[open]");if(openMenu){snapshot="";return;}

    messages.replaceChildren();
    const all=[...older,...thread.messages];
    const validVoices=new Set(all.filter(m=>!m.deleted&&isVoice(m.body)&&m.voice_available!==false).map(m=>m.body));for(const [token,p] of voicePlayers)if(!validVoices.has(token)){p.dispose();voicePlayers.delete(token);}
    if(thread.messages.length===100)messages.append(btn(t("older"),async()=>{try{const previous=await api(threadPath(active,all[0].id));older=[...previous.messages,...older];renderThread();}catch(err){showError(err);}},"chat-back"));
    if(!all.length)messages.append(node("p","chat-muted",thread.can_write?t("noMessages"):t("readOnly")));
    let previousDay="";
    for(const m of all){
      const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Helsinki",year:"numeric",month:"2-digit",day:"2-digit"}).format(m.created);
      if(day!==previousDay){messages.append(node("div","messenger-date",new Intl.DateTimeFormat(lang(),{timeZone:"Europe/Helsinki",dateStyle:"medium"}).format(m.created)));previousDay=day;}
      if(m.kind==="proposal"){messages.append(proposalCard(m));continue;}
      if(m.kind==="decision"){messages.append(node("p","chat-system",t(m.body)+" · "+fmt(m.created)));continue;}
      const own=m.sender===getUser().id&&!m.dispute_admin,bubble=node("div","chat-bubble"+(m.dispute_admin?" admin-message":own?" own":"")+(m.deleted?" message-deleted":""));
      if(m.dispute_admin)bubble.append(node("strong","",d("admin")));
      const key=String(active)+":"+m.id,draft=editDrafts.get(key),editable=own&&m.editable===1&&!m.deleted;
      if(editable&&draft){
        const input=node("textarea","chat-edit-input");input.rows=3;input.maxLength=textLimit("chat");input.value=draft.text;input.setAttribute("aria-label",mw().edit);input.oninput=()=>{draft.text=input.value;};
        const buttons=node("div","chat-text-actions");
        buttons.append(btn(mw().save,async b=>{const text=input.value.trim();if(!text||text.length>textLimit("chat"))return input.focus();b.disabled=true;await mutate("chat/edit",{message:m.id,revision:draft.revision,text},result=>{editDrafts.delete(key);older=older.map(x=>x.id===m.id?{...x,body:text,revision_id:result.revision,edited_at:Date.now()}:x);});b.disabled=false;}),btn(mw().cancel,()=>{editDrafts.delete(key);renderThread();}));
        bubble.append(input,buttons);characterCounter(input,"chat",lang());
      }else{
        if(!m.deleted&&isVoice(m.body)){bubble.classList.add("voice-bubble");bubble.append(voicePlayer(m,o,own));}else bubble.append(m.deleted?node("p","",mw().deleted):translationText(node("p",""),m.body,lang(),"chat",m.kind==="text"?{order:o.id,message:m.id,...(thread.preliminary?{helper:o.helper}:{})}:undefined));
        if(editable){const edit=btn(mw().edit,()=>{bubble.querySelector("details").open=false;editDrafts.set(key,{text:m.body,revision:m.revision_id??null});renderThread();host.querySelector(".chat-edit-input")?.focus();}),remove=btn(mw().remove,async b=>{bubble.querySelector("details").open=false;if(!confirm(mw().confirm))return;b.disabled=true;await mutate("chat/delete",{message:m.id,revision:m.revision_id??null},()=>{editDrafts.delete(key);older=older.map(x=>x.id===m.id?{...x,body:"",deleted:1}:x);});b.disabled=false;});remove.classList.add("message-danger");messageMenu(bubble,isVoice(m.body)?[remove]:[edit,remove],{ru:"Действия с сообщением",fi:"Viestin toiminnot",en:"Message actions"}[lang()]);}
      }
      const meta=node("small","messenger-meta",messengerTime(m.created,lang())+(m.edited_at&&!m.deleted?" · "+mw().edited:""));meta.title=fmt(m.created);
      if(own&&!m.deleted){const read=m.id<=thread.other_read,tick=node("span","messenger-tick"+(read?" read":""),read?"✓✓":"✓");tick.setAttribute("aria-label",read?t("read"):{ru:"Отправлено",fi:"Lähetetty",en:"Sent"}[lang()]);meta.append(tick);}
      bubble.append(meta);messages.append(bubble);
    }
    if(atBottom)messages.scrollTop=messages.scrollHeight;
    const composer=shell.querySelector(".chat-compose"),rule=shell.querySelector(".chat-usage-rule"),hints=briefHints[lang()],usage=thread.chatUsage;
    const warned=!!usage?.warning&&usage.chars>=usage.warning;
    rule.textContent=(warned?hints.chatWarning:hints.chatRule)+(usage?" "+hints.today+": "+Number(usage.chars||0).toLocaleString(lang())+" "+words(lang()).chars+".":"");rule.classList.toggle("chat-usage-warning",warned);rule.setAttribute("role",warned?"status":"note");
    const oldCounter=shell.querySelector(":scope > .character-counter");if(!thread.can_write)oldCounter?.remove();
    if(thread.can_write&&!composer.querySelector("textarea:not([readonly])")){
      composer.replaceChildren();const input=node("textarea","");input.maxLength=textLimit("chat");input.rows=1;input.placeholder=t("placeholder");input.setAttribute("aria-label",mw().to+": "+party(o)+" "+o.alias);
      const draftKey=active;input.value=composerDrafts.get(draftKey)||"";input.addEventListener("input",()=>{if(input.value.trim())composerDrafts.set(draftKey,input.value);else composerDrafts.delete(draftKey);});
      let sending=false;const send=messengerSend(btn(t("send"),async b=>{const text=input.value.trim(),sent=input.value;if(!text||sending)return;sending=true;b.disabled=true;try{const ok=await mutate("chat/send",{text},()=>{if(input.value===sent){input.value="";input.dispatchEvent(new Event("input"));composerDrafts.delete(draftKey);}});if(ok&&composerDrafts.get(draftKey)===sent)composerDrafts.delete(draftKey);if(ok){const messages=shell.querySelector(".chat-messages");messages.scrollTop=messages.scrollHeight;}}finally{sending=false;size();}}),t("send"));
      const voice=typeof MediaRecorder!=="undefined"&&navigator.mediaDevices?.getUserMedia?voiceRecorder(draftKey,composer,input,()=>size()):null;
      const size=()=>{input.style.height="auto";input.style.height=Math.min(128,Math.max(44,input.scrollHeight+2))+"px";send.disabled=sending||!input.value.trim();send.hidden=!!voice&&!input.value.trim()||composer.classList.contains("voice-active");if(voice)voice.hidden=!composer.classList.contains("voice-active")&&!!input.value.trim();};
      input.addEventListener("input",size);composer.append(input,send);if(voice)composer.append(voice);oldCounter?.remove();const counter=characterCounter(input,"chat",lang());if(counter)composer.after(counter);size();
    }else if(!thread.can_write){stopRecording?.();composer.replaceChildren(node("p","chat-muted",t(thread.preliminary?"preClosed":"readOnly")));const saved=composerDrafts.get(active);if(saved){const key=active,notice={ru:"Неотправленный черновик (чат закрыт)",fi:"Lähettämätön luonnos (keskustelu suljettu)",en:"Unsent draft (conversation closed)"}[lang()];const text=node("textarea","");text.value=saved;text.readOnly=true;text.setAttribute("aria-label",notice);composer.append(node("p","chat-muted",notice),text,btn({ru:"Удалить черновик",fi:"Poista luonnos",en:"Discard draft"}[lang()],()=>{composerDrafts.delete(key);renderThread();},"secondary-action"));}}
  }
  function voicePlayer(m,o,own){
    const w=voiceWords(),row=node("div","chat-voice-message"),avatar=node("span","chat-voice-sender"),name=own?(getUser()?.alias||""):(o.alias||"");
    const pixels=own?getOwnAvatar?.():list.find(item=>peer(item)===m.sender&&hasAvatar(item.avatar))?.avatar;
    if(hasAvatar(pixels)){const canvas=node("canvas");canvas.width=canvas.height=48;displayThumbnail(canvas,pixels);avatar.append(canvas);}else avatar.textContent=(name.trim().charAt(0)||"?").toUpperCase();
    avatar.setAttribute("role","img");avatar.setAttribute("aria-label",name||w.message);const mic=node("span","chat-voice-sender-mic");mic.setAttribute("aria-hidden","true");mic.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></svg>';avatar.append(mic);
    const middle=node("div","chat-voice-track"),wave=node("div","chat-voice-play-wave"),bars=Array.from({length:34},()=>node("i"));wave.setAttribute("aria-hidden","true");wave.append(...bars);
    const seek=node("input","chat-voice-seek");seek.type="range";seek.min="0";seek.max="30";seek.step=".1";seek.value="0";seek.setAttribute("aria-label",({ru:"Позиция воспроизведения",fi:"Toistokohta",en:"Playback position"})[lang()]);
    const lane=node("div","chat-voice-lane");lane.append(wave,seek);const stamp=node("span","chat-voice-duration");middle.append(lane,stamp);
    const toggle=btn("",()=>state.toggle(),"chat-voice-play");row.append(toggle,middle,avatar);
    const time=n=>Math.floor(Math.max(0,n)/60)+":"+String(Math.floor(Math.max(0,n)%60)).padStart(2,"0");
    const pauseLabel=({ru:"Пауза",fi:"Tauko",en:"Pause"})[lang()];
    let state=voicePlayers.get(m.body);
    if(!state){
      const key=active,token=m.body,audio=new Audio();audio.preload="none";
      let url=null,loading=false,dead=false,failed=false,amplitudes=null,duration=m.voice_duration||0;
      const paint=()=>{if(dead||!state.view)return;const v=state.view,playing=!audio.paused&&!audio.ended,elapsed=audio.currentTime||0,total=duration||0;
        v.toggle.innerHTML=playing?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4h4v16H7zm6 0h4v16h-4z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3v18l15-9z"/></svg>';
        v.toggle.setAttribute("aria-label",playing?pauseLabel:w.play);v.toggle.title=playing?pauseLabel:w.play;v.toggle.disabled=loading||failed;
        v.stamp.textContent=failed?w.expired:time(playing||elapsed>0?elapsed:total);v.seek.max=String(total||30);v.seek.value=String(elapsed);v.seek.disabled=!url||failed;
        v.bars.forEach((bar,i)=>{bar.style.height=(amplitudes?.[i]||3)+"px";bar.classList.toggle("played",total>0&&i/(v.bars.length-1)<=elapsed/total);});v.lane.style.setProperty("--voice-progress",total?Math.min(100,elapsed/total*100)+"%":"0%");
      };
      async function decodeWave(bytes){let ctx;try{const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;ctx=new AudioContextClass();const decoded=await ctx.decodeAudioData(bytes.slice(0));if(dead)return;const data=decoded.getChannelData(0),n=34;amplitudes=Array.from({length:n},(_,i)=>{let peak=0;const start=Math.floor(i*data.length/n),end=Math.floor((i+1)*data.length/n);for(let j=start;j<end;j+=Math.max(1,Math.floor((end-start)/200)))peak=Math.max(peak,Math.abs(data[j]));return Math.max(3,Math.min(28,3+Math.sqrt(peak)*25));});paint();}catch{}finally{if(ctx&&ctx.state!=="closed")ctx.close().catch(()=>{});}}
      state={audio,view:null,update:metadata=>{duration=metadata.voice_duration||duration;if(metadata.voice_available===false){failed=true;audio.pause();}paint();},dispose:()=>{dead=true;audio.pause();audio.removeAttribute("src");audio.load();if(url)URL.revokeObjectURL(url);if(playingVoice===state)playingVoice=null;},toggle:async()=>{
        if(dead||loading||failed)return;
        if(!audio.paused){audio.pause();paint();return;}
        if(playingVoice&&playingVoice!==state)playingVoice.audio.pause();playingVoice=state;
        if(!url){loading=true;paint();try{const data=await api(chatRoute(key,"voice")+"?"+new URLSearchParams({...chatArgs(key),message:m.id}));if(dead||active!==key)return;
          if(!["audio/webm","audio/mp4","audio/ogg"].includes(data.mime)||typeof data.audio!=="string")throw Error("audio");
          const bytes=Uint8Array.from(atob(data.audio),c=>c.charCodeAt(0));duration=data.duration||duration;url=URL.createObjectURL(new Blob([bytes],{type:data.mime}));audio.src=url;decodeWave(bytes.buffer);
        }catch{if(!dead){failed=true;paint();}return;}finally{loading=false;paint();}}
        if(!dead&&playingVoice===state){try{await audio.play();}catch{onNotice?.(w.error,true);}paint();}
      }};
      for(const event of ["play","pause","timeupdate","loadedmetadata","durationchange"])audio.addEventListener(event,paint);
      audio.addEventListener("ended",()=>{audio.currentTime=0;paint();});audio.addEventListener("error",()=>{if(!dead){failed=true;paint();}});
      if(m.voice_available!==false)voicePlayers.set(token,state);
    }
    state.view={toggle,bars,stamp,seek,lane};seek.addEventListener("input",()=>{try{state.audio.currentTime=Number(seek.value);}catch{}});
    state.update(m);return row;
  }
  function voiceRecorder(key,composer,input,sync){
    const w=voiceWords(),wrap=node("div","chat-voice-record"),status=node("span","chat-voice-status");
    status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    let recorder=null,stream=null,timer=null,started=0,parts=[],blob=null,objectUrl=null,run=0,context=null,analyser=null,samples=null,duration=0,preview=null,phase="idle";
    const icon=(button,label,path)=>{button.setAttribute("aria-label",label);button.title=label;button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';return button;};
    const micPath='<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>';
    const stopPath='<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>';
    const playPath='<path d="m8 5 12 7-12 7Z" fill="currentColor"/>';
    const pausePath='<path d="M9 5v14m6-14v14" stroke-width="3"/>';
    const wave=node("div","chat-voice-wave"),bars=Array.from({length:28},()=>node("i",""));wave.setAttribute("aria-hidden","true");wave.append(...bars);
    const clock=node("span","chat-voice-clock","0:00"),field=node("div","chat-voice-field");field.append(wave,clock);
    const time=n=>"0:"+String(Math.min(30,Math.max(0,Math.floor(n)))).padStart(2,"0");
    const release=()=>{clearInterval(timer);timer=null;if(stream){for(const track of stream.getTracks())track.stop();stream=null;}if(context){const ctx=context;context=null;if(ctx.state!=="closed")ctx.close().catch(()=>{});}analyser=null;samples=null;};
    const display=(next)=>{phase=next;composer.classList.toggle("voice-active",next!=="idle");wrap.dataset.voicePhase=next;input.hidden=next!=="idle";mic.hidden=next!=="idle"&&next!=="recording"&&next!=="pending";cancel.hidden=next==="idle";field.hidden=next==="idle";play.hidden=next!=="preview";sendVoice.hidden=next!=="preview";sync();};
    const cleanup=()=>{run++;const rec=recorder;recorder=null;if(rec?.state==="recording"){rec.onstop=null;rec.stop();}release();if(preview){preview.pause();preview.remove();preview=null;}if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;blob=null;parts=[];status.textContent="";clock.textContent="0:00";for(const bar of bars)bar.style.height="3px";icon(mic,w.record,micPath);mic.disabled=false;sendVoice.disabled=false;display("idle");if(stopRecording===cleanup)stopRecording=null;};
    const cancel=icon(btn("",cleanup,"chat-voice-icon chat-voice-cancel"),w.cancel,'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>');
    const play=icon(btn("",()=>{if(!preview)return;if(preview.paused)preview.play().catch(()=>onNotice?.(w.error,true));else preview.pause();},"chat-voice-icon chat-voice-preview-play"),w.play,playPath);
    const sendVoice=messengerSend(btn("",async b=>{if(!blob||phase!=="preview")return;const current=run;b.disabled=true;cancel.disabled=true;try{const audio=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.readAsDataURL(blob);});if(current!==run||active!==key)return;const ok=await mutate("chat/send",{voice:{audio,mime:blob.type,duration}});if(ok&&current===run)cleanup();else if(current===run)b.disabled=false;}catch{if(current===run){b.disabled=false;onNotice?.(w.error,true);}}finally{cancel.disabled=false;}},"chat-voice-send"),w.send);
    const mic=icon(btn("",async()=>{
      if(phase==="recording"){if(recorder?.state==="recording"){mic.disabled=true;recorder.stop();}return;}
      if(phase!=="idle")return;
      const current=++run;stopRecording=cleanup;display("pending");mic.disabled=true;status.textContent=w.record;
      try{
        const types=["audio/webm;codecs=opus","audio/ogg;codecs=opus","audio/mp4;codecs=mp4a.40.2","audio/mp4"];
        const mime=types.find(x=>MediaRecorder.isTypeSupported?.(x));if(!mime)throw Error(w.unsupported);
        const acquired=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
        if(current!==run||active!==key||!wrap.isConnected){acquired.getTracks().forEach(t=>t.stop());return;}
        stream=acquired;const rec=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:24000});recorder=rec;parts=[];
        try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){context=new Audio();analyser=context.createAnalyser();analyser.fftSize=256;context.createMediaStreamSource(stream).connect(analyser);samples=new Uint8Array(analyser.fftSize);context.resume().catch(()=>{});}}catch{}
        rec.ondataavailable=e=>{if(current===run&&e.data.size)parts.push(e.data);};
        rec.onerror=()=>{if(current===run){cleanup();onNotice?.(w.error,true);}};
        rec.onstop=()=>{if(current!==run)return;release();if(active!==key||!wrap.isConnected){cleanup();return;}
          duration=Math.max(1,Math.min(30,Math.ceil((Date.now()-started)/1000)));blob=new Blob(parts,{type:(rec.mimeType||mime).split(";")[0]});
          if(!blob.size||blob.size>184275){cleanup();onNotice?.(w.error,true);return;}
          objectUrl=URL.createObjectURL(blob);preview=node("audio","chat-voice-preview-audio");preview.src=objectUrl;preview.preload="metadata";wrap.append(preview);
          const pauseLabel=({ru:"Пауза",fi:"Tauko",en:"Pause"})[lang()];
          preview.onplay=()=>icon(play,pauseLabel,pausePath);preview.onpause=()=>icon(play,w.play,playPath);preview.onended=()=>{clock.textContent=time(duration);icon(play,w.play,playPath);};preview.ontimeupdate=()=>{clock.textContent=time(preview.currentTime);};
          clock.textContent=time(duration);status.textContent=w.message+" · "+duration+" s";display("preview");
        };
        rec.start();started=Date.now();icon(mic,w.stop,stopPath);mic.disabled=false;display("recording");status.textContent=w.recording;
        const amplitudes=Array(bars.length).fill(3);
        timer=setInterval(()=>{const elapsed=(Date.now()-started)/1000;clock.textContent=time(elapsed);if(analyser&&samples){analyser.getByteTimeDomainData(samples);let power=0;for(const sample of samples)power+=((sample-128)/128)**2;const rms=Math.sqrt(power/samples.length);amplitudes.shift();amplitudes.push(Math.min(30,3+Math.sqrt(rms)*55));bars.forEach((bar,i)=>bar.style.height=amplitudes[i]+"px");}if(elapsed>=30&&rec.state==="recording"){mic.disabled=true;rec.stop();}},90);
      }catch{if(current===run){cleanup();onNotice?.(w.error,true);}}
    },"chat-voice-mic messenger-send"),w.record,micPath);
    mic.title=w.record+" · "+w.hint;
    wrap.append(cancel,play,field,mic,sendVoice,status);wrap.dataset.voicePhase="idle";cancel.hidden=play.hidden=field.hidden=sendVoice.hidden=true;return wrap;
  }
  async function mutate(path,body,after){
    if(busy||!active||!thread?.order||!safePeer(thread.order))return false;
    const id=active;busy=true;
    try{const result=await api(typeof id==="string"?chatRoute(id,path.split("/").at(-1)):path,{...chatArgs(id),...body});if(active===id){after?.(result);host.querySelector(".chat-notice").textContent="";}await onChanged?.();}
    catch(err){showError(err);return false;}
    finally{busy=false;await refresh();}
    return true;
  }
  function renderNegotiation(info,q){
    const offers=thread.negotiation,last=offers.at(-1),my=getUser().id;
    const money=x=>new Intl.NumberFormat(lang(),{style:"currency",currency:"EUR"}).format(x/100);
    for(const offer of offers){
      const item=node("div","chat-proposal");item.append(node("strong","",d("round")+" "+offer.round+"/3 · "+d(offer.status)),node("p","",d(offer.proposer===my?"you":"otherSide")+" · "+(offer.refund_cents===null?d("noMoney"):d("refund")+": "+money(offer.refund_cents))),node("p","chat-muted",offer.note));info.append(item);
    }
    if(q.status!=="open"||q.escalated)return;
    info.append(node("p","chat-muted",d("negotiationHint")));
    if(last.status==="pending"&&last.proposer!==my){
      const available=last.refund_cents===null||(thread.unsettled?.total===last.total&&(!thread.unsettled.expired_hold||last.refund_cents===last.total));
      const actions=node("div","decision-actions");
      const accept=btn(d("accept"),async b=>{if(!confirm(d("confirmAccept")))return;b.disabled=true;await mutate("chat/dispute/decision",{offerId:last.id,decision:"accepted"});b.disabled=false;});
      accept.disabled=!available;actions.append(accept,btn(d(last.round===3?"rejectLast":"reject"),async b=>{if(!confirm(d("confirmReject")))return;b.disabled=true;await mutate("chat/dispute/decision",{offerId:last.id,decision:"rejected"});b.disabled=false;},"secondary-action"));info.append(actions);
      if(!available)info.append(node("p","chat-muted",d("notAvailable")));
    }else if(last.status==="rejected"&&last.decided_by===my&&last.round<3){
      info.append(btn(d("counter"),()=>showCounter(last),"secondary-action"));
    }else info.append(node("p","chat-muted",d("waiting")));
  }
  function showCounter(last){
    const root=host.querySelector(".chat-proposal-form");root.replaceChildren();
    const form=node("div","chat-proposal negotiation-form"),limit=thread.order.refundable_cents||0;
    form.append(node("strong","",d("round")+" "+(last.round+1)+"/3"));
    const mode=node("select","");for(const [value,label] of [["none",d("noMoney")],...(limit>0?[["amount",d("requestedAmount")]]:[])]){const o=node("option","",label);o.value=value;mode.append(o);}form.append(mode);
    const previous=last.refund_cents;
    const totals=node("div","dispute-amount-summary");for(const line of disputeAmountLines(lang(),thread.dispute?.requested_refund_cents,previous,null))totals.append(node("p","",line));form.prepend(totals);
    const amount=node("input","");amount.type="text";amount.inputMode="decimal";amount.placeholder="0,00";amount.setAttribute("aria-label",d("requestedAmount"));
    if(limit>0&&Number.isSafeInteger(previous)&&previous>=0){mode.value="amount";amount.value=(Math.min(previous,limit)/100).toFixed(2).replace(".",",");}
    amount.hidden=mode.value!=="amount";form.append(amount);mode.onchange=()=>amount.hidden=mode.value!=="amount";
    const note=node("textarea","");note.rows=3;note.maxLength=textLimit("dispute");note.placeholder=d("note");form.append(note);characterCounter(note,"dispute",lang());
    form.append(btn(d("sendCounter"),async b=>{const cents=mode.value==="none"?null:centsInput(amount.value);if(mode.value==="amount"&&(cents===null||cents<0||cents>limit)){onNotice?.(d("invalidAmount"),true);return;}if(note.value.trim().length<3){note.focus();return;}b.disabled=true;await mutate("chat/dispute/offer",{offerId:last.id,refundCents:cents,note:note.value.trim()},()=>root.replaceChildren());b.disabled=false;}),btn(t("close"),()=>root.replaceChildren(),"secondary-action"));root.append(form);
  }
  function showDisputeForm(){
    if(!thread||thread.preliminary||thread.dispute)return;
    const root=host.querySelector(".chat-proposal-form");root.replaceChildren();
    const form=node("div","chat-proposal dispute-form");form.append(node("strong","",d("title")),node("p","chat-muted",d("frozen")));
    function choice(label,keys,labels=keys){const l=node("label","",d(label)),s=node("select","");for(let i=0;i<keys.length;i++){const o=node("option","",d(labels[i]));o.value=keys[i];s.append(o);}l.append(s);form.append(l);return s;}
    const reason=choice("why",["not_done","quality","no_show","payment","conditions","conduct","other"]);
    const limit=thread.order.refundable_cents||0;
    const request=limit>0?choice("request",["full_refund","partial_refund","payment","other"],["full_refund","partial_refund","payment_request","other_request"]):choice("request",["payment","other"],["payment_request","other_request"]);
    if(limit>0)form.append(node("p","chat-muted",d("paidAmount")+": "+new Intl.NumberFormat(lang(),{style:"currency",currency:"EUR"}).format(limit/100)));
    else form.append(node("p","chat-muted",d("noPayment")));
    const amountLabel=node("label","",d("requestedAmount")),amount=node("input","");amount.type="text";amount.inputMode="decimal";amount.placeholder="0,00";amountLabel.append(amount);form.append(amountLabel);
    const toggle=()=>{amountLabel.hidden=request.value!=="partial_refund";};request.addEventListener("change",toggle);
    if(thread.order&&getUser()?.pilot_role==="helper"){reason.value="payment";request.value="payment";}
    toggle();form.append(node("p","chat-muted",d("negotiationHint")));
    const description=node("textarea","");description.rows=4;description.maxLength=textLimit("dispute");description.placeholder=d("description");description.setAttribute("aria-label",d("description"));form.append(description);characterCounter(description,"dispute",lang());
    const actions=node("div","decision-actions");
    actions.append(btn(d("submit"),async b=>{if(description.value.trim().length<3){description.focus();return;}const cents=request.value==="partial_refund"?centsInput(amount.value):null;if(request.value==="partial_refund"&&(cents===null||cents<=0||cents>=limit)){onNotice?.(d("invalidAmount"),true);amount.focus();return;}b.disabled=true;const ok=await mutate("chat/dispute/open",{reason:reason.value,requested:request.value,description:description.value.trim(),requestedRefundCents:cents},()=>root.replaceChildren());if(ok)onNotice?.(d("sent"));b.disabled=false;}),btn(t("close"),()=>root.replaceChildren(),"secondary-action"));form.append(actions);root.append(form);
  }
  async function decide(proposal,decision){await mutate("chat/decide",{proposal,decision});}
  function showProposalForm(kind){
    if(!thread?.can_propose||thread.pending_id)return;
    const root=host.querySelector(".chat-proposal-form");root.replaceChildren();
    const form=node("div","chat-proposal");form.append(node("strong","",t(kind==="move"?"moveTitle":"cancelTitle")),node("p","chat-muted",t("notice")));
    if(kind==="cancel")form.append(node("p","chat-muted",t("cancelHint")));
    const values={};const clock=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Helsinki",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
    function field(key,type,value,label=t(key)){
      const l=node("label","",label),input=node("input","");input.type=type;if(type==="checkbox")input.checked=value;else input.value=value;l.append(input);form.append(l);values[key]=input;
    }
    if(kind==="move"){
      const o=thread.order;
      form.append(node("p","chat-muted",t("old")+": "+fmt(o.start)+" – "+fmt(o.end)));
      field("startDate","date",helsinkiDate(o.start));field("startTime","time",clock.format(o.start));
      field("endDate","date",helsinkiDate(o.end));field("endTime","time",clock.format(o.end));
      field("foldStart","checkbox",resolveHelsinki(helsinkiDate(o.start),clock.format(o.start))!==o.start,t("startTime")+" · "+t("fold"));
      field("foldEnd","checkbox",resolveHelsinki(helsinkiDate(o.end),clock.format(o.end))!==o.end,t("endTime")+" · "+t("fold"));
    }
    const reason=node("textarea","");reason.placeholder=t("reason");reason.setAttribute("aria-label",t("reason"));reason.maxLength=textLimit("proposal");reason.rows=2;form.append(reason);characterCounter(reason,"proposal",lang());
    const actions=node("div","decision-actions");
    actions.append(btn(t("submit"),async b=>{
      const body={kind,reason:reason.value,revision:thread.order.revision};
      if(kind==="move"){
        body.start=resolveHelsinki(values.startDate.value,values.startTime.value,values.foldStart.checked);
        body.end=resolveHelsinki(values.endDate.value,values.endTime.value,values.foldEnd.checked);
        if(!body.start||!body.end||body.end<=body.start||body.start<=Date.now()||body.end-body.start>86400000){showError({code:"invalid_time"});return;}
      }
      b.disabled=true;await mutate("chat/propose",body,()=>root.replaceChildren());b.disabled=false;
    }),btn(t("close"),()=>root.replaceChildren(),"secondary-action"));
    form.append(actions);root.append(form);
  }
  return {mount,refresh,openOrder,openCenter,showScreen,hideScreen,stopCalls:()=>calls.stop(),resumeCalls:()=>{if(getUser()?.id!=null&&host)calls.begin();},hasDraft,discardDrafts,labels:()=>copy[lang()]||copy.fi};
}


export const contractTitle={fi:"Omat sopimukset",en:"My agreements",ru:"Мои договоры"};
const contractWords={
 fi:{admin:"Sopimukset",pilot:"Testiasiakirja – ei todellista työ- tai maksuvelvollisuutta.",refresh:"Päivitä",empty:"Ei sovittuja tilauksia.",more:"Näytä lisää",review:"Tarkista asiakirja",revision:"Tilausversio",template:"Ehtoversio",customer:"Tilaaja",provider:"Auttaja",city:"Paikkakunta",time:"Aika",task:"Tehtävä",labour:"Työ",expenses:"Kulukorvaus",fee:"Palvelumaksu",total:"Yhteensä (testi)",hash:"Asiakirjan tarkiste",accepted:"Hyväksytty",pending:"Odottaa hyväksyntää",completed:"Päättynyt",cancelled:"Peruutettu",disputed:"Riita avoinna",consent:"Olen lukenut ja hyväksyn tämän testiasiakirjan version.",accept:"Hyväksy versio",history:"Aiemmat versiot",none:"Ei aiempia versioita.",error:"Tietoja ei voitu ladata tai versio muuttui. Päivitä ja tarkista uudelleen.",print:"Tulosta / tallenna PDF",back:"Takaisin",search:"Hae tilausnumerolla",find:"Hae",loading:"Ladataan…",unavailable:"Hyväksyntä ei ole käytettävissä.",draft:"Luonnos",mode:"Maksutapa",specialty:"Erikoisala"},
 en:{admin:"Agreements",pilot:"Pilot document – no real work or payment obligation.",refresh:"Refresh",empty:"No assigned orders.",more:"Show more",review:"Review document",revision:"Order revision",template:"Terms version",customer:"Customer",provider:"Helper",city:"City",time:"Time",task:"Task",labour:"Labour",expenses:"Expenses",fee:"Service fee",total:"Total (test)",hash:"Document checksum",accepted:"Accepted",pending:"Awaiting consent",completed:"Completed",cancelled:"Cancelled",disputed:"Open dispute",consent:"I have read and accept this version of the pilot document.",accept:"Accept this version",history:"Previous versions",none:"No previous versions.",error:"Could not load data, or the document changed. Refresh and review again.",print:"Print / save PDF",back:"Back",search:"Search by order number",find:"Search",loading:"Loading…",unavailable:"Acceptance is unavailable.",draft:"Draft",mode:"Payment method",specialty:"Specialty"},
 ru:{admin:"Договоры",pilot:"Тестовый документ — без обязательства выполнять реальную работу или платить настоящие деньги.",refresh:"Обновить",empty:"Нет назначенных заказов.",more:"Показать ещё",review:"Ознакомиться с документом",revision:"Редакция заказа",template:"Версия условий",customer:"Заказчик",provider:"Исполнитель",city:"Город",time:"Время",task:"Задача",labour:"Работа",expenses:"Возмещение расходов",fee:"Комиссия",total:"Итого (тест)",hash:"Контрольная сумма документа",accepted:"Согласие получено",pending:"Ожидает согласия",completed:"Завершён",cancelled:"Отменён",disputed:"Открыт спор",consent:"Я ознакомился и принимаю именно эту редакцию тестового документа.",accept:"Принять редакцию",history:"Предыдущие редакции",none:"Предыдущих редакций нет.",error:"Не удалось загрузить данные или редакция изменилась. Обновите и ознакомьтесь заново.",print:"Печать / сохранить PDF",back:"Назад",search:"Поиск по номеру заказа",find:"Найти",loading:"Загрузка…",unavailable:"Согласие недоступно.",draft:"Черновик",mode:"Способ оплаты",specialty:"Специализация"}
};
const insuranceExerciseWords={
 ru:{title:"Учебное страхование заказа",notice:"СИМУЛЯЦИЯ. Не является страховкой. Реальные деньги не списываются, покрытие отсутствует.",premium:"Условный взнос",limit:"Учебный лимит",deductible:"Учебная франшиза",status:"Статус упражнения",awaiting_consent:"Ожидает согласия обеих сторон",awaiting_simulated_payment:"Ожидает имитации оплаты",simulated_issued:"Учебный документ оформлен",archived:"Предыдущая редакция",cancelled:"Заказ отменён",consent:"Я ознакомился и принимаю условия учебного страхования.",accept:"Принять условия",pay:"Имитировать оплату взноса",paid:"Имитация оплаты зарегистрирована",number:"Номер учебного документа",confirm:"Подтверждаю имитацию оплаты. Реальные деньги не списываются."},
 fi:{title:"Tilauksen vakuutusharjoitus",notice:"SIMULAATIO. Ei vakuutusturvaa eikä oikeaa veloitusta.",premium:"Kuvitteellinen vakuutusmaksu",limit:"Harjoitusraja",deductible:"Harjoitusomavastuu",status:"Harjoituksen tila",awaiting_consent:"Odottaa molempien hyväksyntää",awaiting_simulated_payment:"Odottaa simuloitua maksua",simulated_issued:"Harjoitusasiakirja valmis",archived:"Aiempi versio",cancelled:"Tilaus peruutettu",consent:"Olen lukenut ja hyväksyn vakuutusharjoituksen ehdot.",accept:"Hyväksy ehdot",pay:"Simuloi maksu",paid:"Simuloitu maksu kirjattu",number:"Harjoitusasiakirjan numero",confirm:"Vahvistan simulaation. Oikeaa rahaa ei veloiteta."},
 en:{title:"Order insurance exercise",notice:"SIMULATION. No insurance coverage or actual charge.",premium:"Fictional premium",limit:"Exercise limit",deductible:"Exercise deductible",status:"Exercise status",awaiting_consent:"Awaiting both parties' consent",awaiting_simulated_payment:"Awaiting simulated payment",simulated_issued:"Exercise document issued",archived:"Previous revision",cancelled:"Order cancelled",consent:"I have read and accept the insurance exercise terms.",accept:"Accept terms",pay:"Simulate premium payment",paid:"Simulated payment recorded",number:"Exercise document number",confirm:"Confirm simulated payment. No real money is charged."}
};
export function contractAdminTitle(locale){return contractWords[locale].admin;}
// Documents are displayed from authoritative snapshots; all untrusted text is textContent.
export function contractsPanel({api,locale,admin=false,orderId=null}){
 const w=contractWords[locale],n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e;};
 const root=n("section",null,"contracts-panel"),status=n("p",null,"contract-status"),body=n("div"),path=admin?"admin/contracts":"contracts";
 status.setAttribute("role","status");root.append(n("p",w.pilot,"notice"),status,body);
 const fmt=t=>new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Helsinki"}).format(t);
 const money=c=>new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(c/100);
 let request=0;
 const action=(label,fn)=>{const b=n("button",label);b.type="button";b.onclick=async()=>{b.disabled=true;try{await fn();}catch{status.textContent=w.error;}finally{if(b.isConnected)b.disabled=false;}};return b;};
 function printDoc(documentNode){
  const frame=n("iframe");frame.title=w.print;frame.style.cssText="position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0";document.body.append(frame);
  const d=frame.contentDocument;d.open();d.write("<!doctype html><html><head><meta charset=utf-8><title>Apukaveri</title><style>@page{size:A4;margin:18mm}body{font:14px system-ui;color:#17231b;line-height:1.55}h1,h2,h3{color:#205942}p{overflow-wrap:anywhere;white-space:pre-wrap}section{border-top:1px solid #bccbc1;padding:8px 0}dl{margin:0}dt{font-weight:bold}dd{margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body></body></html>");d.close();d.documentElement.lang=locale;d.body.append(d.importNode(documentNode,true));frame.contentWindow.addEventListener("afterprint",()=>frame.remove(),{once:true});try{frame.contentWindow.focus();frame.contentWindow.print();}catch{frame.remove();status.textContent=w.error;}
 }
 function docView(v){
  const d=v.snapshot,o=d.order,doc=n("section",null,"contract-document");
  doc.append(n("h2","Apukaveri · AK-"+String(o.id).padStart(6,"0")),n("p",w.pilot),n("h3",d.category_labels[locale]));
  const dl=n("dl"),add=(key,value)=>{dl.append(n("dt",key),n("dd",value));};
  add(w.revision,o.revision);add(w.template,d.template_version);
  add(w.customer,d.parties.customer.alias+" (#"+o.customer+")");add(w.provider,d.parties.provider.alias+" (#"+o.provider+")");add(w.city,o.city);add(w.time,fmt(o.start)+" – "+fmt(o.end));add(w.task,o.task_description||"—");if(o.specialty)add(w.specialty,o.specialty);
  add(w.labour,money(o.labour));add(w.expenses,money(o.reimbursement));add(w.fee,money(o.fee));add(w.total,money(o.labour+o.reimbursement+o.fee));add(w.mode,o.model);doc.append(dl);
  const clauses=n("section");for(const [i,t] of d.terms[locale].entries())clauses.append(n("p",(i+1)+". "+t));doc.append(clauses);
  const consent=n("section");for(const role of ["customer","provider"]){const a=v.acceptances.find(x=>x.role===role);consent.append(n("p",w[role]+": "+(a?w.accepted+" · "+fmt(a.accepted_at)+" · "+a.language.toUpperCase():w.pending)));}consent.append(n("p",w.hash+": "+v.hash));doc.append(consent);return doc;
 }
 function versionView(v){const group=n("div",null,"contract-version"),doc=docView(v);group.append(doc,action(w.print,()=>printDoc(doc)));return group;}
 function insuranceView(q,id){
  if(!q)return n("div");
  const x=insuranceExerciseWords[locale],box=n("section",null,"contract-version"),doc=n("section",null,"contract-document"),v=q.snapshot;
  doc.append(n("h2",x.title),n("p",x.notice,"notice"),n("p",x.status+": "+x[q.status]),n("p",x.premium+": "+money(v.premium_cents)),n("p",x.limit+": "+money(v.limit_cents)),n("p",x.deductible+": "+money(v.deductible_cents)));
  if(q.number)doc.append(n("p",x.number+": "+q.number));
  for(const [i,t] of v.terms[locale].entries())doc.append(n("p",(i+1)+". "+t));
  for(const [role,actor] of [["customer",v.customer],["provider",v.provider]]){const c=q.consents.find(y=>y.actor===actor);doc.append(n("p",w[role]+": "+(c?w.accepted+" · "+fmt(c.accepted_at)+" · "+c.language.toUpperCase():w.pending)));}
  if(q.payment)doc.append(n("p",x.paid+" · "+money(q.payment.cents)+" · "+fmt(q.payment.paid_at)));
  doc.append(n("p",w.hash+": "+q.hash));box.append(doc,action(w.print,()=>printDoc(doc)));
  if(q.can_accept||q.can_pay){const check=n("input");check.type="checkbox";const label=n("label",null,"contract-consent");label.append(check,n("span",q.can_pay?x.confirm:x.consent));
   const b=action(q.can_pay?x.pay:x.accept,async()=>{if(!check.checked)return;await api("contracts/insurance",{id,action:q.can_pay?"pay":"accept",hash:q.hash,language:locale,accepted:true});await show(id);});b.disabled=true;check.onchange=()=>b.disabled=!check.checked;box.append(label,b);}
  return box;
 }
 async function show(id){
  const req=++request;status.textContent=w.loading;const d=await api(path+"?id="+encodeURIComponent(id));if(req!==request||!root.isConnected)return;
  status.textContent="";body.replaceChildren();
  if(orderId===null)body.append(action(w.back,()=>list()));
  body.append(n("strong",w[d.status]||w.pending),versionView(d.current));
  if(d.can_accept){
   const label=n("label",null,"contract-consent"),check=n("input");check.type="checkbox";label.append(check,n("span",w.consent));
   const b=action(w.accept,async()=>{if(!check.checked)return;await api(path,{id,hash:d.current.hash,language:locale,accepted:true});await show(id);});
   b.disabled=true;check.onchange=()=>{b.disabled=!check.checked;};body.append(label,b);
  }else if(!admin&&d.status==="pending")body.append(n("p",w.unavailable));
  if(d.insurance_demo)body.append(insuranceView(d.insurance_demo,id));
  const history=n("details");history.append(n("summary",w.history+" ("+d.history.length+")"));if(!d.history.length)history.append(n("p",w.none));
  for(const v of d.history){const part=n("details");part.append(n("summary",w.revision+" "+v.snapshot.order.revision+" · "+(v.created?fmt(v.created):w.draft)),versionView(v));if(v.insurance_demo)part.append(insuranceView(v.insurance_demo,id));history.append(part);}body.append(history);
 }
 async function list(before=null){
  const req=++request;status.textContent=w.loading;const r=await api(path+(before?"?before="+encodeURIComponent(before):""));if(req!==request||!root.isConnected)return;
  status.textContent="";body.replaceChildren();
  const search=n("input");search.type="number";search.min="1";search.step="1";search.placeholder=w.search;search.setAttribute("aria-label",w.search);
  const searchRow=n("div",null,"contract-search");searchRow.append(search,action(w.find,async()=>{const id=Number(search.value);if(!Number.isSafeInteger(id)||id<1)return;await show(id);}));body.append(searchRow);
  if(!r.items.length)body.append(n("p",w.empty));
  for(const row of r.items){const state=row.cancelled?"cancelled":row.disputed?"disputed":row.completed?"completed":row.accepted===2?"accepted":"pending";const b=action("",()=>show(row.id));b.className="contract-list-card";const left=n("span");left.append(n("strong",row.category[locale]),n("small","AK-"+String(row.id).padStart(6,"0")+" · "+fmt(row.start)),n("small",w[state]+" · "+row.accepted+"/2"));b.append(left,n("strong",money(row.total)));body.append(b);}
  if(r.next)body.append(action(w.more,()=>list(r.next)));
 }
 root.prepend(action(w.refresh,()=>orderId===null?list():show(orderId)));
 root.load=()=>{(orderId===null?list():show(orderId)).catch(()=>status.textContent=w.error);};
 return root;
}
