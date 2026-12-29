import test from 'node:test'; import assert from 'node:assert/strict';
import { renderInvitationPage } from '../src/modules/public/public-invitation.page.js';
test('renders escaped public invitation',()=>{const h=renderInvitationPage({title:'<b>فرح</b>',eventDate:'2027-01-01',venueName:'قاعة'});assert.match(h,/&lt;b&gt;/);assert.match(h,/قاعة/);});
