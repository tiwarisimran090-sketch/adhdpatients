import { readFileSync } from "node:fs";
import { join } from "node:path";
import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import postgres from "postgres";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

// Only static, source-owned SQL reaches this adapter. Never expose arbitrary SQL as RPC.
type Executor = { unsafe: (query: string, values?: never[]) => Promise<Record<string, unknown>[]> };
class Statement {
  constructor(private sql: Executor, private query: string, private values: unknown[] = []) {}
  bind(...values: unknown[]) { return new Statement(this.sql, this.query, values); }
  async all<T = Record<string, unknown>>() {
    let index = 0;
    const query = this.query.replace(/\?/g, () => `$${++index}`).replace(/MAX\(game_progress.best_score,excluded.best_score\)/g, "GREATEST(game_progress.best_score,excluded.best_score)");
    const rows = await this.sql.unsafe(query, this.values as never[]);
    return { results: rows as T[] };
  }
  async first<T = Record<string, unknown>>() { return (await this.all<T>()).results[0] ?? null; }
  async run() { return this.all(); }
}
class Database {
  constructor(private sql: Executor) {}
  prepare(query: string) { return new Statement(this.sql, query); }
  async batch(statements: Statement[]) { const results=[]; for (const statement of statements) results.push(await statement.run()); return results; }
}
class Bucket {
  constructor(private client: SupabaseClient) {}
  private bucket() { return this.client.storage.from("patient-media"); }
  async get(key: string) {
    const {data,error}=await this.bucket().download(key);
    if(error) return null;
    return {body:data};
  }
  async put(key: string, body: ReadableStream, options: {httpMetadata:{contentType:string}}) {
    // Commit a reservation before contacting Storage, so a process crash leaves durable cleanup work.
    await queueCleanup(context().user.id,[key]);
    context().uploaded.push(key);
    const blob=await new Response(body, { headers: { "content-type": options.httpMetadata.contentType } }).blob();
    const {error}=await this.bucket().upload(key,blob,{contentType:options.httpMetadata.contentType,upsert:false});
    if(error) throw new Error(error.message || "Upload failed");
  }
  async delete(key:string) { context().deletions.push(key); }
}
type Context = { DB: Database; BUCKET: Bucket; user: User; client: SupabaseClient; uploaded:string[]; deletions:string[] };
const storage = new AsyncLocalStorage<Context>();
export function context() { const value=storage.getStore(); if(!value) throw new Error("Request context required"); return value; }
export const env = new Proxy({} as {DB:Database;BUCKET:Bucket;FREE_LLM_BASE_URL?:string;FREE_LLM_API_KEY?:string;FREE_LLM_MODEL?:string}, {
  get(_target,key) { return key === "DB" || key === "BUCKET" ? context()[key] : process.env[String(key)]; },
});
let pool: ReturnType<typeof postgres> | undefined;
let maintenancePool: ReturnType<typeof postgres> | undefined;
// Netlify runs Next.js from the deployed app root, where tracing copies the CA.
function databaseCertificate() {
  return readFileSync(join(process.cwd(), "prod-ca-2021.crt"), "utf8");
}
function database() {
  if(!process.env.DATABASE_URL) throw new Error("Database is not configured");
  pool ??= postgres(process.env.DATABASE_URL,{prepare:false,max:3,idle_timeout:20,connect_timeout:10,ssl: {
  rejectUnauthorized: true,
  ca: databaseCertificate(),
}});
  return pool;
}
class Rejected extends Error { constructor(readonly response:Response){super("Request rejected");} }
export function withRuntime(handler: (request:Request)=>Promise<Response>) {
  return async (request:Request):Promise<Response> => {
    const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if(Number(request.headers.get("content-length")||0)>5*1024*1024) return Response.json({error:"Request too large"},{status:413});
    if(!token) return Response.json({error:"Sign in required"},{status:401});
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if(!url||!key) return Response.json({error:"Supabase is not configured"},{status:503});
    const client=createClient(url,key,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error}=await client.auth.getUser(token);
    if(error||!user||!user.email_confirmed_at) return Response.json({error:"Verified sign in required"},{status:401});
    const uploaded:string[]=[],deletions:string[]=[];
    try {
      // getUser verified this exact token before reading its session identifier.
      const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString()) as {session_id?:string};
      if(!claims.session_id||! /^[0-9a-f-]{36}$/i.test(claims.session_id)) return Response.json({error:"Session expired"},{status:401});
      const sessionId=claims.session_id;
      const response = await database().begin(async sql => {
        const sessions=await sql`select id from auth.sessions where id=${sessionId}::uuid and user_id=${user.id}::uuid`;
        if(!sessions.length) throw new Rejected(Response.json({error:"Session expired"},{status:401}));
        await sql`select set_config('request.jwt.claims', ${JSON.stringify({sub:user.id,role:"authenticated"})}, true)`;
        await sql`set local role authenticated`;
        await sql`set local statement_timeout = '15000'`;
        // Serializes concurrent writes from the same user, including score and geofence updates.
        if(request.method!=="GET") await sql`select pg_advisory_xact_lock(hashtextextended(${user.id},0))`;
        const ctx:Context={DB:new Database(sql as unknown as Executor),BUCKET:new Bucket(client),user,client,uploaded,deletions};
        return storage.run(ctx,async()=>{
          const idem=request.method!=="GET"?request.headers.get("Idempotency-Key"):null;
          if(request.method!=="GET"&&new URL(request.url).pathname!=="/api/assistant"&&!idem) throw new Rejected(Response.json({error:"Idempotency-Key is required"},{status:400}));
          if(idem&&!/^[a-zA-Z0-9-]{16,100}$/.test(idem)) throw new Rejected(Response.json({error:"Invalid idempotency key"},{status:400}));
          const fingerprint=idem?createHash("sha256").update(request.method+new URL(request.url).pathname+await request.clone().text()).digest("hex"):"";
          if(idem){
            const cached=await sql`select fingerprint,body,status from request_receipts where user_id=${user.id} and key=${idem}`;
            if(cached[0]) {
              if(cached[0].fingerprint!==fingerprint) throw new Rejected(Response.json({error:"Idempotency key already used for a different request"},{status:409}));
              return Response.json(cached[0].body,{status:cached[0].status});
            }
          }
          const result=await handler(request);
          if(!result.ok) throw new Rejected(result);
          if(idem) await sql`insert into request_receipts(user_id,key,fingerprint,body,status) values(${user.id},${idem},${fingerprint},${sql.json(await result.clone().json())},${result.status})`;
          for(const objectKey of uploaded) await sql`delete from storage_cleanup where user_id=${user.id} and object_key=${objectKey}`;
          // Cleanup records commit atomically with metadata; retries can drain failed Storage deletes.
          for(const objectKey of deletions) await sql`insert into storage_cleanup(user_id,object_key) values(${user.id},${objectKey}) on conflict do nothing`;
          return result;
        });
      });
      // Storage checks use the user's JWT and Storage RLS, never a service-role key.
      if (deletions.length > 0) {
        await drainCleanup(user.id, client, deletions);
      }
      response.headers.set("Cache-Control","private, no-store");
      return response;
    } catch(error) {
      if(uploaded.length) {
        const {error:cleanupError}=await client.storage.from("patient-media").remove(uploaded);
        if(cleanupError) await queueCleanup(user.id,uploaded).catch(()=>{});
      }
      if(error instanceof Rejected) return error.response;
      const code=(error as {code?:string}).code;
      const diagnostic = error as {
  name?: string;
  errno?: string | number;
  syscall?: string;
  cause?: { code?: string };
};

console.error("[Neurovia API failure]", {
  code,
  name: diagnostic.name,
  errno: diagnostic.errno,
  syscall: diagnostic.syscall,
  causeCode: diagnostic.cause?.code,
});
      const fallbackError = error instanceof Error && error.message ? error.message : "Could not complete the request. Check server configuration and try again.";
      return Response.json({error:code==="42501"?"Access denied":code==="23505"?"This record already exists":code==="P0001"?"This change is not permitted":fallbackError},{status:code==="42501"||code==="P0001"?403:code==="23505"?409:503});
    }
  };
}

async function userTransaction<T>(id:string,run:(sql:postgres.TransactionSql)=>Promise<T>) {
 if(!process.env.DATABASE_URL)throw new Error("Database is not configured");
 maintenancePool ??= postgres(process.env.DATABASE_URL,{prepare:false,max:1,idle_timeout:20,connect_timeout:10,ssl: {
  rejectUnauthorized: true,
  ca: databaseCertificate(),
}});
 return maintenancePool.begin(async sql=>{
  await sql`select set_config('request.jwt.claims', ${JSON.stringify({sub:id,role:"authenticated"})}, true)`;
  await sql`set local role authenticated`;
  return run(sql);
 });
}
async function queueCleanup(id:string,keys:string[]) {
 await userTransaction(id,async sql=>{for(const key of keys)await sql`insert into storage_cleanup(user_id,object_key) values(${id},${key}) on conflict do nothing`;});
}
async function drainCleanup(id:string,client:SupabaseClient,immediate:string[]) {
 // Deletions are durable and retried on subsequent requests by this user.
 try {
  await userTransaction(id,async sql=>{
   const rows=await sql`select c.object_key from storage_cleanup c where c.user_id=${id}
     and (c.created_at < now()-interval '1 hour' or c.object_key=any(${immediate}))
     and not exists(select 1 from memory_items m where m.object_key=c.object_key)
     and not exists(select 1 from patient_details p where p.profile_photo_key=c.object_key) limit 20`;
   for(const row of rows){
    const {error}=await client.storage.from("patient-media").remove([row.object_key]);
    if(!error)await sql`delete from storage_cleanup where user_id=${id} and object_key=${row.object_key}`;
   }
  });
 } catch { /* Retain durable work for next request. */ }
}
