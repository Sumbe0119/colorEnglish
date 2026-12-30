const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { OnlineClassesService } = require('./src/online-classes/online-classes.service');
require('dotenv').config({ path: '.env.local' });

test('verified seat unlocks room, grants VIP once at start', {skip: process.env.TEST_LOCAL_SEATS !== '1'}, async () => {
  assert.ok(['localhost','127.0.0.1'].includes(new URL(process.env.DATABASE_URL).hostname));
  const { OnlineClassesController } = require('./src/online-classes/online-classes.controller');
  const db = new PrismaClient();
  const rollback = new Error('rollback fixture');
  const email = randomUUID() + '@example.invalid';
  try {
    await assert.rejects(db.$transaction(async tx => {
      const prisma = new Proxy(tx, { get: (t,k) => k === '$transaction' ? fn => fn(tx) : t[k] });
      const user = await tx.user.create({data:{email,passwordHash:'unusable'}});
      const viewer = {userId:user.id,role:'STUDENT'};
      const future = new Date(Date.now()+86400000);
      const cls = await tx.onlineClass.create({data:{
        title:'QA',priceMnt:100,capacity:10,enrollStartsAt:new Date(Date.now()-86400000),
        enrollEndsAt:future,classStartsAt:future,vipDays:30,isPublished:true,meetingUrl:'https://example.invalid/test'
      }});
      let paid = false;
      let invoice = randomUUID();
      let callback;
      const qpay = {
        isConfigured:()=>true,
        createInvoice:async input=>{
          callback = new URL(input.callbackUrl);
          assert.equal(callback.origin,'https://colorenglish.mn');
          assert.equal(callback.pathname,'/api/online-classes/qpay-callback');
          assert.ok(callback.searchParams.get('enrollment_id'));
          return {invoice_id:invoice,qr_image:'qa'};
        },
        checkInvoice:async id=>{
          assert.equal(id,invoice);
          return paid ? {count:1,paid_amount:100,rows:[{payment_id:invoice,payment_status:'PAID',payment_amount:'100.00',payment_currency:'MNT'}]} : {count:0,rows:[]};
        }
      };
      const service = new OnlineClassesService(prisma,qpay,{get:key=>key==='BACKEND_PUBLIC_URL'?'https://colorenglish.mn/api':undefined});
      const detail = () => service.getDetail(cls.id,viewer);
      const seat = await service.enroll(cls.id,user.id,{phone:'99000000'});
      assert.equal(seat.room,null);
      await service.handleQpayCallback(undefined,invoice);
      assert.equal((await detail()).room,null);
      paid = true;
      const controller = new OnlineClassesController(service);
      const enrollmentId = callback.searchParams.get('enrollment_id');
      const pending = await tx.onlineClassEnrollment.findUniqueOrThrow({where:{id:enrollmentId}});
      assert.equal(pending.qpayInvoiceId,invoice);
      assert.equal((await controller.qpayCallbackGet(enrollmentId,'payment-qa')).ok,true);
      await controller.qpayCallbackGet(undefined,'payment-qa',invoice);
      assert.equal((await detail()).room.meetingUrl,cls.meetingUrl);
      assert.equal((await service.getDetail(cls.id)).room,null);
      assert.equal(await tx.subscription.count({where:{userId:user.id}}),0);
      const start = new Date(Date.now()-60000);
      await tx.onlineClass.update({where:{id:cls.id},data:{classStartsAt:start}});
      // Run the background job on this fixture only, before opening the room.
      const worker = new OnlineClassesService({
        onlineClassEnrollment: {findMany: args=>tx.onlineClassEnrollment.findMany({
          ...args, where:{...args.where,id:enrollmentId}
        })},
        $transaction: fn=>fn(tx)
      },qpay,{});
      await worker.refreshVip();
      const granted = await tx.onlineClassEnrollment.findUniqueOrThrow({where:{id:enrollmentId}});
      assert.ok(granted.vipGrantedAt);
      assert.ok((await detail()).enrollment.vipGrantedAt);
      await service.handleQpayCallback(undefined,invoice);
      await detail();
      const sub = await tx.subscription.findFirstOrThrow({where:{userId:user.id}});
      assert.equal(sub.status,'ACTIVE');
      assert.equal(sub.expiresAt.getTime(),start.getTime()+30*86400000);
      const late = await tx.user.create({data:{email:randomUUID()+'@example.invalid',passwordHash:'unusable'}});
      invoice = randomUUID();
      paid = false;
      await service.enroll(cls.id,late.id,{phone:'99000001'});
      paid = true;
      await controller.qpayCallbackPost(undefined,undefined,undefined,{payment_id:'payment-qa',invoice_id:invoice});
      const immediate = await tx.subscription.findFirstOrThrow({where:{userId:late.id}});
      assert.equal(immediate.status,'ACTIVE');
      assert.equal(immediate.expiresAt.getTime(),sub.expiresAt.getTime());
      assert.ok((await service.check(cls.id,late.id)).room);
      throw rollback;
    }, {timeout:15000}), e=>e===rollback);
    assert.equal(await db.user.count({where:{email}}),0);
  } finally {
    await db.$disconnect();
  }
});