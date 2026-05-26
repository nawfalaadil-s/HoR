import { useState, useCallback, useDeferredValue, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  useAdminReports, useModerationLog, useBanUser,
  useUnbanUser, useRemovePost, useUpdateReport,
} from "@/hooks";
import type { Profile, Post, Report, ReportStatus } from "@/types";

// ─── Module-level styles ──────────────────────────────────────────────────────
const GZ: Record<string, CSSProperties> = {
  page:   { background:"var(--gz-paper)", minHeight:"100%", fontFamily:"'IBM Plex Mono',monospace", color:"var(--gz-ink)" },
  mast:   { borderBottom:"3px double var(--gz-ink)", padding:"1rem 1.5rem .75rem", display:"flex", alignItems:"flex-end", justifyContent:"space-between", gap:"1rem", flexWrap:"wrap" as const, background:"var(--gz-cream)" },
  secHdr: { fontFamily:"'Courier Prime',monospace", fontSize:8.5, letterSpacing:".28em", textTransform:"uppercase" as const, color:"var(--gz-muted)", borderBottom:"1px solid var(--gz-rule)", paddingBottom:6, marginBottom:".9rem" },
  th:     { fontFamily:"'Courier Prime',monospace", fontSize:8.5, letterSpacing:".15em", textTransform:"uppercase" as const, color:"var(--gz-muted)", padding:"8px 12px", borderBottom:"2px solid var(--gz-ink)", textAlign:"left" as const, fontWeight:400, background:"var(--gz-cream)" },
  td:     { padding:"10px 12px", borderBottom:"1px solid var(--gz-soft)", fontFamily:"'Crimson Pro',serif", fontSize:14, verticalAlign:"middle" as const },
};

const TAB_BASE: CSSProperties = {
  padding:"8px 18px", background:"none", border:"none", cursor:"pointer",
  fontFamily:"'Courier Prime',monospace", fontSize:9, letterSpacing:".2em",
  textTransform:"uppercase", marginBottom:-1, transition:"color .15s",
};

type TabKey = "correspondents"|"dispatches"|"reports"|"moderation_log"|"pressroom";

const REPORT_STATUS_STYLE: Record<ReportStatus, string> = {
  pending:   "text-yellow-600 bg-yellow-400/10",
  reviewing: "text-blue-600 bg-blue-400/10",
  actioned:  "text-red-600 bg-red-400/10",
  dismissed: "text-gray-500 bg-gray-400/10",
};

const today = new Date().toLocaleDateString("en-IN", {
  weekday:"long", day:"numeric", month:"long", year:"numeric",
});

function useCountUp(target: number) {
  const [val, setValue] = useState(0);
  useState(() => {
    if (!target) return;
    let n = 0; const s = Math.ceil(target/40);
    const id = setInterval(()=>{ n=Math.min(n+s,target); setValue(n); if(n>=target) clearInterval(id); },20);
    return ()=>clearInterval(id);
  });
  return val || target;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Admin() {
  const qc = useQueryClient();
  const [tab, setTab]           = useState<TabKey>("correspondents");
  const [searchInput, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<ReportStatus>("pending");
  const [banReason, setBanReason]        = useState("");
  const [removeReason, setRemoveReason]  = useState("");
  const search = useDeferredValue(searchInput);

  // Queries
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    staleTime: 60_000,
    queryFn: async () => {
      const [users, posts, notifs, reports] = await Promise.all([
        supabase.from("profiles").select("user_id",{ count:"exact",head:true }),
        supabase.from("posts").select("id",{ count:"exact",head:true }),
        supabase.from("notifications").select("id",{ count:"exact",head:true }).eq("read",false),
        supabase.from("reports").select("id",{ count:"exact",head:true }).eq("status","pending"),
      ]);
      return { users:users.count??0, posts:posts.count??0, notifs:notifs.count??0, pendingReports:reports.count??0 };
    },
  });

  const { data: users } = useQuery({
    queryKey: ["admin-users", search],
    staleTime: 60_000,
    queryFn: async (): Promise<Profile[]> => {
      let q = supabase.from("profiles").select("*").order("created_at",{ascending:false}).limit(50);
      if (search.trim()) q = q.ilike("username",`%${search.trim()}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data??[]) as Profile[];
    },
  });

  const { data: posts } = useQuery({
    queryKey: ["admin-posts"],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase.from("posts")
        .select("*, profiles(username)").order("created_at",{ascending:false}).limit(50);
      if (error) throw error;
      return (data??[]) as Post[];
    },
    enabled: tab==="dispatches",
  });

  const { data: reports }     = useAdminReports(reportFilter);
  const { data: modLog }       = useModerationLog();

  const banUser      = useBanUser();
  const unbanUser    = useUnbanUser();
  const removePost   = useRemovePost();
  const updateReport = useUpdateReport();

  const handleRefresh = useCallback(()=>qc.invalidateQueries({}), [qc]);

  const tabStyle = useCallback((t: TabKey): CSSProperties => ({
    ...TAB_BASE,
    color:        tab===t ? "var(--gz-burg)" : "var(--gz-muted)",
    borderBottom: tab===t ? "2px solid var(--gz-burg)" : "2px solid transparent",
    fontWeight:   tab===t ? 700 : 400,
  }), [tab]);

  return (
    <div style={GZ.page}>
      {/* Masthead */}
      <div style={GZ.mast}>
        <div>
          <p style={{fontFamily:"'Courier Prime',monospace",fontSize:9,letterSpacing:".2em",textTransform:"uppercase",color:"var(--gz-muted)",marginBottom:4}}>
            The Anking Gazette · Editorial Office
          </p>
          <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(1.6rem,3vw,2.4rem)",fontWeight:900,lineHeight:1}}>
            The Editor's Desk
          </h1>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontFamily:"'Courier Prime',monospace",fontSize:9,color:"var(--gz-muted)",textTransform:"uppercase",letterSpacing:".1em"}}>{today}</span>
          {(stats?.pendingReports??0)>0 && (
            <span style={{fontFamily:"'Courier Prime',monospace",fontSize:9,background:"#dc2626",color:"#fff",padding:"2px 8px",letterSpacing:".08em"}}>
              {stats!.pendingReports} PENDING REPORTS
            </span>
          )}
          <button onClick={handleRefresh} aria-label="Refresh" style={{background:"none",border:"none",cursor:"pointer",color:"var(--gz-muted)",padding:0}}>
            <RefreshCw size={13}/>
          </button>
        </div>
      </div>

      <div style={{padding:"1.25rem 1.5rem"}}>
        {/* Stat cards */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",borderTop:"3px solid var(--gz-ink)",borderBottom:"1px solid var(--gz-ink)",marginBottom:"1.5rem"}}>
          {([
            {label:"Correspondents",val:stats?.users??0,      accent:"var(--gz-burg)"},
            {label:"Dispatches",    val:stats?.posts??0,      accent:"var(--gz-ink)"},
            {label:"Unread Notifs", val:stats?.notifs??0,     accent:"#7a3e00"},
            {label:"Pending Reports",val:stats?.pendingReports??0, accent:"#dc2626"},
          ] as const).map(({label,val,accent},i)=>(
            <div key={label} style={{padding:"1.25rem 1rem",borderRight:i<3?"1px solid var(--gz-rule)":"none",textAlign:"center"}}>
              <p style={{fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:"2.2rem",color:accent,lineHeight:1,margin:0}}>{val}</p>
              <p style={{fontFamily:"'Courier Prime',monospace",fontSize:8.5,letterSpacing:".15em",textTransform:"uppercase",color:"var(--gz-muted)",marginTop:6}}>{label}</p>
            </div>
          ))}
        </div>

        {/* Tab bar */}
        <div style={{display:"flex",borderBottom:"1px solid var(--gz-ink)",marginBottom:"1.25rem",flexWrap:"wrap" as const}}>
          {(["correspondents","dispatches","reports","moderation_log","pressroom"] as TabKey[]).map(t=>(
            <button key={t} style={tabStyle(t)} onClick={()=>setTab(t)}>
              {t==="moderation_log"?"Mod Log":t}
              {t==="reports" && (stats?.pendingReports??0)>0 &&
                <span style={{marginLeft:6,background:"#dc2626",color:"#fff",padding:"0 5px",borderRadius:99,fontSize:8}}>{stats!.pendingReports}</span>
              }
            </button>
          ))}
          {tab==="correspondents" && (
            <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8,paddingBottom:4}}>
              <input value={searchInput} onChange={e=>setSearch(e.target.value)} placeholder="Search…"
                style={{border:"1px solid var(--gz-rule)",borderBottom:"2px solid var(--gz-ink)",background:"#fffdf7",padding:"4px 10px",fontFamily:"'Crimson Pro',serif",fontSize:13,color:"var(--gz-ink)",outline:"none",width:180,borderRadius:0}}/>
            </div>
          )}
          {tab==="reports" && (
            <div style={{marginLeft:"auto",display:"flex",gap:4,paddingBottom:4}}>
              {(["pending","reviewing","actioned","dismissed"] as ReportStatus[]).map(s=>(
                <button key={s} onClick={()=>setReportFilter(s)}
                  style={{...TAB_BASE,padding:"4px 10px",color:reportFilter===s?"var(--gz-burg)":"var(--gz-muted)",borderBottom:reportFilter===s?"2px solid var(--gz-burg)":"2px solid transparent"}}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── CORRESPONDENTS ── */}
        {tab==="correspondents" && (
          <div style={{border:"1px solid var(--gz-rule)",overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}>
              <thead><tr>
                {["Correspondent","Handle","Posts","Followers","Joined","Status","Actions"].map(h=>(
                  <th key={h} style={GZ.th}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {users?.map((u,i)=>(
                  <tr key={u.user_id} style={{background:i%2===0?"var(--gz-paper)":"var(--gz-cream)"}}>
                    <td style={GZ.td}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{width:26,height:26,border:"1px solid var(--gz-rule)",overflow:"hidden",flexShrink:0,background:"var(--gz-cream)"}}>
                          {u.avatar_url
                            ? <img src={u.avatar_url} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/>
                            : <div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:11,color:"var(--gz-burg)"}}>{u.username?.[0]?.toUpperCase()}</div>}
                        </div>
                        <span style={{fontFamily:"'Playfair Display',serif",fontWeight:600}}>{u.display_name||u.username}</span>
                      </div>
                    </td>
                    <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>@{u.username}</td>
                    <td style={{...GZ.td,textAlign:"right"}}>{u.posts_count??0}</td>
                    <td style={{...GZ.td,textAlign:"right"}}>{u.followers_count??0}</td>
                    <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>{new Date(u.created_at).toLocaleDateString("en-IN")}</td>
                    <td style={GZ.td}>
                      {u.is_banned
                        ? <span style={{display:"flex",alignItems:"center",gap:4,fontFamily:"'Courier Prime',monospace",fontSize:9,color:"#dc2626"}}>
                            <ShieldAlert size={12}/> Banned
                          </span>
                        : u.is_admin
                          ? <span style={{fontFamily:"'Playfair Display',serif",fontSize:11,fontStyle:"italic",background:"var(--gz-burg)",color:"var(--gz-paper)",padding:"2px 8px"}}>Editor</span>
                          : <span style={{fontFamily:"'Playfair Display',serif",fontSize:11,fontStyle:"italic",color:"var(--gz-muted)"}}>Correspondent</span>
                      }
                    </td>
                    <td style={{...GZ.td,display:"flex",gap:4,flexWrap:"wrap" as const}}>
                      {!u.is_banned ? (
                        <button
                          onClick={()=>{
                            const r=prompt(`Ban reason for @${u.username}:`);
                            if(r) banUser.mutate({userId:u.user_id,reason:r});
                          }}
                          style={{fontFamily:"'Courier Prime',monospace",fontSize:8,padding:"3px 8px",background:"none",border:"1px solid #dc2626",color:"#dc2626",cursor:"pointer",letterSpacing:".06em"}}>
                          Ban
                        </button>
                      ) : (
                        <button
                          onClick={()=>unbanUser.mutate(u.user_id)}
                          style={{fontFamily:"'Courier Prime',monospace",fontSize:8,padding:"3px 8px",background:"none",border:"1px solid #16a34a",color:"#16a34a",cursor:"pointer",letterSpacing:".06em"}}>
                          Unban
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── DISPATCHES ── */}
        {tab==="dispatches" && (
          <div style={{border:"1px solid var(--gz-rule)",overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",tableLayout:"fixed" as const}}>
              <thead><tr>
                <th style={{...GZ.th,width:"15%"}}>Author</th>
                <th style={{...GZ.th,width:"40%"}}>Content</th>
                <th style={{...GZ.th,width:"8%",textAlign:"right" as const}}>Likes</th>
                <th style={{...GZ.th,width:"12%"}}>Status</th>
                <th style={{...GZ.th,width:"12%"}}>Date</th>
                <th style={{...GZ.th,width:"13%"}}>Action</th>
              </tr></thead>
              <tbody>
                {posts?.map((p,i)=>(
                  <tr key={p.id} style={{background:i%2===0?"var(--gz-paper)":"var(--gz-cream)"}}>
                    <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>@{p.profiles?.username}</td>
                    <td style={{...GZ.td,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" as const}}>{p.content}</td>
                    <td style={{...GZ.td,textAlign:"right"}}>{p.likes_count}</td>
                    <td style={GZ.td}>
                      {p.is_removed
                        ? <span style={{color:"#dc2626",fontFamily:"'Playfair Display',serif",fontStyle:"italic",fontSize:12}}>◆ Removed</span>
                        : p.is_draft
                          ? <span style={{color:"var(--gz-muted)",fontFamily:"'Playfair Display',serif",fontStyle:"italic",fontSize:12}}>Draft</span>
                          : <span style={{color:"var(--gz-burg)",fontFamily:"'Playfair Display',serif",fontStyle:"italic",fontSize:12}}>◆ Live</span>
                      }
                    </td>
                    <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>{new Date(p.created_at).toLocaleDateString("en-IN")}</td>
                    <td style={GZ.td}>
                      {!p.is_removed ? (
                        <button onClick={()=>{
                          const r=prompt("Reason for removing this post:");
                          if(r) removePost.mutate({postId:p.id,reason:r});
                        }}
                          style={{fontFamily:"'Courier Prime',monospace",fontSize:8,padding:"3px 8px",background:"none",border:"1px solid #dc2626",color:"#dc2626",cursor:"pointer",letterSpacing:".06em"}}>
                          Remove
                        </button>
                      ) : (
                        <span style={{fontFamily:"'Courier Prime',monospace",fontSize:9,color:"var(--gz-muted)"}}>Removed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── REPORTS ── */}
        {tab==="reports" && (
          <div style={{border:"1px solid var(--gz-rule)",overflowX:"auto"}}>
            {!reports?.length ? (
              <div style={{padding:"3rem",textAlign:"center"}}>
                <ShieldCheck size={32} style={{margin:"0 auto 8px",color:"#16a34a",opacity:.6}}/>
                <p style={{fontFamily:"'Playfair Display',serif",fontStyle:"italic",color:"var(--gz-muted)"}}>
                  No {reportFilter} reports. The Gazette is in good order.
                </p>
              </div>
            ) : (
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr>
                  {["Filed By","Target","Reason","Description","Status","Actions"].map(h=>(
                    <th key={h} style={GZ.th}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {reports.map((r,i)=>(
                    <tr key={r.id} style={{background:i%2===0?"var(--gz-paper)":"var(--gz-cream)"}}>
                      <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>
                        @{r.reporter?.username}
                      </td>
                      <td style={GZ.td}>
                        {r.reported_post_id && (
                          <span style={{fontFamily:"'Crimson Pro',serif",fontSize:12}}>
                            Post: "{(r.post?.content??'').slice(0,40)}…"
                          </span>
                        )}
                        {r.reported_user_id && (
                          <span style={{fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>
                            User: @{r.user?.username}
                            {r.user?.is_banned && <span style={{color:"#dc2626",marginLeft:4}}>BANNED</span>}
                          </span>
                        )}
                        {r.reported_comment_id && <span style={{fontSize:12}}>Comment</span>}
                      </td>
                      <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:10}}>
                        {r.reason.replace(/_/g," ")}
                      </td>
                      <td style={{...GZ.td,fontSize:12,maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" as const}}>
                        {r.description||<span style={{color:"var(--gz-muted)",fontStyle:"italic"}}>None</span>}
                      </td>
                      <td style={GZ.td}>
                        <span style={{fontFamily:"'Courier Prime',monospace",fontSize:9,padding:"2px 7px",borderRadius:99,...(REPORT_STATUS_STYLE[r.status]?{color:REPORT_STATUS_STYLE[r.status].split(" ")[0]}:{})}}>
                          {r.status}
                        </span>
                      </td>
                      <td style={{...GZ.td,display:"flex",gap:4,flexWrap:"wrap" as const}}>
                        {r.status==="pending" && <>
                          <button onClick={()=>updateReport.mutate({id:r.id,status:"reviewing"})}
                            style={{fontFamily:"'Courier Prime',monospace",fontSize:7,padding:"2px 7px",background:"none",border:"1px solid var(--gz-rule)",color:"var(--gz-muted)",cursor:"pointer"}}>
                            Review
                          </button>
                          <button onClick={()=>updateReport.mutate({id:r.id,status:"actioned"})}
                            style={{fontFamily:"'Courier Prime',monospace",fontSize:7,padding:"2px 7px",background:"none",border:"1px solid #dc2626",color:"#dc2626",cursor:"pointer"}}>
                            Action
                          </button>
                          <button onClick={()=>updateReport.mutate({id:r.id,status:"dismissed"})}
                            style={{fontFamily:"'Courier Prime',monospace",fontSize:7,padding:"2px 7px",background:"none",border:"1px solid var(--gz-rule)",color:"var(--gz-muted)",cursor:"pointer"}}>
                            Dismiss
                          </button>
                        </>}
                        {r.reported_user_id && !r.user?.is_banned && r.status==="reviewing" && (
                          <button onClick={()=>{
                            const reason=prompt(`Ban @${r.user?.username}? Enter reason:`);
                            if(reason) banUser.mutate({userId:r.reported_user_id!,reason});
                          }}
                            style={{fontFamily:"'Courier Prime',monospace",fontSize:7,padding:"2px 7px",background:"#dc2626",border:"none",color:"#fff",cursor:"pointer"}}>
                            Ban User
                          </button>
                        )}
                        {r.reported_post_id && r.status==="reviewing" && (
                          <button onClick={()=>{
                            const reason=prompt("Remove post? Enter reason:");
                            if(reason) removePost.mutate({postId:r.reported_post_id!,reason});
                          }}
                            style={{fontFamily:"'Courier Prime',monospace",fontSize:7,padding:"2px 7px",background:"#dc2626",border:"none",color:"#fff",cursor:"pointer"}}>
                            Remove Post
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── MODERATION LOG ── */}
        {tab==="moderation_log" && (
          <div style={{border:"1px solid var(--gz-rule)"}}>
            {!modLog?.length ? (
              <div style={{padding:"3rem",textAlign:"center"}}>
                <p style={{fontFamily:"'Playfair Display',serif",fontStyle:"italic",color:"var(--gz-muted)"}}>No moderation actions recorded yet.</p>
              </div>
            ) : (
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr>
                  {["Time","Moderator","Action","Target","Reason"].map(h=>(
                    <th key={h} style={GZ.th}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {modLog.map((entry,i)=>(
                    <tr key={entry.id} style={{background:i%2===0?"var(--gz-paper)":"var(--gz-cream)"}}>
                      <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:10,color:"var(--gz-muted)",whiteSpace:"nowrap" as const}}>
                        {new Date(entry.created_at).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}
                      </td>
                      <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11}}>
                        @{entry.moderator?.username}
                      </td>
                      <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:10}}>
                        <span style={{
                          padding:"2px 7px",letterSpacing:".06em",
                          background: entry.action.includes("ban") ? "#fef2f2" : entry.action.includes("remove") ? "#fff7ed" : "#f0fdf4",
                          color: entry.action.includes("ban") ? "#dc2626" : entry.action.includes("remove") ? "#ea580c" : "#16a34a",
                        }}>
                          {entry.action.replace(/_/g," ")}
                        </span>
                      </td>
                      <td style={{...GZ.td,fontFamily:"'Courier Prime',monospace",fontSize:11,color:"var(--gz-muted)"}}>
                        {entry.target_user_id ? `user:${entry.target_user_id.slice(0,8)}…` : ""}
                        {entry.target_post_id ? `post:${entry.target_post_id.slice(0,8)}…` : ""}
                      </td>
                      <td style={{...GZ.td,fontSize:12,color:"var(--gz-muted)",maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" as const}}>
                        {entry.reason||"—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── PRESS ROOM ── */}
        {tab==="pressroom" && (
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.5rem"}}>
            <div style={{border:"1px solid var(--gz-rule)",padding:"1.25rem"}}>
              <p style={GZ.secHdr}>System Telegraph</p>
              {[
                {time:"Now",   msg:"Editorial console accessed and operational."},
                {time:"Today", msg:`${stats?.users??"-"} total correspondents in the ledger.`},
                {time:"Today", msg:`${stats?.posts??"-"} dispatches in the press archive.`},
                {time:"Today", msg:`${stats?.pendingReports??"-"} reports awaiting review.`},
              ].map(({time,msg},i)=>(
                <div key={i} style={{display:"flex",gap:12,padding:"8px 0",borderBottom:"1px solid var(--gz-soft)"}}>
                  <span style={{fontFamily:"'Courier Prime',monospace",fontSize:9,color:"var(--gz-muted)",minWidth:36}}>{time}</span>
                  <span style={{color:"var(--gz-burg)",fontSize:10}}>◆</span>
                  <span style={{fontFamily:"'Crimson Pro',serif",fontSize:13,lineHeight:1.5}}>{msg}</span>
                </div>
              ))}
            </div>
            <div style={{border:"1px solid var(--gz-rule)",padding:"1.25rem"}}>
              <p style={GZ.secHdr}>Moderation Directives</p>
              {[
                "Review pending reports in the Reports tab daily.",
                "Ban users who repeatedly violate community guidelines.",
                "Remove posts containing spam, hate speech, or adult content.",
                "All moderation actions are logged in the Mod Log for accountability.",
                "Banned users see a suspension screen and cannot access the platform.",
                "Removed posts show a tombstone to other users — not deleted from DB.",
              ].map((item,i)=>(
                <div key={i} style={{display:"flex",gap:8,padding:"6px 0",borderBottom:"1px solid var(--gz-soft)"}}>
                  <span style={{color:"var(--gz-burg)",fontSize:12}}>✦</span>
                  <span style={{fontFamily:"'Crimson Pro',serif",fontSize:13,lineHeight:1.5}}>{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{borderTop:"3px double var(--gz-ink)",marginTop:"1.5rem",paddingTop:".75rem",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={{fontFamily:"'Courier Prime',monospace",fontSize:9,color:"var(--gz-muted)",letterSpacing:".12em",textTransform:"uppercase"}}>
            The Anking Gazette · Editorial Office · Moderation Active
          </span>
          <span style={{fontFamily:"'Playfair Display',serif",fontStyle:"italic",fontSize:11,color:"var(--gz-muted)"}}>
            {stats?.users??"-"} correspondents · {stats?.pendingReports??"-"} pending reports
          </span>
        </div>
      </div>
    </div>
  );
}
