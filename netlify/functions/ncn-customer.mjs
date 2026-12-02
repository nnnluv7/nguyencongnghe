import {getIdentityConfig} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {verifyIdentity} from '../lib/ncn-event-api.mjs';
import {createCustomerHandler} from '../lib/ncn-customer-api.mjs';

export default (req,context)=>createCustomerHandler({
 production:()=>context?.deploy?.context==='production',
 store:()=>getStore({name:'ncn-customer-manuals-v1',consistency:'strong'}),
 verify:request=>verifyIdentity(request,getIdentityConfig())
})(req);
