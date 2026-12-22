// Draft-only embedded insurance configuration. No policy issuance, payment or coverage.
export const PROVIDERS = Object.freeze(["none","qover","cachet","onsi","lahitapiola","pohjola","if","covergenius"]);
const MODES = ["percentage","fixed","provider"];
const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
export function validDraft(x) {
  return !!x && typeof x === "object" && PROVIDERS.includes(x.provider) &&
    MODES.includes(x.mode) && integer(x.bps,0,10000) &&
    integer(x.fixed_cents,0,10000000) && integer(x.min_cents,0,10000000) &&
    (x.mode !== "fixed" || x.fixed_cents >= x.min_cents);
}
export function estimatePremium(labour, reimbursement, draft, category) {
  if (!integer(labour,0,10000000) || !integer(reimbursement,0,10000000) ||
      !integer(category,1,10000000) || !validDraft(draft)) throw new TypeError("invalid_insurance_input");
  // No charge for free or volunteer orders. Volunteer insurance needs its own sponsor policy.
  const paid = labour + reimbursement > 0 && category !== 13;
  let estimated_cents = 0;
  if (paid) {
    if (draft.mode === "provider") estimated_cents = null;
    else if (draft.mode === "fixed") estimated_cents = draft.fixed_cents;
    else estimated_cents = Math.max(draft.min_cents,Math.round(labour * draft.bps / 10000));
  }
  return {currency:"EUR",status:"not_connected",is_estimate:true,paid,estimated_cents,
    charged_cents:0,policy_id:null,coverage_confirmed:false,production_allowed:false};
}
export function canStartInsuredWork({required,mode,policy} = {}) {
  // A future provider adapter must confirm an actual policy, not a local flag.
  // This foundation intentionally cannot authorize real insured work.
  if (mode === "synthetic") return {allowed:true,insured:false,test_only:true};
  return {allowed:required === false,insured:false,test_only:false};
}
const read = async sql => sql("SELECT * FROM insurance_draft WHERE id=1").first();
// The real adapter must be implemented and verified before readiness can be true.
// Neither selecting a provider nor sending a client-side flag proves coverage.
function state(draft) {
  const integration_ready = false;
  return {draft,enabled:Boolean(draft.enabled)&&integration_ready,integration_ready,
    coverage_confirmed:false,status:"not_connected",charges_enabled:false};
}
export async function insuranceApi(path,post,b,user,sql,json,env) {
  if (!["/api/admin/insurance","/api/admin/insurance/estimate","/api/admin/insurance/enabled"].includes(path)) return;
  if (!env.invitationPilot || !user?.owner) return json({},403);
  const draft = await read(sql);
  if (!draft) return json({error:"insurance_migration_required"},503);
  if (path.endsWith("/enabled")) {
    if (!post) return json({},405);
    if (typeof b.enabled !== "boolean" || !integer(b.version,1,1000000000) ||
        Object.keys(b).some(k=>!["enabled","version"].includes(k))) return json({error:"invalid_insurance_switch"},400);
    if (b.enabled && !state(draft).integration_ready) return json({error:"insurance_not_ready"},409);
    const result = await sql("UPDATE insurance_draft SET enabled=?,version=version+1,updated_at=unixepoch(),updated_by=? WHERE id=1 AND version=?",Number(b.enabled),user.id,b.version).run();
    if (!result.meta.changes) return json({error:"insurance_draft_changed"},409);
    return json(state(await read(sql)));
  }
  if (path.endsWith("/estimate")) {
    if (!post) return json({},405);
    if (!integer(b.category,1,10000000) ||
        !await sql("SELECT id FROM categories WHERE id=?",b.category).first()) return json({error:"invalid_category"},400);
    const chosen = b.draft ?? draft;
    try {
      return json(estimatePremium(b.labour,b.reimbursement,chosen,b.category));
    } catch { return json({error:"invalid_insurance_input"},400); }
  }
  if (!post) return json(state(draft));
  if (!validDraft(b) || !integer(b.version,1,1000000000) ||
      Object.keys(b).some(k=>!["provider","mode","bps","fixed_cents","min_cents","version"].includes(k)))
    return json({error:"invalid_insurance_draft"},400);
  const result = await sql("UPDATE insurance_draft SET provider=?,mode=?,bps=?,fixed_cents=?,min_cents=?,version=version+1,updated_at=unixepoch(),updated_by=? WHERE id=1 AND version=?",b.provider,b.mode,b.bps,b.fixed_cents,b.min_cents,user.id,b.version).run();
  if (!result.meta.changes) return json({error:"insurance_draft_changed"},409);
  return json(state(await read(sql)));
}
