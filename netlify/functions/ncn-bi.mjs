import {getIdentityConfig} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {verifyIdentity} from '../lib/ncn-event-api.mjs';
import {createBIHandler} from '../lib/ncn-bi-api.mjs';

export default (req,context)=>createBIHandler({
 production:()=>context?.deploy?.context==='production',
 verify:request=>verifyIdentity(request,getIdentityConfig()),
 store:()=>getStore({name:'ncn-business-reports-v1',consistency:'strong'}),
 page:()=>readFile(join(process.cwd(),'netlify/lib/ncn-bi-private/index.html'),'utf8')
})(req);
