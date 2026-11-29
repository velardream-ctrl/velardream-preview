// Stable reason codes are stored independently of the display language.
export const reviewReasons={
 verified:{status:"approved",ru:"Предприятие найдено, статус и полномочия подтверждены",fi:"Yritys löytyi, tila ja edustusoikeus tarkistettu",en:"Business found; status and authority verified"},
 not_found:{status:"rejected",ru:"Предприятие не найдено в YTJ",fi:"Yritystä ei löytynyt YTJ:stä",en:"Business not found in YTJ"},
 invalid_id:{status:"rejected",ru:"Некорректный Y-tunnus",fi:"Virheellinen Y-tunnus",en:"Incorrect Business ID"},
 closed:{status:"rejected",ru:"Деятельность предприятия прекращена",fi:"Yrityksen toiminta on päättynyt",en:"Business operations have ended"},
 name_mismatch:{status:"pending",ru:"Название не совпадает с данными YTJ",fi:"Nimi ei vastaa YTJ:n tietoja",en:"Name does not match YTJ records"},
 authority_missing:{status:"pending",ru:"Необходимо подтвердить право представлять предприятие",fi:"Edustusoikeus on vahvistettava",en:"Proof of authority to represent the business required"},
 registration_missing:{status:"pending",ru:"Необходимо уточнить сведения о регистрации",fi:"Rekisteröintitietoja on täydennettävä",en:"Registration details require clarification"},
 licence_missing:{status:"pending",ru:"Необходимо предоставить разрешение или подтверждение квалификации",fi:"Lupa tai pätevyystodistus tarvitaan",en:"Licence or qualification evidence required"},
 insurance_missing:{status:"pending",ru:"Необходимо подтвердить страхование",fi:"Vakuutustiedot on vahvistettava",en:"Insurance evidence required"},
 registry_unavailable:{status:"pending",ru:"Реестр временно недоступен — повторить проверку",fi:"Rekisteri ei ole saatavilla – tarkista myöhemmin",en:"Registry unavailable — retry verification"},
 other_pending:{status:"pending",ru:"Другие сведения необходимы",fi:"Muita lisätietoja tarvitaan",en:"Other information required"},
 requirements_not_met:{status:"rejected",ru:"Не выполнены требования допуска Apukaveri",fi:"Apukaverin hyväksymisvaatimukset eivät täyty",en:"Apukaveri eligibility requirements not met"},
 revoked:{status:"rejected",ru:"Ранее выданный допуск отозван",fi:"Aiempi hyväksyntä peruttu",en:"Previous approval revoked"},
 other_rejected:{status:"rejected",ru:"Другая причина отказа",fi:"Muu hylkäysperuste",en:"Other rejection reason"},
 pilot_only:{status:"test_approved",ru:"Разрешена только имитация платных заказов",fi:"Vain maksullisten tilausten simulointi sallittu",en:"Simulated paid orders only"}
};
export function reviewReason(code){return typeof code==="string"&&Object.hasOwn(reviewReasons,code)?reviewReasons[code]:null;}
export function encodeReviewReason(code,comment=""){return JSON.stringify({v:1,code,comment});}
export function decodeReviewReason(value){
 if(typeof value!=="string"||!value)return null;
 try{const x=JSON.parse(value);if(x?.v===1&&reviewReason(x.code)&&typeof x.comment==="string")return {code:x.code,comment:x.comment};}catch{}
 return {code:null,comment:value};
}
export function reviewReasonText(value,locale){const x=decodeReviewReason(value);if(!x)return "";const label=x.code?reviewReason(x.code)[locale]||reviewReason(x.code).en:"";return [label,x.comment].filter(Boolean).join(" — ");}
