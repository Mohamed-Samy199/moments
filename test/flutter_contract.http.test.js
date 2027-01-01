import test from 'node:test';
import assert from 'node:assert/strict';
process.env.NODE_ENV='test'; process.env.JWT_SECRET='test-secret-test-secret-test-secret-123456';
const { default: app } = await import('../src/app.bootstrap.js');
const server = app.listen(0); const base=`http://127.0.0.1:${server.address().port}/api`;
test.after(()=>server.close());
const id='507f1f77bcf86cd799439011';
for (const [method,path] of [['POST','/auth/logout'],['PUT',`/events/${id}`],['GET',`/invitations?eventId=${id}`],['POST','/invitations'],['DELETE',`/invitations?eventId=${id}`],['POST',`/invitations/${id}/publish`],['GET',`/media?eventId=${id}`],['POST','/media'],['GET',`/media/${id}/url`]]) {
  test(`Flutter alias ${method} ${path} requires auth`, async () => {
    const r=await fetch(base+path,{method,headers:{'content-type':'application/json'},body:method==='POST'||method==='PUT'?'{}':undefined});
    assert.equal(r.status,401);
  });
}
test('password-reset alias validates email', async () => {
  const r=await fetch(base+'/auth/password-reset',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
  assert.equal(r.status,400);
});
