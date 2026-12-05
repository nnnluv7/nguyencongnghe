import {getStore} from '@netlify/blobs';
import {cleanupManualParts} from '../lib/ncn-customer-originals.mjs';

export default async (req,context)=>{
 if(context?.deploy?.context!=='production')return new Response(null,{status:204});
 const result=await cleanupManualParts(getStore({name:'ncn-customer-manuals-v1',consistency:'strong'}));
 return Response.json(result);
};
export const config={schedule:'17 * * * *'};
