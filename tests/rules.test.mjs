// Firestore rules checks for Rumah Kita. Run with the emulator:
//   npx firebase emulators:exec --only firestore "node tests/rules.test.mjs"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, arrayUnion, arrayRemove } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const env = await initializeTestEnvironment({ projectId: 'demo-rumahkita', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const as = e => env.authenticatedContext(e, { email: e, email_verified: true }).firestore();
const SUPER = 'boss@example.com', ANA = 'ana@example.com', BOB = 'bob@example.com', CIK = 'cik@example.com', DAN = 'dan@example.com', EVE = 'eve@example.com';
let pass = 0, fail = 0;
async function t(name, p){ try { await p; pass++; console.log('ok  ', name); } catch(e) { fail++; console.log('FAIL', name, e.message); } }
const hh = (o, extra = {}) => ({ name: 'Rumah', owner: o, admins: [o], members: [o], plan: 'lite', at: 'now', ...extra });

await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'rumahConfig/admins'), { emails: [SUPER] }); });

await t('stranger cannot read admin list', assertFails(getDoc(doc(as(EVE), 'rumahConfig/admins'))));
await t('admin can read admin list', assertSucceeds(getDoc(doc(as(SUPER), 'rumahConfig/admins'))));
await t('nobody writes admin list', assertFails(setDoc(doc(as(SUPER), 'rumahConfig/admins'), { emails: [SUPER, EVE] })));
await t('uninvited cannot start a household', assertFails(setDoc(doc(as(EVE), 'households', EVE), hh(EVE))));
await t('stranger cannot invite', assertFails(setDoc(doc(as(EVE), 'invites', EVE), { by: EVE, at: 'now' })));
await t('admin invites Ana', assertSucceeds(setDoc(doc(as(SUPER), 'invites', ANA), { by: SUPER, at: 'now' })));
await t('admin lists invites', assertSucceeds(getDocs(collection(as(SUPER), 'invites'))));
await t('Ana cannot list invites', assertFails(getDocs(collection(as(ANA), 'invites'))));
await t('Ana reads own invite', assertSucceeds(getDoc(doc(as(ANA), 'invites', ANA))));
await t('Eve cannot read Ana invite', assertFails(getDoc(doc(as(EVE), 'invites', ANA))));
await t('Ana cannot start under another id', assertFails(setDoc(doc(as(ANA), 'households', 'x'), hh(ANA))));
await t('Ana cannot start as Plus', assertFails(setDoc(doc(as(ANA), 'households', ANA), hh(ANA, { plan: 'plus' }))));
await t('Ana cannot start with extra members', assertFails(setDoc(doc(as(ANA), 'households', ANA), hh(ANA, { members: [ANA, EVE] }))));
await t('Ana starts her household', assertSucceeds(setDoc(doc(as(ANA), 'households', ANA), hh(ANA))));
await t('Admin starts own household', assertSucceeds(setDoc(doc(as(SUPER), 'households', SUPER), hh(SUPER))));
await env.withSecurityRulesDisabled(async c => { await updateDoc(doc(c.firestore(), 'households', ANA), { plan: 'plus' }); }); // Ana pays: Plus allows more sign-ins
const H = doc(as(ANA), 'households', ANA);
await t('Ana adds Bob', assertSucceeds(updateDoc(H, { members: arrayUnion(BOB) })));
await t('Ana adds Cik', assertSucceeds(updateDoc(H, { members: arrayUnion(CIK) })));
await t('Bob (member) cannot add Eve', assertFails(updateDoc(doc(as(BOB), 'households', ANA), { members: arrayUnion(EVE) })));
await t('Bob cannot make himself admin', assertFails(updateDoc(doc(as(BOB), 'households', ANA), { admins: arrayUnion(BOB) })));
await t('Ana makes Bob co-admin', assertSucceeds(updateDoc(H, { admins: arrayUnion(BOB) })));
await t('Ana cannot make Eve admin without membership', assertFails(updateDoc(H, { admins: arrayUnion(EVE) })));
const HB = doc(as(BOB), 'households', ANA);
await t('co-admin Bob adds Dan', assertSucceeds(updateDoc(HB, { members: arrayUnion(DAN) })));
await t('co-admin Bob removes Dan', assertSucceeds(updateDoc(HB, { members: arrayRemove(DAN) })));
await t('co-admin cannot make co-admins', assertFails(updateDoc(HB, { admins: arrayUnion(CIK) })));
await t('co-admin cannot remove owner', assertFails(updateDoc(HB, { members: arrayRemove(ANA) })));
await t('co-admin cannot remove himself from members while admin', assertFails(updateDoc(HB, { members: arrayRemove(BOB) })));
await t('nobody changes plan', assertFails(updateDoc(H, { plan: 'lite' })));
await t('owner cannot hand over owner', assertFails(updateDoc(H, { owner: BOB })));
await t('owner cannot drop herself', assertFails(updateDoc(H, { members: arrayRemove(ANA) })));
await t('nobody deletes a household', assertFails(deleteDoc(H)));
await t('Cik reads household', assertSucceeds(getDoc(doc(as(CIK), 'households', ANA))));
await t('Eve cannot read household', assertFails(getDoc(doc(as(EVE), 'households', ANA))));
await t('Cik finds her household by query', assertSucceeds(getDocs(query(collection(as(CIK), 'households'), where('members', 'array-contains', CIK)))));
await t('Eve query for Ana fails', assertFails(getDocs(query(collection(as(EVE), 'households'), where('members', 'array-contains', ANA)))));
await t('Cik writes a chore', assertSucceeds(setDoc(doc(as(CIK), 'households', ANA, 'chores', 'c1'), { title: 'Sapu' })));
await t('Eve cannot write a chore', assertFails(setDoc(doc(as(EVE), 'households', ANA, 'chores', 'c2'), { title: 'x' })));
await t('Eve cannot read chores', assertFails(getDocs(collection(as(EVE), 'households', ANA, 'chores'))));
await t('Ana household cannot read Admin household', assertFails(getDoc(doc(as(ANA), 'households', SUPER, 'chores', 'c1'))));
await t('Cik writes own private money', assertSucceeds(setDoc(doc(as(CIK), 'households', ANA, 'people', CIK, 'me', 'money'), { income: 1 })));
await t('Ana cannot read Cik private money', assertFails(getDoc(doc(as(ANA), 'households', ANA, 'people', CIK, 'me', 'money'))));
await t('Ana removes Cik', assertSucceeds(updateDoc(H, { members: arrayRemove(CIK) })));
await t('removed Cik loses chores', assertFails(getDocs(collection(as(CIK), 'households', ANA, 'chores'))));
await t('Ana removes co-admin Bob entirely', assertSucceeds(updateDoc(H, { members: arrayRemove(BOB), admins: arrayRemove(BOB) })));
await t('Admin removes invite', assertSucceeds(deleteDoc(doc(as(SUPER), 'invites', ANA))));
await t('Ana household still works after invite removed', assertSucceeds(getDoc(H)));

await t("admin lists all households", assertSucceeds(getDocs(collection(as(SUPER), "households"))));
await t("member cannot list all households", assertFails(getDocs(collection(as(ANA), "households"))));
await t("admin switches Ana to Lite", assertSucceeds(updateDoc(doc(as(SUPER), "households", ANA), { plan: "lite" })));
await t("admin cannot set an unknown plan", assertFails(updateDoc(doc(as(SUPER), "households", ANA), { plan: "gold" })));
await t("admin cannot change members of other homes", assertFails(updateDoc(doc(as(SUPER), "households", ANA), { members: arrayUnion(EVE) })));
await t("owner still cannot change plan", assertFails(updateDoc(H, { plan: "plus" })));

await t("owner cannot set her own paid date", assertFails(updateDoc(H, { plusUntil: new Date(2030, 0, 1) })));
await t("nobody reads payments", assertFails(getDoc(doc(as(ANA), "payments", "x"))));

await t("Lite home stops at 2 sign-ins", assertFails(updateDoc(doc(as(SUPER), "households", SUPER), { members: arrayUnion(BOB, CIK) })));
await t("Lite home allows a 2nd sign-in", assertSucceeds(updateDoc(doc(as(SUPER), "households", SUPER), { members: arrayUnion(BOB) })));
await t("Lite home refuses a 3rd", assertFails(updateDoc(doc(as(SUPER), "households", SUPER), { members: arrayUnion(CIK) })));

await env.cleanup();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
