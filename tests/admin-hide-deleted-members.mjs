import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Source-level regression: the member list must filter out deleted-account tombstones.
// (The admin page needs a logged-in session, so the list is not rendered here.)
const source = await readFile(new URL('../admin/admin.js', import.meta.url), 'utf8');
const predicate = source.match(/const isDeletedMember=(u=>[^\n]+);\n/);
assert(predicate, 'isDeletedMember predicate exists');
const isDeletedMember = eval(predicate[1]);
assert.equal(isDeletedMember({ status: 'deleted', email: 'a@example.test' }), true);
assert.equal(isDeletedMember({ email: 'abc123@deleted.invalid' }), true);
assert.equal(isDeletedMember({ status: 'active', email: 'a@example.test' }), false);
assert.equal(isDeletedMember({ status: 'suspended', email: 'a@example.test' }), false);
assert.match(source, /function membersPage\(\)\{const items=state\.data\.members\.filter\(u=>!isDeletedMember\(u\)\)/, 'membersPage filters deleted accounts before search, counts and rows');
console.log('admin deleted-member filter ok');
