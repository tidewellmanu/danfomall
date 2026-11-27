import { createClient } from "npm:@supabase/supabase-js@2";
const PRICE="50.00", DAYS=7;
const SITE_URL=(Deno.env.get("SITE_URL")||"").replace(/\/$/,"");
const API_BASE=(Deno.env.get("BACHS_API_BASE_URL")||"https://sandbox-api.bachs.io").replace(/\/$/,"");
const cors={"Access-Control-Allow-Origin":Deno.env.get("ALLOWED_ORIGIN")||SITE_URL,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
function secretKey(){const raw=Deno.env.get("SUPABASE_SECRET_KEYS");if(raw){try{const v=JSON.parse(raw).default;if(v)return v;}catch{}}const v=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(v)return v;throw new Error("Supabase server key is not configured");}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const auth=req.headers.get("Authorization");if(!auth?.startsWith("Bearer "))return json({error:"Authentication required"},401);
  const url=Deno.env.get("SUPABASE_URL")!;const pub=Deno.env.get("SUPABASE_ANON_KEY")||(()=>{try{return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default||"";}catch{return "";}})();if(!pub)return json({error:"Supabase publishable key is not configured"},500);if(!SITE_URL)return json({error:"SITE_URL must be configured to your real Danfo Mall domain"},503);
  const uc=createClient(url,pub,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});const {data:{user},error:ue}=await uc.auth.getUser();if(ue||!user)return json({error:"Invalid or expired session"},401);
  const body=await req.json().catch(()=>null);const listingId=typeof body?.listing_id==="string"?body.listing_id.trim():"";if(!listingId)return json({error:"listing_id is required"},400);
  const admin=createClient(url,secretKey(),{auth:{persistSession:false}});const {data:listing,error:le}=await admin.from("listings").select("id,user_id,title,status").eq("id",listingId).maybeSingle();if(le)throw le;if(!listing)return json({error:"Listing not found"},404);if(listing.user_id!==user.id)return json({error:"You can only promote your own listing"},403);if(listing.status&&listing.status!=="active")return json({error:"Only active listings can be promoted"},400);
  const apiKey=Deno.env.get("BACHS_API_KEY");if(!apiKey)return json({error:"Bachs payment gateway is not configured"},503);
  const reference=`DANFO-${Date.now()}-${crypto.randomUUID()}`;const {error:pe}=await admin.from("payments").insert({user_id:user.id,listing_id:listing.id,client_reference:reference,amount:50,currency:"NGN",payment_status:"pending"});if(pe)throw pe;
  const returnUrl=`${SITE_URL}/payment-result.html?reference=${encodeURIComponent(reference)}`;
  const payload={pricing:{currency:"NGN",amount:PRICE},customer:{email:user.email||undefined,name:user.user_metadata?.full_name||user.user_metadata?.name||undefined},payment_method_types:["NGN_CARD","NGN_BANK_TRANSFER"],reference,success_url:returnUrl,cancel_url:`${SITE_URL}/payment-result.html?status=cancelled&reference=${encodeURIComponent(reference)}`,expires_in_minutes:60,metadata:{purpose:"featured_listing",listing_id:listing.id,user_id:user.id,days:String(DAYS)}};
  const r=await fetch(`${API_BASE}/v1/checkout-sessions`,{method:"POST",headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(payload)});const result=await r.json().catch(()=>({}));if(!r.ok){await admin.from("payments").update({payment_status:"failed"}).eq("client_reference",reference);return json({error:"Bachs checkout setup failed",details:result?.detail||result?.message||"Gateway error"},502);}
  if(typeof result?.checkout_url!=="string"||!result.checkout_url.startsWith("https://checkout.bachs.io/")){await admin.from("payments").update({payment_status:"failed"}).eq("client_reference",reference);return json({error:"Bachs did not return a valid hosted checkout URL"},502);}
  await admin.from("payments").update({bachs_checkout_id:result.checkout_id}).eq("client_reference",reference);return json({checkoutUrl:result.checkout_url,clientReference:reference,amount:50,currency:"NGN",days:DAYS});
 }catch(e){console.error("initiate-bachs-payment",e);return json({error:"Unable to start payment"},500);}
});
