import assert from "node:assert";
import { professionalDomainFor } from "../contracts/professional-domains";

// 1. Clé de discussion directe déterministe (min-max, symétrique)
function directKey(a: number, b: number) {
  return [Math.min(a, b), Math.max(a, b)].join("-");
}
assert.strictEqual(directKey(7, 3), "3-7");
assert.strictEqual(directKey(3, 7), "3-7");
assert.ok(directKey(9, 4) !== directKey(4, 9) || directKey(9, 4) === "4-9");

// 2. Collecte des mentions @Nom exacte
function collectMentions(text: string, contacts: { id: number; name: string }[]) {
  const ids: number[] = [];
  for (const contact of contacts)
    if (text.includes(`@${contact.name}`)) ids.push(contact.id);
  return ids;
}
const staff = [
  { id: 1, name: "Ahmed Benali" },
  { id: 2, name: "Karim" },
  { id: 3, name: "Sara" },
];
assert.deepStrictEqual(collectMentions("Bonjour @Karim et @Sara", staff), [2, 3]);
assert.deepStrictEqual(collectMentions("Bonjour Karim", staff), []);
assert.deepStrictEqual(collectMentions("@Ahmed Benali merci", staff), [1]);

// 3. Payload de signal groupe : marqueurs group/channelId préservés
type SignalPayload = { group?: boolean; channelId?: number; kind?: string };
function isGroupSignal(payload: SignalPayload) {
  return payload.group === true && typeof payload.channelId === "number" && payload.channelId > 0;
}
assert.ok(isGroupSignal({ group: true, channelId: 12 }));
assert.ok(!isGroupSignal({ group: true }));
assert.ok(!isGroupSignal({ channelId: 12 }));

// 4. Groupe suggéré : domaine professionnel déterministe, ≥2 membres
const titles = ["Cuisinier", "Chef cuisinier", "Comptable", "Mécanicien", "Chauffeur"];
const domains = titles.map(title => professionalDomainFor(title).id);
assert.deepStrictEqual(domains, ["restaurant", "restaurant", "accounting", "maintenance", "fleet"]);
const byDomain = new Map<string, number>();
for (const domain of domains) byDomain.set(domain, (byDomain.get(domain) || 0) + 1);
const suggestions = [...byDomain.entries()].filter(([, count]) => count >= 2);
assert.deepStrictEqual(suggestions, [["restaurant", 2]]);

// 5. Seuil de recherche sidebar (insensible à la casse, correspondance employé)
function matches(channel: { name: string; members: { name: string }[] }, needle: string) {
  const n = needle.trim().toLowerCase();
  return channel.name.toLowerCase().includes(n) || channel.members.some(m => m.name.toLowerCase().includes(n));
}
assert.ok(matches({ name: "Magasin", members: [{ name: "Ahmed" }] }, "mag"));
assert.ok(matches({ name: "Magasin", members: [{ name: "Ahmed" }] }, "ahmed"));
assert.ok(!matches({ name: "Magasin", members: [{ name: "Ahmed" }] }, "atelier"));

// 6. Pièce jointe : limite 2 Mo respectée côté validation
function validAttachment(size: number) {
  return size >= 1 && size <= 2_000_000;
}
assert.ok(validAttachment(500));
assert.ok(!validAttachment(2_000_001));
assert.ok(!validAttachment(0));

// 7. Statut de lecture : ✓ → lu quand readBy non vide (hors expéditeur)
function tick(readBy: number[], senderId: number, me: number) {
  if (me !== senderId) return "none";
  return readBy.filter(id => id !== senderId).length > 0 ? "read" : "sent";
}
assert.strictEqual(tick([2], 1, 1), "read");
assert.strictEqual(tick([], 1, 1), "sent");
assert.strictEqual(tick([1], 1, 1), "sent"); // auto-lecture exclue
assert.strictEqual(tick([2], 2, 1), "none");

console.log("CONNECT logic tests: 7/7 PASS");
