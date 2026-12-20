import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
const url = process.env.ZAGADAJ_TEST_URL;
const key = process.env.ZAGADAJ_TEST_SERVICE_ROLE_KEY;
if(url !== "https://glcjetxskjnlbeegirln.supabase.co" || !key) throw new Error("Explicit test project credentials required");
const client = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const batch = randomBytes(6).toString("hex");
for(const letter of ["A","B","C"]){
 const email = `zagadaj-${batch}-${letter.toLowerCase()}@example.com`;
 const password = randomBytes(24).toString("base64url");
 const {data,error} = await client.auth.admin.createUser({email,password,email_confirm:true});
 if(error || !data.user) throw new Error("Demo account creation failed");
 const id=data.user.id;
 const profile=await client.from("player_profiles").insert({user_id:id,display_name:`Tester ${letter}`,avatar:"avatar-01"});
 if(profile.error){await client.auth.admin.deleteUser(id);throw new Error("Demo profile creation failed");}
 console.log(JSON.stringify({email,password,userId:id}));
}
