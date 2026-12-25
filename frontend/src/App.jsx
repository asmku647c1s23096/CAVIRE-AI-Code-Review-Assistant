import { useEffect, useState } from "react";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const getToken = () => localStorage.getItem("cavire_token");
async function api(path, options={}) {
  const headers = { ...(options.body instanceof FormData ? {} : {"Content-Type":"application/json"}), ...(options.headers||{}) };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(`${API}${path}`, {...options, headers});
  const data = await res.json().catch(()=>({message:"Unexpected server response"}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}
function downloadPDF(){ window.print(); }

function renderDiffLines(source, other, side) {
  const lines = String(source || "").split(/\r?\n/);
  const otherLines = String(other || "").split(/\r?\n/);
  return lines.map((line, index) => {
    const changed = !otherLines.includes(line);
    const tone = changed ? (side === "before" ? "bg-rose-950/50 text-rose-200" : "bg-emerald-950/50 text-emerald-200") : "text-slate-200";
    return <div key={`${index}-${line}`} className={`px-2 rounded ${tone}`}><span className="inline-block w-8 text-right mr-3 text-slate-500 select-none">{index + 1}</span>{line || " "}</div>;
  });
}
function App(){
 const [user,setUser]=useState(null),[page,setPage]=useState("review"),[authMode,setAuthMode]=useState("login");
 const [form,setForm]=useState({name:"",email:"",password:""}),[message,setMessage]=useState("");
 const [resetToken, setResetToken] = useState(
  new URLSearchParams(window.location.search).get("token") || ""
);
const [resetPassword, setResetPassword] = useState("");
const [documentation, setDocumentation] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
 const [language,setLanguage]=useState("javascript"),
[code,setCode]=useState(`function add(a, b) {
  var total = a + b;
  console.log(total);
  return total == 10;
}`);
 const [projectName,setProjectName]=useState("My Code Review");
 const [file,setFile]=useState(null);
const [review,setReview]=useState(null);
 const [reviewSource,setReviewSource]=useState("");
 const [fixedSource,setFixedSource]=useState("");
 const [fixNotes,setFixNotes]=useState([]);
 const [history,setHistory]=useState([]),[search,setSearch]=useState(""),[busy,setBusy]=useState(false);
 const [profileName,setProfileName]=useState("");
 const [aiWarning,setAiWarning]=useState("");
 useEffect(()=>{if(getToken()) api("/api/auth/me").then(d=>{setUser(d.user);setProfileName(d.user.name)}).catch(()=>localStorage.removeItem("cavire_token"));},[]);
 const logout=()=>{localStorage.removeItem("cavire_token");setUser(null);setReview(null);setPage("review");setMessage("Logged out.");};
 const authSubmit=async e=>{e.preventDefault();setBusy(true);setMessage("");try{const d=await api(`/api/auth/${authMode}`,{method:"POST",body:JSON.stringify(form)});localStorage.setItem("cavire_token",d.token);setUser(d.user);setProfileName(d.user.name);setMessage("Welcome to CAVIRE.");}catch(e){setMessage(e.message)}finally{setBusy(false)}};
 const forgotPassword = async (e) => {
  e.preventDefault();
  setBusy(true);
  setMessage("");

  try {
    const d = await api("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email: form.email })
    });
    setMessage(d.message);
  } catch (e) {
    setMessage(e.message);
  } finally {
    setBusy(false);
  }
};

const submitResetPassword = async (e) => {
  e.preventDefault();

  if (resetPassword !== confirmPassword) {
    setMessage("Passwords do not match.");
    return;
  }

  setBusy(true);
  setMessage("");

  try {
    const d = await api("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({
        token: resetToken,
        password: resetPassword
      })
    });

    window.history.replaceState({}, "", "/");
    setResetToken("");
    setResetPassword("");
    setConfirmPassword("");
    setAuthMode("login");
    setMessage(d.message);
  } catch (e) {
    setMessage(e.message);
  } finally {
    setBusy(false);
  }
};
 const loadHistory=async()=>{try{const d=await api(`/api/reviews?search=${encodeURIComponent(search)}`);setHistory(d.reviews)}catch(e){setMessage(e.message)}};
 useEffect(()=>{if(user && page==="history")loadHistory();},[user,page,search]);
 const analyze=async()=>{
  setBusy(true);setMessage("");setAiWarning("");
  try{
   const submittedCode=code;
   const fd=new FormData();
   fd.append("language",language);
   fd.append("projectName",projectName);
   if(file)fd.append("file",file);else fd.append("code",code);
   const d=await api("/api/reviews",{method:"POST",body:fd});
   setReview(d.review);
   setReviewSource(d.review.sourceCode || submittedCode);
   setFixedSource("");
   setFixNotes([]);
   setAiWarning(d.aiWarning||"");
   setPage("result");
  }catch(e){setMessage(e.message)}finally{setBusy(false)}
 };
 const openReview=async id=>{
  try{
   const d=await api(`/api/reviews/${id}`);
   setReview(d.review);
   setReviewSource(d.review.sourceCode||d.review.code||"");
   setFixedSource("");
   setFixNotes([]);
   setPage("result");
  }catch(e){setMessage(e.message)}
 };
 const deleteReview=async id=>{if(!confirm("Delete this review?"))return;try{await api(`/api/reviews/${id}`,{method:"DELETE"});loadHistory()}catch(e){setMessage(e.message)}};
 const generateDocumentation = () => {
  if (!reviewSource.trim()) {
    setMessage("Please provide source code first.");
    return;
  }

  const lang = (review.language || "").toLowerCase();
  const docs = [];

  if (lang === "javascript" || lang === "typescript") {
    const pattern = /function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/g;
    let match;

    while ((match = pattern.exec(reviewSource)) !== null) {
      const name = match[1] || match[3];
      const params = match[2] || match[4] || "";

      docs.push(
        `Function: ${name}\nParameters: ${params || "None"}\nPurpose: Performs the operation defined inside ${name}().\n`
      );
    }
  }

  setDocumentation(
    docs.length ? docs.join("\n--------------------\n\n") :
    "No supported function definitions were detected."
  );
};
 const generateAutoFix=()=>{
  if(!reviewSource){
   setMessage("Original source code is not available for this saved review. Run a new review to create an Auto Fix preview.");
   return;
  }
  let output=reviewSource;
  const notes=[];
  const lang=(review.language||"").toLowerCase();
  if(lang==="javascript"){
   const before=output;
   output=output.split(/\r?\n/).filter(line=>
    !/^\s*console\.log\s*\(.*\)\s*;?\s*$/.test(line) &&
    !/^\s*debugger\s*;?\s*$/.test(line)
   ).join("\n");
   if(output!==before)notes.push("Removed standalone console.log and debugger lines.");
  }else if(lang==="python"){
   const before=output;
   output=output.replace(/^(\s*)except\s*:\s*$/gm,"$1except Exception:");
   if(output!==before)notes.push("Changed bare except clauses to except Exception.");
  }else if(lang==="java"){
   const before=output;
   output=output.split(/\r?\n/).map(line=>{
    const trimmed=line.trim();
    if(trimmed.startsWith("//") || trimmed.startsWith("*")) return line;
    // Convert simple String comparisons against a quoted literal to equals().
    line=line.replace(/\b([A-Za-z_$][\w$]*)\s==\s*("(?:\\.|[^"\\])*")/g,
     (match,variable,literal)=>`${literal}.equals(${variable})`);
    line=line.replace(/("(?:\\.|[^"\\])*")\s==\s*([A-Za-z_$][\w$]*)\b/g,
     (match,literal,variable)=>`${literal}.equals(${variable})`);
    return line;
   }).join("\n");
   if(output!==before)notes.push("Replaced simple String literal comparisons using == with null-safe equals() calls.");
   else notes.push("No safe Java String comparison fix was found. Other findings, such as System.out logging or unused variables, need manual review.");
  }else if(lang==="c" || lang==="cpp" || lang==="c++"){
   const before=output;
   output=output.replace(/\bgets\s*\(\s*([A-Za-z_]\w*)\s*\)/g, "fgets($1, sizeof($1), stdin)");
   if(output!==before)notes.push("Replaced gets(buffer) with fgets(buffer, sizeof(buffer), stdin). Check and remove the trailing newline as needed.");
   else notes.push("No safe automatic C/C++ change was identified. Buffer operations need context-specific review.");
  }else{
   notes.push("No automatic transformation is enabled for this language yet. Review the findings manually.");
  }
  if(!notes.length)notes.push("No low-risk automatic fix was identified. Risky changes were not applied.");
  setFixedSource(output);
  setFixNotes(notes);
  setMessage("");
};
const copyFixedCode=async()=>{
  if(!fixedSource)return;
  try{await navigator.clipboard.writeText(fixedSource);setMessage("Fixed code copied to clipboard.");}
  catch(e){setMessage("Clipboard access was blocked. Select the preview code and copy it manually.");}
};
const saveProfile=async()=>{try{const d=await api("/api/profile",{method:"PUT",body:JSON.stringify({name:profileName})});setUser(d.user);setMessage("Profile updated.")}catch(e){setMessage(e.message)}};
 const nav=[["review","New Review"],["history","Review History"],["profile","Profile"]];
 
if (!user) return (
  <div className="min-h-screen grid place-items-center p-5">
    <form
      onSubmit={
        resetToken
          ? submitResetPassword
          : authMode === "forgot"
          ? forgotPassword
          : authSubmit
      }
      className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-8 shadow-2xl"
    >
      <div className="text-blue-400 text-sm font-bold tracking-widest">CAVIRE</div>

      <h1 className="text-3xl font-bold mt-3">
        {resetToken
          ? "Reset Password"
          : authMode === "forgot"
          ? "Forgot Password"
          : "AI Code Review"}
      </h1>

      <p className="text-slate-400 mt-2 mb-6">
        {resetToken
          ? "Create your new password."
          : authMode === "forgot"
          ? "Enter your registered email address."
          : "Analyse better. Code smarter."}
      </p>

      {!resetToken && authMode === "signup" && (
        <input
          className="field mb-3"
          placeholder="Full name"
          value={form.name}
          onChange={e => setForm({...form, name:e.target.value})}
          required
        />
      )}

      {!resetToken && (
        <input
          className="field mb-3"
          type="email"
          placeholder="Email address"
          value={form.email}
          onChange={e => setForm({...form, email:e.target.value})}
          required
        />
      )}

      {!resetToken && authMode !== "forgot" && (
        <input
          className="field mb-4"
          type="password"
          placeholder="Password (minimum 8 characters)"
          value={form.password}
          onChange={e => setForm({...form, password:e.target.value})}
          required
        />
      )}

      {resetToken && (
        <>
          <input
            className="field mb-3"
            type="password"
            placeholder="New password (minimum 8 characters)"
            value={resetPassword}
            onChange={e => setResetPassword(e.target.value)}
            required
            minLength={8}
          />

          <input
            className="field mb-4"
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
            minLength={8}
          />
        </>
      )}

      <button className="primary w-full" disabled={busy}>
        {busy
          ? "Please wait..."
          : resetToken
          ? "Reset Password"
          : authMode === "forgot"
          ? "Send Reset Link"
          : authMode === "login"
          ? "Login"
          : "Create account"}
      </button>

      {!resetToken && authMode === "login" && (
        <button
          type="button"
          className="text-blue-300 text-sm mt-4 block"
          onClick={() => {
            setAuthMode("forgot");
            setMessage("");
          }}
        >
          Forgot Password?
        </button>
      )}
      
      {!resetToken && authMode === "login" && (
  <button
    type="button"
    className="text-blue-300 text-sm mt-5 block"
    onClick={() => {
      setAuthMode("signup");
      setMessage("");
    }}
  >
    New here? Create an account
  </button>
)}

      {!resetToken && authMode !== "login" && (
        <button
          type="button"
          className="text-blue-300 text-sm mt-5"
          onClick={() => {
            setAuthMode("login");
            setMessage("");
          }}
        >
          Back to Login
        </button>
      )}

      {message && (
        <p className="text-amber-300 mt-4 text-sm">{message}</p>
      )}
    </form>
  </div>
);

 return <>
 <style>{`@page{size:A4;margin:14mm}@media print{
 body{background:#fff!important;color:#111827!important}
 aside,.no-print{display:none!important}
 main{max-width:none!important;width:100%!important;padding:0!important}
 .print-report,.print-report *{color:#111827!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .print-report .panel,.print-report [class*="bg-slate"]{background:#fff!important;border-color:#d1d5db!important;box-shadow:none!important}
 .print-report section,.print-report .rounded-xl{break-inside:avoid}
 }`}</style>
 <div className="min-h-screen md:flex"><aside className="md:w-64 bg-slate-900 border-r border-slate-800 p-5 md:min-h-screen"><div className="text-2xl font-black text-blue-400">CAVIRE<span className="text-white">.</span></div><p className="text-xs text-slate-500 mt-1 mb-9">AI CODE REVIEW ENGINE</p><nav className="space-y-2">{nav.map(([id,label])=><button key={id} onClick={()=>{setPage(id);setMessage("")}} className={`w-full text-left px-4 py-3 rounded-xl ${page===id|| (page==="result"&&id==="review")?"bg-blue-600 text-white":"text-slate-400 hover:bg-slate-800"}`}>{label}</button>)}</nav><div className="mt-10 border-t border-slate-800 pt-5"><p className="text-sm font-semibold">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p><button onClick={logout} className="text-sm text-rose-300 mt-4">Logout</button></div></aside>
 <main className="flex-1 p-5 md:p-9 max-w-6xl"><header className="mb-8"><p className="text-blue-400 text-sm font-semibold">DEVELOPER WORKSPACE</p><h1 className="text-3xl font-bold mt-1">{page==="review"?"New Code Review":page==="history"?"Review History":page==="profile"?"Profile Settings":"Review Report"}</h1><p className="text-slate-400 mt-2">Find issues, understand your code, and improve quality.</p></header>
 {message&&<div className="mb-5 rounded-xl bg-amber-950/50 border border-amber-800 p-3 text-amber-200 text-sm">{message}</div>}
 {page==="review"&&<section className="panel"><div className="mb-6"><h2 className="text-xl font-semibold">Submit your source code</h2><p className="text-slate-400 text-sm mt-1">Paste code or upload one source file for analysis.</p></div><label className="label">Project name</label><input className="field mb-5" value={projectName} onChange={e=>setProjectName(e.target.value)} placeholder="Project name"/><label className="label">Programming language</label><select className="field mb-5" value={language} onChange={e=>setLanguage(e.target.value)}><option value="javascript">JavaScript</option><option value="typescript">TypeScript</option><option value="python">Python</option><option value="java">Java</option><option value="c">C</option><option value="cpp">C++</option><option value="other">Other</option></select><label className="label">Paste code</label><textarea className="field codearea mb-4" value={code} onChange={e=>{setCode(e.target.value);setFile(null)}} placeholder="Paste your source code here..."/><div className="rounded-xl border border-dashed border-slate-600 p-4 mb-6"><label className="label">Or upload source file (max 1 MB)</label><input type="file" accept=".js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.h,.cs,.php,.go,.rb,.html,.css" onChange={e=>{setFile(e.target.files[0]||null);if(e.target.files[0])setCode("")}} className="text-sm text-slate-300"/>{file&&<p className="text-emerald-300 text-sm mt-2">Selected: {file.name}</p>}</div><button className="primary" onClick={analyze} disabled={busy}>{busy?"Analyzing...":"Analyze Code →"}</button><p className="text-xs text-slate-500 mt-4">Static checks run locally. AI feedback is optional and requires an API key in the backend .env file.</p></section>}
 {page==="result"&&review&&<><div className="no-print flex justify-end mb-4"><button className="primary" onClick={downloadPDF}>Download PDF ↓</button></div><div className="print-report"><section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">{[["Quality score",`${review.score}/100`],["Lines of code",review.metrics.linesOfCode],["Functions",review.metrics.functionCount],["Classes",review.metrics.classCount]].map(([a,b])=><div className="panel" key={a}><p className="text-slate-400 text-sm">{a}</p><p className="text-3xl font-bold mt-2">{b}</p></div>)}</section><section className="panel mb-5"><div className="flex justify-between gap-4 flex-wrap"><div><h2 className="text-xl font-semibold">{review.projectName}</h2><p className="text-slate-400 text-sm">{review.language} · {review.fileName}</p></div><span className="text-sm text-blue-300">Complexity estimate: {review.metrics.cyclomaticComplexityEstimate}</span></div><p className="mt-5 text-slate-300">{review.summary}</p>{review.metrics.functionComplexities?.length > 0 && (
  <div className="mt-5 rounded-xl bg-slate-950 border border-slate-800 p-4">
    <h3 className="font-semibold text-lg mb-3">Function Complexity</h3>

    {review.metrics.functionComplexities.map((fn, index) => (
      <div key={index} className="flex justify-between gap-3 py-2 border-b border-slate-800">
        <span>{fn.name}</span>
        <span className="text-blue-300">Complexity: {fn.complexity}</span>
      </div>
    ))}

    <p className="mt-3 text-slate-300">
      Average Function Complexity: {review.metrics.averageFunctionComplexity}
    </p>
    <p className="text-slate-300">
      File Complexity: {review.metrics.fileComplexity}
    </p>
  </div>
)}<h3 className="font-semibold mt-6 mb-3">Static analysis findings ({review.findings.length})</h3>{review.findings.length===0?<p className="text-emerald-300">No findings from basic checks.</p>:<div className="space-y-3">{review.findings.map((f,i)=><div key={i} className="rounded-xl bg-slate-950 border border-slate-800 p-4"><div className="flex flex-wrap justify-between gap-2"><b>{f.issue}</b><span className="text-xs uppercase text-amber-300">{f.severity}</span></div><p className="text-sm text-slate-400 mt-2">Line {f.lineNumber}: {f.explanation}</p><p className="text-sm text-emerald-300 mt-2">Suggested fix: {f.suggestedFix}</p></div>)}</div>}</section>
 <section className="panel mb-5 no-print">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div><h3 className="text-xl font-semibold">Auto Fix Preview</h3><p className="text-sm text-slate-400 mt-1">Creates a cautious preview. Your original code is not changed.</p></div>
   <button className="primary" onClick={generateAutoFix}>Generate Auto Fix</button>
   <button
  className="secondary"
  onClick={generateDocumentation}
>
  Generate Documentation
</button>
  </div>
  {documentation && (
  <div className="mt-5 panel">
    <h3 className="text-lg font-semibold mb-3">
      Generated Documentation
    </h3>
    <pre className="whitespace-pre-wrap text-sm text-slate-300">
      {documentation}
    </pre>
    <button
      className="secondary mt-3"
      onClick={() => navigator.clipboard.writeText(documentation)}
    >
      Copy Documentation
    </button>
  </div>
)}
  {fixNotes.length>0&&<div className="mt-4 space-y-2">{fixNotes.map((note,i)=><p key={i} className="text-sm text-emerald-300">{note}</p>)}</div>}
  {fixedSource!==""&&<>
   <div className="flex flex-wrap items-center justify-between gap-3 mt-5 mb-2">
    <b className="text-sm">Before / After Comparison</b>
    <button className="secondary" onClick={copyFixedCode}>Copy Fixed Code</button>
   </div>
   <p className="text-xs text-slate-400 mb-3">Changed lines are highlighted. The original source remains unchanged.</p>
   <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
    <div className="min-w-0">
     <div className="text-sm font-semibold text-slate-300 mb-2">Original Code</div>
     <pre className="codearea whitespace-pre-wrap break-words text-xs sm:text-sm overflow-x-auto">{renderDiffLines(reviewSource,fixedSource,"before")}</pre>
    </div>
    <div className="min-w-0">
     <div className="text-sm font-semibold text-emerald-300 mb-2">Fixed Code</div>
     <pre className="codearea whitespace-pre-wrap break-words text-xs sm:text-sm overflow-x-auto">{renderDiffLines(fixedSource,reviewSource,"after")}</pre>
    </div>
   </div>
   <div className="flex flex-wrap gap-2 mt-4">
    <button className="secondary" onClick={()=>{setFixedSource("");setFixNotes([]);}}>Reject Preview</button>
    <button className="primary" onClick={()=>{setCode(fixedSource);setFile(null);setLanguage(review.language||language);setPage("review");setMessage("Fixed code copied into the New Review editor. Submit it to run a fresh analysis.");}}>Use Fixed Code in New Review</button>
   </div>
  </>}
 </section>
 {aiWarning&&<p className="text-amber-300 text-sm mb-4">{aiWarning}</p>}{review.aiReview&&<section className="panel mb-5"><h3 className="text-xl font-semibold mb-3">AI Code Review</h3><pre className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{review.aiReview}</pre></section>}<div className="no-print mt-5"><button className="secondary" onClick={()=>setPage("review")}>← New Review</button></div></div></>}
 {page==="history"&&<section className="panel"><div className="flex gap-3 mb-5"><input className="field" placeholder="Search project or file..." value={search} onChange={e=>setSearch(e.target.value)}/><button className="secondary" onClick={loadHistory}>Search</button></div>{history.length===0?<p className="text-slate-400">No saved reviews found.</p>:<div className="space-y-3">{history.map(r=><div key={r.id} className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"><button className="text-left flex-1" onClick={()=>openReview(r.id)}><b>{r.projectName}</b><p className="text-sm text-slate-400 mt-1">{r.language} · {r.fileName} · Score {r.score}/100</p><p className="text-xs text-slate-500 mt-1">{r.createdAt}</p></button><button className="text-rose-300 text-sm" onClick={()=>deleteReview(r.id)}>Delete</button></div>)}</div>}</section>}
 {page==="profile"&&<section className="panel max-w-xl"><label className="label">Name</label><input className="field mb-4" value={profileName} onChange={e=>setProfileName(e.target.value)}/><label className="label">Email</label><input className="field mb-5 opacity-60" value={user.email} disabled/><button className="primary" onClick={saveProfile}>Save Profile</button></section>}
 </main></div></>
}
export default App;
