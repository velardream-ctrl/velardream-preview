// Private order chat. DOM is independent of the order list so polling never destroys drafts.
const copy = {
 ru:{pre:"Уточнение до принятия",preHint:"Переписка не резервирует заказ и не означает согласие на работу.",preClosed:"Предложение закрыто. История переписки сохранена.",ask:"Написать заказчику",askHelper:"Написать исполнителю",title:"Сообщения",open:"Открыть чат",move:"Предложить другое время",cancel:"Предложить отмену заказа",back:"Все сообщения",empty:"Пока нет согласованных заказов",noMessages:"Начните общение",placeholder:"Написать сообщение…",send:"Отправить",reason:"Причина или комментарий",accept:"Согласиться",reject:"Отклонить",withdraw:"Отозвать предложение",pending:"Ожидает ответа",accepted:"Согласовано",rejected:"Отклонено",withdrawn:"Отозвано",expired:"Срок истёк",old:"Текущее время",new:"Предложенное время",moveTitle:"Предложение изменить время",cancelTitle:"Предложение отменить заказ",notice:"До согласия второй стороны действуют прежние условия.",cancelHint:"При согласии обеих сторон до начала работы резерв снимается или тестовые средства возвращаются.",readOnly:"Заказ закрыт. Переписка доступна для чтения.",error:"Не удалось выполнить действие. Проверьте состояние заказа.",hold:"Действующий резерв карты не покрывает новое время. Выберите более ранний срок или обратитесь к администратору.",conflict:"Новое время пересекается с другим заказом.",unavailable:"Исполнитель недоступен в выбранное время.",invalid:"Укажите корректное время в будущем.",locked:"Заказ изменился или уже закрыт. Обновите переписку.",startDate:"Дата начала",startTime:"Время начала",endDate:"Дата окончания",endTime:"Время окончания",fold:"Второе время при переводе часов",submit:"Отправить предложение",close:"Закрыть",older:"Более ранние сообщения",read:"Прочитано",support:"Обратиться к администратору",supportConfirm:"Отправить администратору запрос на рассмотрение? Он сможет прочитать переписку этого заказа.",supportSent:"Запрос администратору отправлен.",cancelled:"Отменён",order:"Заказ",you:"Вы"},
 fi:{pre:"Keskustelu ennen hyväksyntää",preHint:"Viestit eivät varaa tilausta eivätkä tarkoita työn hyväksymistä.",preClosed:"Tarjous suljettu. Keskustelu säilyy.",ask:"Kirjoita tilaajalle",askHelper:"Kirjoita auttajalle",title:"Viestit",open:"Avaa keskustelu",move:"Ehdota uutta aikaa",cancel:"Ehdota peruutusta",back:"Kaikki viestit",empty:"Ei sovittuja tilauksia",noMessages:"Aloita keskustelu",placeholder:"Kirjoita viesti…",send:"Lähetä",reason:"Syy tai kommentti",accept:"Hyväksy",reject:"Hylkää",withdraw:"Peru ehdotus",pending:"Odottaa vastausta",accepted:"Sovittu",rejected:"Hylätty",withdrawn:"Peruttu",expired:"Vanhentunut",old:"Nykyinen aika",new:"Ehdotettu aika",moveTitle:"Ehdotus ajan muuttamisesta",cancelTitle:"Peruutusehdotus",notice:"Alkuperäiset ehdot ovat voimassa, kunnes toinen osapuoli hyväksyy.",cancelHint:"Ennen työn alkua yhteinen peruutus vapauttaa katevarauksen tai palauttaa testivarat.",readOnly:"Tilaus on suljettu. Viestit ovat luettavissa.",error:"Toiminto epäonnistui. Tarkista tilauksen tila.",hold:"Kortin katevaraus ei kata uutta aikaa. Valitse aiempi aika tai ota yhteyttä ylläpitoon.",conflict:"Uusi aika on päällekkäinen toisen tilauksen kanssa.",unavailable:"Auttaja ei ole vapaa valittuna aikana.",invalid:"Valitse kelvollinen tuleva aika.",locked:"Tilaus muuttui tai suljettiin. Päivitä keskustelu.",startDate:"Alkamispäivä",startTime:"Alkamisaika",endDate:"Päättymispäivä",endTime:"Päättymisaika",fold:"Myöhempi aika kellonsiirrossa",submit:"Lähetä ehdotus",close:"Sulje",older:"Aiemmat viestit",read:"Luettu",support:"Ota yhteyttä ylläpitoon",supportConfirm:"Lähetetäänkö tukipyyntö? Ylläpito voi lukea tämän tilauksen viestit.",supportSent:"Tukipyyntö lähetetty.",cancelled:"Peruttu",order:"Tilaus",you:"Sinä"},
 en:{pre:"Discuss before accepting",preHint:"Messages do not reserve the order or accept the work.",preClosed:"Offer closed. Conversation history is retained.",ask:"Message customer",askHelper:"Message helper",title:"Messages",open:"Open chat",move:"Propose another time",cancel:"Propose cancellation",back:"All messages",empty:"No agreed orders yet",noMessages:"Start the conversation",placeholder:"Write a message…",send:"Send",reason:"Reason or comment",accept:"Agree",reject:"Decline",withdraw:"Withdraw proposal",pending:"Waiting for reply",accepted:"Agreed",rejected:"Declined",withdrawn:"Withdrawn",expired:"Expired",old:"Current time",new:"Proposed time",moveTitle:"Time change proposal",cancelTitle:"Cancellation proposal",notice:"Original terms apply until the other party agrees.",cancelHint:"Mutual cancellation before work starts releases the card hold or refunds test funds.",readOnly:"Order closed. Conversation is read-only.",error:"Action failed. Check the order status.",hold:"The card hold does not cover the new time. Choose an earlier time or contact support.",conflict:"The new time overlaps another order.",unavailable:"The helper is unavailable at the selected time.",invalid:"Choose a valid future time.",locked:"The order changed or is closed. Refresh the conversation.",startDate:"Start date",startTime:"Start time",endDate:"End date",endTime:"End time",fold:"Later time during clock change",submit:"Send proposal",close:"Close",older:"Earlier messages",read:"Read",support:"Contact administrator",supportConfirm:"Send a support request? The administrator can read this order conversation.",supportSent:"Support request sent.",cancelled:"Cancelled",order:"Order",you:"You"}
};
export function createOrderChat({api,getLocale,getUser,getCategories,resolveHelsinki,helsinkiDate,onChanged,onUnread,onList,onNotice}){
  let active=null, host=null, thread=null, list=[], snapshot="", busy=false, generation=0, older=[], lastVisible=0, visible=false;
  const lang=()=>getLocale(), t=key=>(copy[lang()]||copy.fi)[key];
  const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const btn=(text,fn,cls="")=>{const b=node("button",cls,text);b.type="button";b.addEventListener("click",event=>{event.stopPropagation();fn(b);});return b;};
  const fmt=ms=>new Intl.DateTimeFormat(lang(),{timeZone:"Europe/Helsinki",dateStyle:"medium",timeStyle:"short"}).format(ms);
  const category=id=>{const c=getCategories().find(c=>c.id===id);return c?(c.icon||"🤝")+" "+c[lang()]:"";};
  const showError=err=>{const message=({hold_too_short:t("hold"),customer_occupied:t("conflict"),helper_unavailable:t("unavailable"),invalid_time:t("invalid"),order_locked:t("locked")})[err.code]||t("error");onNotice?.(message,true);};
  const reset=()=>{generation++;active=null;thread=null;older=[];snapshot="";lastVisible=0;busy=false;};
  function mount(element){
    reset();list=[];host=element;visible=false;
    if(!host)return;
    host.replaceChildren();
    const header=node("div","chat-center-heading");
    const open=btn("💬 "+t("title"),()=>{if(active){reset();renderList();refresh();}},"chat-center-button");
    const count=node("span","chat-badge","0");count.hidden=true;open.append(count);header.append(open);
    const panel=node("div","chat-panel");panel.hidden=true;
    panel.append(node("div","chat-content"),node("p","chat-notice"));host.append(header,panel);
  }
  function renderList(){
    if(!host||active)return;
    const target=host.querySelector(".chat-content");target.replaceChildren();
    if(!list.length)target.append(node("p","chat-muted",t("empty")));
    for(const item of list){
      const b=btn("",()=>openOrder(item.id,undefined,item.helper),"chat-list-item");
      const text=node("span","chat-list-text");text.append(node("strong","",item.alias),node("span","chat-muted",category(item.category)+" · #"+item.id+(item.preliminary?" · "+t(item.can_write?"pre":"preClosed"):"")));
      if(item.last_kind)text.append(node("span","chat-preview",item.last_kind==="text"?item.last_body:item.last_kind==="proposal"?t("pending"):t(item.last_body)||t("title")));
      b.append(text);if(item.unread)b.append(node("span","chat-badge",String(item.unread)));target.append(b);
    }
  }
  async function refresh(interactive=false){
    if(!host?.isConnected||!getUser()||busy)return;
    const current=++generation, root=host, id=active;
    try{
      const data=await api("chat/list");
      if(current!==generation||root!==host||!root.isConnected)return;
      const changed=JSON.stringify(list)!==JSON.stringify(data);list=data;
      onList?.(data);
      const count=list.reduce((sum,x)=>sum+x.unread,0);
      onUnread?.(count);
      const badge=host.querySelector(".chat-center-button .chat-badge");badge.textContent=count;badge.hidden=!count;
      if(!id){if(changed&&!host.querySelector(".chat-panel").hidden)renderList();return;}
      if(!visible||host.querySelector(".chat-panel").hidden||document.hidden)return;
      const next=await api(threadPath(id));
      if(current!==generation||id!==active||root!==host||!visible||document.hidden)return;
      if(next.promoted){await openOrder(next.id);return;}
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
    visible=true;
    const panel=host.querySelector(".chat-panel");
    if(panel.hidden){panel.hidden=false;if(!active)renderList();}
    refresh();
  }
  function hideScreen(){visible=false;generation++;}
  async function openCenter(){
    if(!host)return;
    reset();visible=true;host.querySelector(".chat-panel").hidden=false;renderList();
    await refresh(true);
  }
  const chatArgs=key=>typeof key==="string"?{id:Number(key.split(":")[1]),helper:Number(key.split(":")[2])}:{id:key};
  const chatRoute=(key,action)=>"chat/"+(typeof key==="string"?"pre/":"")+action;
  const threadPath=(key,before)=>chatRoute(key,"thread")+"?"+new URLSearchParams({...chatArgs(key),...(before?{before}:{})}).toString();
  async function openOrder(id,kind,helper){
    if(!host)return;
    reset();visible=true;active=helper?"pre:"+Number(id)+":"+Number(helper):Number(id);host.querySelector(".chat-panel").hidden=false;
    host.querySelector(".chat-content").replaceChildren(node("p","chat-muted",t("title")+"…"));
    await refresh(true);
    if(kind&&thread?.can_propose&&!thread.pending_id)showProposalForm(kind);
  }
  function proposalCard(message){
    const p=node("div","chat-proposal");
    p.append(node("strong","",t(message.proposal_kind==="move"?"moveTitle":"cancelTitle")));
    if(message.reason)p.append(node("p","",message.reason));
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
      shell.append(btn("‹ "+t("back"),()=>{reset();renderList();refresh();},"chat-back"),node("h3","chat-person"),node("p","chat-order-meta"),node("div","chat-commands"),node("div","chat-proposal-form"),node("div","chat-messages"),node("div","chat-compose"));target.append(shell);
    }
    const o=thread.order;shell.querySelector(".chat-person").textContent=o.alias;
    shell.querySelector(".chat-order-meta").textContent=category(o.category)+" · #"+o.id+" · "+fmt(o.start)+" – "+fmt(o.end);
    const command=shell.querySelector(".chat-commands");command.replaceChildren();
    const pending=!!thread.pending_id;
    if(thread.can_propose&&!pending)command.append(btn(t("move"),()=>showProposalForm("move")),btn(t("cancel"),()=>showProposalForm("cancel"),"secondary-action"));
    if(thread.preliminary)command.append(node("p","chat-muted",t("preHint")));
    else command.append(btn(t("support"),async()=>{if(window.confirm(t("supportConfirm"))){if(await mutate("chat/support",{})&&host)onNotice?.(t("supportSent"));}},"chat-back"));
    if(!thread.can_propose||pending)shell.querySelector(".chat-proposal-form").replaceChildren();
    const messages=shell.querySelector(".chat-messages"),atBottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<60;
    messages.replaceChildren();
    const all=[...older,...thread.messages];
    if(thread.messages.length===100)messages.append(btn(t("older"),async()=>{try{const previous=await api(threadPath(active,all[0].id));older=[...previous.messages,...older];renderThread();}catch(err){showError(err);}},"chat-back"));
    if(!all.length)messages.append(node("p","chat-muted",t("noMessages")));
    for(const m of all){
      if(m.kind==="proposal"){messages.append(proposalCard(m));continue;}
      if(m.kind==="decision"){messages.append(node("p","chat-system",t(m.body)+" · "+fmt(m.created)));continue;}
      const bubble=node("div","chat-bubble"+(m.sender===getUser().id?" own":""));bubble.append(node("p","",m.body),node("small","",fmt(m.created)+(m.sender===getUser().id?(m.id<=thread.other_read?" · ✓✓ "+t("read"):" · ✓"):"")));messages.append(bubble);
    }
    if(atBottom)messages.scrollTop=messages.scrollHeight;
    const composer=shell.querySelector(".chat-compose");
    if(thread.can_write&&!composer.querySelector("textarea")){
      composer.replaceChildren();const input=node("textarea","");input.maxLength=2000;input.rows=2;input.placeholder=t("placeholder");input.setAttribute("aria-label",t("placeholder"));
      composer.append(input,btn(t("send"),async b=>{const text=input.value.trim();if(!text)return;b.disabled=true;await mutate("chat/send",{text},()=>{input.value="";});b.disabled=false;}));
    }else if(!thread.can_write){composer.replaceChildren(node("p","chat-muted",t(thread.preliminary?"preClosed":"readOnly")));}
  }
  async function mutate(path,body,after){
    if(busy||!active)return;
    const id=active;busy=true;
    try{await api(typeof id==="string"?chatRoute(id,path.split("/").at(-1)):path,{...chatArgs(id),...body});if(active===id){after?.();host.querySelector(".chat-notice").textContent="";}await onChanged?.();}
    catch(err){showError(err);return false;}
    finally{busy=false;await refresh();}
    return true;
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
    const reason=node("textarea","");reason.placeholder=t("reason");reason.setAttribute("aria-label",t("reason"));reason.maxLength=1000;reason.rows=2;form.append(reason);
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
  return {mount,refresh,openOrder,openCenter,showScreen,hideScreen,labels:()=>copy[lang()]||copy.fi};
}
