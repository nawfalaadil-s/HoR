const fs=require('fs');
const p='D:/HG/HoR/frontend/src/pages/Admin.tsx';
let s=fs.readFileSync(p,'utf8');
function r(a,b){ if(!s.includes(a)) { console.error('MISS',a.slice(0,80)); process.exit(1);} s=s.replace(a,b); }
r('{tab === "overview" && (\n              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">','{tab === "overview" && (\n              <div className="admin-tabpanel hor-stagger grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">');
r('{tab === "correspondents" && (\n              <div className="cosmic-card p-0 overflow-hidden">','{tab === "correspondents" && (\n              <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">');
r('{tab === "dispatches" && (\n              <div className="cosmic-card p-0 overflow-hidden">','{tab === "dispatches" && (\n              <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">');
r('{tab === "reports" && (\n              <div className="cosmic-card p-0 overflow-hidden">','{tab === "reports" && (\n              <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">');
r('{tab === "moderation_log" && (\n              <div className="cosmic-card p-0 overflow-hidden">','{tab === "moderation_log" && (\n              <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">');
// modals
r('<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Confirm admin action">','<div className="admin-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Confirm admin action">');
r('<GlassCard className="w-full max-w-md p-6 space-y-4">','<GlassCard className="admin-modal-panel w-full max-w-md p-6 space-y-4">');
r('<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Session expiring soon">','<div className="admin-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Session expiring soon">');
r('<GlassCard className="w-full max-w-sm p-6 space-y-4 text-center">','<GlassCard className="admin-modal-panel w-full max-w-sm p-6 space-y-4 text-center">');
// buttons
r('className="shrink-0 rounded-lg border border-cosmic-terracotta/50 px-3 py-1.5 text-xs text-cosmic-terracotta hover:bg-cosmic-terracotta/10"','className="admin-action-btn shrink-0 rounded-lg border border-cosmic-terracotta/50 px-3 py-1.5 text-xs text-cosmic-terracotta hover:bg-cosmic-terracotta/10"');
r('className="rounded-lg border border-border px-4 py-2 text-xs text-muted-foreground"','className="admin-action-btn rounded-lg border border-border px-4 py-2 text-xs text-muted-foreground"');
r('className="rounded-lg bg-cosmic-terracotta px-4 py-2 text-xs font-semibold text-cosmic-space disabled:opacity-50"','className="admin-action-btn rounded-lg bg-cosmic-terracotta px-4 py-2 text-xs font-semibold text-cosmic-space disabled:opacity-50"');
r('className="flex-1 rounded-lg border border-border py-2 text-xs text-muted-foreground"','className="admin-action-btn flex-1 rounded-lg border border-border py-2 text-xs text-muted-foreground"');
r('className="flex-1 rounded-lg bg-cosmic-gold py-2 text-xs font-semibold text-cosmic-space"','className="admin-action-btn flex-1 rounded-lg bg-cosmic-gold py-2 text-xs font-semibold text-cosmic-space"');
fs.writeFileSync(p,s); console.log('ok');
