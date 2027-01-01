import test from 'node:test'; import assert from 'node:assert/strict';
import { renderInvitationPage, renderRsvpThanksPage } from '../src/modules/public/public-invitation.page.js';
test('renders escaped public invitation',()=>{const h=renderInvitationPage({title:'<b>فرح</b>',eventDate:'2027-01-01',venueName:'قاعة'});assert.match(h,/&lt;b&gt;/);assert.match(h,/قاعة/);});

test('renders RSVP form posting to the public endpoint when slug is given',()=>{const h=renderInvitationPage({title:'فرح',eventDate:'2027-01-01'},'a1b2c3d4e5f6');assert.match(h,/method="post" action="\/api\/public\/invitations\/a1b2c3d4e5f6\/rsvps"/);assert.match(h,/name="guestName"[^>]*required/);assert.match(h,/value="attending"/);assert.match(h,/value="declined"/);assert.match(h,/value="maybe"/);assert.match(h,/name="guestsCount"/);});
test('omits RSVP form without a slug and escapes the thanks-page slug',()=>{assert.doesNotMatch(renderInvitationPage({title:'فرح'}),/class="rsvp"/);assert.match(renderRsvpThanksPage('a1b2c3d4e5f6'),/href="\/i\/a1b2c3d4e5f6"/);});
