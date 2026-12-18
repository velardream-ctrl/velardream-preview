import test from "node:test";
import assert from "node:assert/strict";
import { LEGAL_COUNTRIES, legalDocumentScope, registrationMarkets, resolveRegistrationPackage as find, registrationAcceptance as accept } from "../server/legal-market.mjs";
const keys = ["terms", "privacy", "cancellation"];
const FI = {country:"FI",locale:"en",revision:"fi-3",status:"approved",documents:{terms:"fixture 1",privacy:"fixture 2",cancellation:"fixture 3"}};
test("admin country list is distinct and territory inclusive",()=>{
 assert.equal(LEGAL_COUNTRIES.length,249);
 assert.equal(new Set(LEGAL_COUNTRIES).size,249);
 for(const country of ["AX","FI","US","UM"]) assert.deepEqual(legalDocumentScope(country,"ru"),{country,locale:"ru"});
 assert.equal(legalDocumentScope("UK","en"),null);
 assert.equal(legalDocumentScope("US","xx"),null);
});
test("no cross-market or locale fallback, and no draft disclosure",()=>{
 assert.equal(find([FI],"SE","en",keys),null);
 assert.equal(find([FI],"FI","ru",keys),null);
 assert.equal(find([{...FI,country:"SE",status:"draft"}],"SE","en",keys),null);
 assert.equal(find([FI,FI],"FI","en",keys),null);
 assert.deepEqual(registrationMarkets([FI, {...FI,country:"SE",status:"draft"}], "en", keys),["FI"]);
});
test("partial markets are excluded even when both base documents exist",()=>{
 assert.equal(find([{...FI,documents:{terms:"fixture",privacy:"fixture"}}],"FI","en",keys),null);
 assert.equal(find([FI],"FI","en",[]),null);
});
test("acceptance captures authoritative revision and exact market and language",()=>{
 const input={country:"FI",locale:"en",revision:"fi-3",termsAccepted:true,privacyAcknowledged:true};
 assert.deepEqual(accept([FI],input,keys),{country:"FI",locale:"en",revision:"fi-3"});
 assert.equal(accept([FI],{...input,revision:"fi-2"},keys),null);
 assert.equal(accept([FI],{...input,country:"SE"},keys),null);
 assert.equal(accept([FI],{...input,privacyAcknowledged:false},keys),null);
});
