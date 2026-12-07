// Add your Supabase project URL and anon key in the two values below.
const SUPABASE_URL = "https://ryeinmmhijrlmajodatm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sTPA44pbsDTEjoKxG14mxw_fqMXIqkY";
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const allowedExt = ["pdf","doc","docx","ppt","pptx"];
const configured = !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = configured && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentUser = null, isAdmin = false, signUpMode = false, resources = [];
const $ = id => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

function toast(message){const t=$("toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3600)}
function modal(id,show=true){$(id).classList.toggle("open",show)}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>modal(b.dataset.close,false)));
$("authButton").onclick=()=>{if(isAdmin){showAdminQueue()}else if(currentUser){signOut()}else{modal("authModal")}};
$("uploadHero").onclick=$("uploadTop").onclick=()=>{if(isAdmin){showAdminQueue();return}if(!currentUser){toast("Please sign in with your student account to upload.");modal("authModal");return}modal("uploadModal")};
$("switchAuth").onclick=()=>{signUpMode=!signUpMode;$("authTitle").textContent=signUpMode?"Create your account":"Sign in";$("authSubtitle").textContent=signUpMode?"Register with your student email address.":"Access your student contributor account.";$("authSubmit").textContent=signUpMode?"Create account":"Sign in";$("switchText").textContent=signUpMode?"Already registered?":"New here?";$("switchAuth").textContent=signUpMode?"Sign in":"Create an account"};
$("googleAuthButton").onclick = async () => {
  if (!db) {
    toast("Supabase is not connected.");
    return;
  }

  try {
    const { error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) throw error;
  } catch (err) {
    toast(err.message);
  }
};
async function signOut(){await db.auth.signOut();toast("You have signed out.");}
$("authForm").onsubmit=async e=>{e.preventDefault();if(!db){toast("Setup required: connect your Supabase project first. See README.");return}const email=$("authEmail").value,password=$("authPassword").value;$("authSubmit").disabled=true;try{let result=signUpMode?await db.auth.signUp({email,password}):await db.auth.signInWithPassword({email,password});if(result.error)throw result.error;if(signUpMode)toast("Account created. Check your email if confirmation is enabled.");else{modal("authModal",false);toast("Welcome back!");}await refreshSession()}catch(err){toast(err.message)}finally{$("authSubmit").disabled=false}};
async function refreshSession(){if(!db){$("authButton").textContent="Sign in";return}const {data:{session}}=await db.auth.getSession();currentUser=session?.user||null;isAdmin=currentUser?.app_metadata?.role==="admin";$("authButton").textContent=currentUser?(isAdmin?"Admin · Sign out":"Sign out"):"Sign in";if(currentUser&&isAdmin){$("uploadTop").textContent="Admin review";$("uploadHero").textContent="Open admin review"}else{$("uploadTop").textContent="＋ Upload task";$("uploadHero").textContent="＋ Share an assignment"}}
async function loadResources(){if(!db){$("resourceGrid").innerHTML='<div class="empty">The website design is ready. To activate accounts, uploads, and the live library, connect Supabase using the setup guide in README.</div>';$("resourceCount").textContent="0";return}const {data,error}=await db.from("assignments").select("*").eq("status","approved").order("created_at",{ascending:false});if(error){$("resourceGrid").innerHTML='<div class="empty">Could not load resources. Check your Supabase setup.</div>';return}resources=data||[];$("resourceCount").textContent=resources.length;renderResources()}
function renderResources(){const q=$("searchInput").value.toLowerCase(),c=$("courseFilter").value,s=$("semesterFilter").value;const rows=resources.filter(x=>(!q||(x.title+" "+x.course+" "+(x.description||"")).toLowerCase().includes(q))&&(!c||x.course===c)&&(!s||x.semester===s));$("resourceGrid").innerHTML=rows.length?rows.map(x=>`<article class="resource-card"><span class="pill">${escapeHtml(x.assignment_type)}</span><h3>${escapeHtml(x.title)}</h3><p>${escapeHtml(x.description||"Shared learning resource from the English Education community.")}</p><div class="card-meta">${escapeHtml(x.course)} · ${escapeHtml(x.semester)}</div><div class="card-bottom"><span class="card-meta">${new Date(x.created_at).toLocaleDateString()}</span><button class="download" data-download="${x.id}">Download ↗</button></div></article>`).join(""):'<div class="empty">No matching assignments yet. Try another search.</div>';document.querySelectorAll("[data-download]").forEach(b=>b.onclick=()=>downloadResource(b.dataset.download))}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("searchInput").oninput=renderResources;$("courseFilter").onchange=renderResources;$("semesterFilter").onchange=renderResources;
async function downloadResource(id){const item=resources.find(x=>x.id===id);if(!item)return;const {data,error}=await db.storage.from("assignments").createSignedUrl(item.file_path,90);if(error){toast("Could not create download link.");return}window.open(data.signedUrl,"_blank","noopener")}
$("uploadForm").onsubmit=async e=>{e.preventDefault();if(!db||!currentUser){toast("Please sign in and connect Supabase first.");return}const file=$("file").files[0];if(!file)return;const ext=file.name.split(".").pop().toLowerCase();if(!allowedExt.includes(ext)){toast("File type not allowed.");return}if(file.size>MAX_FILE_BYTES){toast("File is larger than 15 MB.");return}const btn=$("uploadSubmit");btn.disabled=true;btn.textContent="Uploading…";try{const id=crypto.randomUUID(),path=`${currentUser.id}/${id}.${ext}`;const up=await db.storage.from("assignments").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});if(up.error)throw up.error;const record={id,title:$("title").value.trim(),course:$("course").value,semester:$("semester").value,assignment_type:$("type").value,description:$("description").value.trim(),file_path:path,original_filename:file.name,author_id:currentUser.id,status:"pending"};const ins=await db.from("assignments").insert(record);if(ins.error){await db.storage.from("assignments").remove([path]);throw ins.error}toast("Submitted! Your assignment is waiting for admin review.");modal("uploadModal",false);$("uploadForm").reset()}catch(err){toast(err.message)}finally{btn.disabled=false;btn.textContent="Submit for admin review"}};
async function showAdminQueue(){if(!isAdmin)return;const {data,error}=await db.from("assignments").select("*").eq("status","pending").order("created_at");if(error){toast(error.message);return}const html=data.length?data.map(x=>`<article class="resource-card"><span class="pill">PENDING REVIEW</span><h3>${escapeHtml(x.title)}</h3><p>${escapeHtml(x.course)} · ${escapeHtml(x.semester)} · ${escapeHtml(x.original_filename)}</p><div class="card-bottom admin-tools"><button class="download" data-preview="${x.id}">Preview file</button><button class="download approve" data-approve="${x.id}">Approve</button><button class="download reject" data-reject="${x.id}">Reject</button></div></article>`).join(""):'<div class="empty">No pending submissions.</div>';$("resourceGrid").innerHTML=html;document.querySelectorAll("[data-preview]").forEach(b=>b.onclick=()=>previewSubmission(b.dataset.preview));document.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>moderate(b.dataset.approve,"approved"));document.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>moderate(b.dataset.reject,"rejected"))}
async function previewSubmission(id){if(!isAdmin)return;const item=(await db.from("assignments").select("*").eq("id",id).single()).data;if(!item){toast("Could not find this submission.");return}const ext=(item.original_filename.split(".").pop()||"").toLowerCase();const {data,error}=await db.storage.from("assignments").createSignedUrl(item.file_path,300);if(error){toast("Could not open preview: "+error.message);return}const frame=$("previewFrame"),note=$("previewNote"),openLink=$("previewOpenLink");openLink.href=data.signedUrl;openLink.style.display="inline-flex";if(ext==="pdf"){frame.src=data.signedUrl;frame.style.display="block";note.textContent="PDF preview. The temporary viewing link expires in 5 minutes."}else{frame.removeAttribute("src");frame.style.display="none";note.textContent="This file is "+ext.toUpperCase()+". Most browsers cannot display this format directly. Use Open file to view it in a compatible application, or ask the student to submit a PDF for in-page preview."}modal("previewModal");}
async function moderate(id,status){const {error}=await db.from("assignments").update({status}).eq("id",id);if(error){toast(error.message);return}toast("Submission "+status+".");await showAdminQueue();await loadResources()}
(async()=>{if(db){db.auth.onAuthStateChange(()=>refreshSession());await refreshSession()}await loadResources()})();
