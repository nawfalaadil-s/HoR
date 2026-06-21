import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Users, Crown, Shield, BookOpen, Calendar, Image, Mic,
  Target, MessageCircle, ChevronLeft, MoreHorizontal,
  Zap, Star, Activity, Clock, UserPlus, Flag, Settings,
  Plus, FileText, Play, ThumbsUp, MessageSquare,
  TrendingUp, Award, Bell, CheckCircle, XCircle, AlertCircle,
  Volume2, Eye, Search, Bookmark, Music, Code, Palette,
  Camera, Link, ExternalLink, Lock, Sparkles, Heart,
  PlusCircle, Filter, List, Grid3X3, ChevronRight,
  Home, Hash, Globe, MoveRight
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Types ─────────────────────────────────────────────────────────────────────
type Section = "hall" | "council" | "projects" | "events" | "library" | "voice" | "gallery" | "missions" | "about";

interface Member {
  id: string; name: string; role: string; title: string; avatar: string;
  status: "online" | "away" | "idle"; level: number; contributions: number;
}

interface Project {
  id: string; title: string; description: string; status: string;
  lead: string; contributors: number; progress: number; tags: string[];
}

interface Event {
  id: string; title: string; description: string; type: string;
  date: string; time: string; participants: number; maxParticipants: number;
}

interface LibraryItem {
  id: string; title: string; category: string; author: string;
  views: number; helpful: number; pinned: boolean;
}

interface VoiceRoom {
  id: string; name: string; topic: string; listeners: number;
  maxCapacity: number; host: string; isLive: boolean;
}

interface GalleryItem {
  id: string; title: string; creator: string; type: string;
  likes: number; comments: number; featured: boolean;
}

interface Mission {
  id: string; title: string; description: string; difficulty: string;
  xp: number; progress: number; maxProgress: number; status: string;
  contributors: string[];
}

interface Announcement {
  id: string; title: string; content: string; author: string;
  authorRole: string; pinned: boolean; date: string;
}

// ─── Sample Guild Data ─────────────────────────────────────────────────────────
const GUILD_DATA = {
  id: "g1", name: "Creative Collective", slug: "creative-collective",
  icon: "🎨", color: "from-violet-500 to-fuchsia-500",
  colorBg: "from-violet-500/20 to-fuchsia-500/20",
  description: "A sanctuary for artists, writers, and creators to collaborate and inspire.",
  longDescription: "We believe creativity flourishes in community. Whether you paint, write, compose, or design — you belong here. Our guild provides a supportive space to share your work, get feedback, find collaborators, and grow together. Founded in January 2025, we've grown to become one of the most active creative communities in the kingdom.",
  memberCount: 234, maxMembers: 500, level: 12, reputation: 980,
  totalXP: 45200, weeklyActive: 189, activityLevel: "very_high" as const,
  founded: "January 2025", isPublic: true, joinRequirements: "Share one of your creations",
  leader: { name: "Alex Chen", title: "Guild Master", avatar: "", level: 28 },
  tags: ["art", "writing", "design", "music", "collaboration", "photography"],
  
  announcements: [
    { id: "a1", title: "🎉 Summer Creative Festival", content: "Two weeks of collaborative creation, workshops, and contests! Starting June 24th. Form your teams now!", author: "Alex Chen", authorRole: "Guild Master", pinned: true, date: "2026-06-20" },
    { id: "a2", title: "📢 Weekly Workshop Schedule", content: "Mondays: Watercolor, Wednesdays: Poetry, Fridays: Digital Art. All times 7 PM UTC.", author: "Elara Vance", authorRole: "Art Director", pinned: false, date: "2026-06-18" },
  ],

  members: [
    { id: "m1", name: "Alex Chen", role: "Leader", title: "Guild Master", avatar: "", status: "online" as const, level: 28, contributions: 1450 },
    { id: "m2", name: "Elara Vance", role: "Council", title: "Art Director", avatar: "", status: "online" as const, level: 22, contributions: 980 },
    { id: "m3", name: "Marcus Wright", role: "Council", title: "Writing Lead", avatar: "", status: "online" as const, level: 19, contributions: 760 },
    { id: "m4", name: "Lyra Sun", role: "Elder", title: "Music Mentor", avatar: "", status: "away" as const, level: 16, contributions: 540 },
    { id: "m5", name: "Zara Khan", role: "Elder", title: "Design Coach", avatar: "", status: "online" as const, level: 17, contributions: 620 },
    { id: "m6", name: "Kai Zen", role: "Member", title: "", avatar: "", status: "idle" as const, level: 9, contributions: 210 },
    { id: "m7", name: "Nova Blake", role: "Member", title: "", avatar: "", status: "away" as const, level: 7, contributions: 150 },
    { id: "m8", name: "PixelArt", role: "Initiate", title: "", avatar: "", status: "online" as const, level: 3, contributions: 45 },
  ],

  projects: [
    { id: "p1", title: "Community Mural Project", description: "Collaborative digital mural featuring contributions from all members. Final piece will be displayed in the guild hall.", status: "active", lead: "Elara Vance", contributors: 23, progress: 67, tags: ["art", "collaboration"] },
    { id: "p2", title: "Creative Writing Anthology", description: "Compiling a collection of short stories and poems from guild members. Seeking editors and illustrators.", status: "active", lead: "Marcus Wright", contributors: 15, progress: 42, tags: ["writing", "publishing"] },
    { id: "p3", title: "Music Collaboration EP", description: "Producing a 5-track EP with contributions from our music makers. Remote collaboration welcome.", status: "planning", lead: "Lyra Sun", contributors: 8, progress: 15, tags: ["music", "production"] },
    { id: "p4", title: "Guild Website Redesign", description: "Redesigning our guild portal with a new member showcase and project gallery.", status: "review", lead: "Zara Khan", contributors: 6, progress: 90, tags: ["design", "web"] },
  ],

  events: [
    { id: "e1", title: "Summer Creative Festival Kickoff", description: "Opening ceremony with guest artists, team formations, and first challenge reveal.", type: "celebration", date: "2026-06-24", time: "18:00 UTC", participants: 89, maxParticipants: 200 },
    { id: "e2", title: "Watercolor Workshop: Skies", description: "Learn watercolor techniques for painting skies and clouds. All skill levels welcome.", type: "workshop", date: "2026-06-26", time: "19:00 UTC", participants: 34, maxParticipants: 50 },
    { id: "e3", title: "Weekly Critique Circle", description: "Share your work-in-progress and get constructive feedback from fellow creators.", type: "social", date: "2026-06-28", time: "17:00 UTC", participants: 22, maxParticipants: 30 },
    { id: "e4", title: "Flash Fiction Challenge", description: "Write a 500-word story based on a surprise prompt. Winners featured in our anthology.", type: "competition", date: "2026-07-01", time: "All day", participants: 56, maxParticipants: 100 },
  ],

  library: [
    { id: "l1", title: "Getting Started with Digital Art", category: "guide", author: "Zara Khan", views: 342, helpful: 28, pinned: true },
    { id: "l2", title: "Creative Writing Prompts Collection", category: "resource", author: "Marcus Wright", views: 256, helpful: 19, pinned: true },
    { id: "l3", title: "Watercolor Techniques for Beginners", category: "tutorial", author: "Elara Vance", views: 189, helpful: 15, pinned: false },
    { id: "l4", title: "Music Production: Home Studio Setup", category: "guide", author: "Lyra Sun", views: 145, helpful: 12, pinned: false },
    { id: "l5", title: "Frequently Asked Questions", category: "faq", author: "Alex Chen", views: 567, helpful: 45, pinned: true },
  ],

  voiceRooms: [
    { id: "v1", name: "Creative Lounge", topic: "General creative discussion", listeners: 12, maxCapacity: 50, host: "Alex Chen", isLive: true },
    { id: "v2", name: "Drawing Together", topic: "Silent co-working & drawing", listeners: 8, maxCapacity: 30, host: "Elara Vance", isLive: true },
    { id: "v3", name: "Writing Sprint", topic: "25 min write / 5 min break", listeners: 5, maxCapacity: 20, host: "Marcus Wright", isLive: false },
    { id: "v4", name: "Music Jam Room", topic: "Live music collaboration", listeners: 3, maxCapacity: 15, host: "Lyra Sun", isLive: false },
  ],

  gallery: [
    { id: "gl1", title: "Cosmic Dreams", creator: "Alex Chen", type: "artwork", likes: 45, comments: 12, featured: true },
    { id: "gl2", title: "Whispers of the Forest", creator: "Elara Vance", type: "artwork", likes: 38, comments: 9, featured: true },
    { id: "gl3", title: "The Last Lighthouse", creator: "Marcus Wright", type: "writing", likes: 29, comments: 15, featured: false },
    { id: "gl4", title: "Sunrise Sonata", creator: "Lyra Sun", type: "music", likes: 42, comments: 7, featured: false },
    { id: "gl5", title: "Minimalist Brand Kit", creator: "Zara Khan", type: "design", likes: 33, comments: 11, featured: false },
  ],

  missions: [
    { id: "ms1", title: "Create Something New", description: "Create and share an original piece of art, writing, or music", difficulty: "common", xp: 100, progress: 45, maxProgress: 80, status: "active", contributors: ["Alex Chen", "Elara Vance", "Marcus Wright"] },
    { id: "ms2", title: "Feedback Chain", description: "Give constructive feedback to 5 different members' creations", difficulty: "common", xp: 150, progress: 234, maxProgress: 400, status: "active", contributors: ["Lyra Sun", "Zara Khan"] },
    { id: "ms3", title: "Collaboration Challenge", description: "Co-create a piece with at least 2 other guild members", difficulty: "rare", xp: 300, progress: 8, maxProgress: 25, status: "active", contributors: ["Nova Blake"] },
    { id: "ms4", title: "Guild Resource Collection", description: "Add a helpful resource to the guild library", difficulty: "rare", xp: 250, progress: 12, maxProgress: 20, status: "active", contributors: ["Kai Zen"] },
  ],
};

// ─── Tab Navigation ────────────────────────────────────────────────────────────
const SECTIONS: { id: Section; label: string; icon: LucideIcon }[] = [
  { id: "hall", label: "Guild Hall", icon: Home },
  { id: "council", label: "Council", icon: Crown },
  { id: "projects", label: "Projects", icon: TrendingUp },
  { id: "events", label: "Events", icon: Calendar },
  { id: "library", label: "Library", icon: BookOpen },
  { id: "voice", label: "Voice", icon: Mic },
  { id: "gallery", label: "Gallery", icon: Image },
  { id: "missions", label: "Missions", icon: Target },
  { id: "about", label: "About", icon: Shield },
];

// ─── Section: Guild Hall (Home) ─────────────────────────────────────────────────
function GuildHallSection({ data }: { data: typeof GUILD_DATA }) {
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative rounded-2xl bg-gradient-to-br ${data.colorBg} border border-cosmic-gold/20 p-6 overflow-hidden`}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space/50 to-transparent" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">{data.icon}</span>
            <div>
              <h2 className="text-xl font-orbitron font-bold text-cosmic-text">Welcome to {data.name}</h2>
              <p className="text-xs text-cosmic-text/50">Home of creativity and collaboration</p>
            </div>
          </div>
          <p className="text-sm text-cosmic-text/70 max-w-2xl">{data.longDescription}</p>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Members", value: data.memberCount, sub: `/${data.maxMembers}`, icon: Users, color: "text-blue-400" },
          { label: "Online Now", value: data.members.filter(m => m.status === "online").length, sub: "active", icon: Activity, color: "text-green-400" },
          { label: "Guild Level", value: data.level, sub: `${data.totalXP.toLocaleString()} XP`, icon: Zap, color: "text-cosmic-gold" },
          { label: "Weekly Active", value: data.weeklyActive, sub: `${Math.round(data.weeklyActive / data.memberCount * 100)}%`, icon: TrendingUp, color: "text-purple-400" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <stat.icon size={16} className={stat.color} />
              <span className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">{stat.label}</span>
            </div>
            <div className="text-2xl font-orbitron font-bold text-cosmic-text">{stat.value}</div>
            <div className="text-xs text-cosmic-text/40">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Announcements */}
      <div>
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-3 flex items-center gap-2">
          <Bell size={14} className="text-cosmic-gold" />
          ANNOUNCEMENTS
        </h3>
        <div className="space-y-3">
          {data.announcements.map((ann, i) => (
            <motion.div
              key={ann.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`rounded-xl p-4 ${ann.pinned ? 'bg-cosmic-gold/10 border border-cosmic-gold/20' : 'bg-cosmic-space/20 border border-cosmic-gold/10'}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {ann.pinned && <Star size={14} className="text-cosmic-gold" />}
                  <h4 className="text-sm font-semibold text-cosmic-text">{ann.title}</h4>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-cosmic-text/40">
                  <span>{ann.author}</span>
                  <span>·</span>
                  <span>{ann.authorRole}</span>
                </div>
              </div>
              <p className="text-xs text-cosmic-text/60">{ann.content}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Activity Feed */}
      <div>
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-3 flex items-center gap-2">
          <Activity size={14} className="text-green-400" />
          RECENT ACTIVITY
        </h3>
        <div className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4">
          <div className="space-y-3">
            {[
              { user: "Zara Khan", action: "added a new design resource to the library", time: "12m ago", color: "text-blue-400" },
              { user: "Marcus Wright", action: "completed Chapter 4 of the anthology", time: "34m ago", color: "text-green-400" },
              { user: "PixelArt", action: "joined the guild", time: "1h ago", color: "text-cosmic-gold" },
              { user: "Lyra Sun", action: "started a Music Jam session in Voice Room", time: "2h ago", color: "text-purple-400" },
            ].map((act, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${act.color}`} />
                <p className="text-xs text-cosmic-text/70 flex-1">
                  <span className="font-semibold text-cosmic-text">{act.user}</span> {act.action}
                </p>
                <span className="text-[10px] text-cosmic-text/30">{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Section: Council ──────────────────────────────────────────────────────────
function CouncilSection({ data }: { data: typeof GUILD_DATA }) {
  const roleOrder = ["Leader", "Council", "Elder", "Member", "Initiate"];
  const sorted = [...data.members].sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role));
  const statusColors = { online: "bg-green-400", away: "bg-yellow-400", idle: "bg-gray-400" };

  return (
    <div className="space-y-4">
      <p className="text-xs text-cosmic-text/50 mb-2">{data.memberCount} members · {data.members.filter(m => m.status === "online").length} online</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sorted.map((member, i) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all"
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 flex items-center justify-center text-sm text-cosmic-text">
                {member.name.charAt(0)}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-cosmic-space ${statusColors[member.status]}`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-cosmic-text truncate">{member.name}</h4>
                {member.role === "Leader" && <Crown size={12} className="text-cosmic-gold shrink-0" />}
              </div>
              <div className="flex items-center gap-2 text-xs text-cosmic-text/50">
                <span>{member.role}</span>
                {member.title && <><span>·</span><span>{member.title}</span></>}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-orbitron text-cosmic-gold">Lv.{member.level}</div>
              <div className="text-[10px] text-cosmic-text/40">{member.contributions} pts</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Section: Projects ─────────────────────────────────────────────────────────
function ProjectsSection({ data }: { data: typeof GUILD_DATA }) {
  const statusColors: Record<string, string> = { active: "border-blue-400/30 bg-blue-400/10 text-blue-300", planning: "border-yellow-400/30 bg-yellow-400/10 text-yellow-300", review: "border-purple-400/30 bg-purple-400/10 text-purple-300" };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/50">{data.projects.length} active projects</p>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs hover:bg-violet-500/20 transition-all">
          <Plus size={14} /> New Project
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.projects.map((proj, i) => (
          <motion.div
            key={proj.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4 hover:border-cosmic-gold/30 transition-all"
          >
            <div className="flex items-start justify-between mb-2">
              <h4 className="text-sm font-semibold text-cosmic-text">{proj.title}</h4>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-orbitron ${statusColors[proj.status] || "border-gray-500/30 text-gray-400"}`}>
                {proj.status}
              </span>
            </div>
            <p className="text-xs text-cosmic-text/60 mb-3 line-clamp-2">{proj.description}</p>
            <div className="flex items-center justify-between text-xs text-cosmic-text/50 mb-3">
              <span>Lead: {proj.lead}</span>
              <span>{proj.contributors} contributors</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-cosmic-text/40">
                <span>Progress</span>
                <span>{proj.progress}%</span>
              </div>
              <div className="h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${proj.progress}%` }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                  className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-full"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {proj.tags.map(tag => (
                <span key={tag} className="px-1.5 py-0.5 rounded bg-cosmic-space/20 text-[10px] text-cosmic-text/40">#{tag}</span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Section: Events ───────────────────────────────────────────────────────────
function EventsSection({ data }: { data: typeof GUILD_DATA }) {
  const typeIcons: Record<string, LucideIcon> = { celebration: Sparkles, workshop: FileText, social: MessageCircle, competition: Award, meeting: Calendar, other: Calendar };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/50">{data.events.length} upcoming events</p>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs hover:bg-violet-500/20 transition-all">
          <Plus size={14} /> New Event
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.events.map((ev, i) => {
          const Icon = typeIcons[ev.type] || Calendar;
          return (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4 hover:border-cosmic-gold/30 transition-all"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border border-violet-500/30 flex items-center justify-center shrink-0">
                  <Icon size={18} className="text-violet-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">{ev.title}</h4>
                  <p className="text-xs text-cosmic-text/60 mb-2 line-clamp-1">{ev.description}</p>
                  <div className="flex items-center gap-3 text-[10px] text-cosmic-text/50">
                    <span className="flex items-center gap-1"><Calendar size={10} />{ev.date}</span>
                    <span className="flex items-center gap-1"><Clock size={10} />{ev.time}</span>
                    <span className="flex items-center gap-1"><Users size={10} />{ev.participants}/{ev.maxParticipants}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Section: Library ──────────────────────────────────────────────────────────
function LibrarySection({ data }: { data: typeof GUILD_DATA }) {
  const categoryIcons: Record<string, LucideIcon> = { guide: BookOpen, tutorial: Play, resource: FileText, template: FileText, faq: MessageCircle, archive: Bookmark };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/50">{data.library.length} resources</p>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs hover:bg-violet-500/20 transition-all">
          <Plus size={14} /> Add Resource
        </button>
      </div>
      <div className="space-y-2">
        {data.library.map((item, i) => {
          const Icon = categoryIcons[item.category] || FileText;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`flex items-center gap-3 p-3 rounded-xl ${item.pinned ? 'bg-cosmic-gold/10 border border-cosmic-gold/20' : 'bg-cosmic-space/20 border border-cosmic-gold/10'} hover:border-cosmic-gold/30 transition-all cursor-pointer`}
            >
              <div className="w-8 h-8 rounded-lg bg-cosmic-space/30 flex items-center justify-center shrink-0">
                <Icon size={16} className="text-cosmic-gold" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-cosmic-text truncate">{item.title}</h4>
                  {item.pinned && <Star size={10} className="text-cosmic-gold shrink-0" />}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-cosmic-text/40">
                  <span className="capitalize">{item.category}</span>
                  <span>·</span>
                  <span>{item.author}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-cosmic-text/40">
                <span className="flex items-center gap-1"><Eye size={10} />{item.views}</span>
                <span className="flex items-center gap-1"><ThumbsUp size={10} />{item.helpful}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Section: Voice Rooms ──────────────────────────────────────────────────────
function VoiceSection({ data }: { data: typeof GUILD_DATA }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-cosmic-text/50">{data.voiceRooms.reduce((a, r) => a + r.listeners, 0)} listeners across {data.voiceRooms.length} rooms</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {data.voiceRooms.map((room, i) => (
          <motion.div
            key={room.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4 hover:border-cosmic-gold/30 transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${room.isLive ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
                <h4 className="text-sm font-semibold text-cosmic-text">{room.name}</h4>
              </div>
              <span className="text-xs text-cosmic-text/40 flex items-center gap-1">
                <Volume2 size={12} />
                {room.listeners}/{room.maxCapacity}
              </span>
            </div>
            <p className="text-xs text-cosmic-text/60 mb-2">{room.topic}</p>
            <div className="flex items-center justify-between text-[10px] text-cosmic-text/40">
              <span>Hosted by {room.host}</span>
              {room.isLive && <span className="text-green-400">Live</span>}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Section: Gallery ──────────────────────────────────────────────────────────
function GallerySection({ data }: { data: typeof GUILD_DATA }) {
  const typeIcons: Record<string, LucideIcon> = { artwork: Palette, writing: FileText, music: Music, code: Code, design: Palette, other: Image };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/50">{data.gallery.length} creations</p>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs hover:bg-violet-500/20 transition-all">
          <Plus size={14} /> Submit Creation
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {data.gallery.map((item, i) => {
          const Icon = typeIcons[item.type] || Image;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="relative rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4 hover:border-cosmic-gold/30 transition-all cursor-pointer group"
            >
              {item.featured && (
                <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-cosmic-gold/20 text-[8px] font-orbitron text-cosmic-gold">FEATURED</div>
              )}
              <div className="w-full h-24 rounded-lg bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 border border-violet-500/20 flex items-center justify-center mb-3">
                <Icon size={28} className="text-violet-300/50 group-hover:text-violet-300 transition-colors" />
              </div>
              <h4 className="text-sm font-semibold text-cosmic-text mb-1">{item.title}</h4>
              <div className="flex items-center justify-between text-[10px] text-cosmic-text/40">
                <span>{item.creator}</span>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1"><Heart size={10} />{item.likes}</span>
                  <span className="flex items-center gap-1"><MessageSquare size={10} />{item.comments}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Section: Weekly Missions ──────────────────────────────────────────────────
function MissionsSection({ data }: { data: typeof GUILD_DATA }) {
  const diffColors: Record<string, string> = { common: "from-gray-400 to-gray-300", rare: "from-blue-400 to-cyan-400", epic: "from-purple-400 to-fuchsia-400", legendary: "from-amber-400 to-orange-400" };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/50">Week of June 21, 2026</p>
        <span className="text-xs text-cosmic-gold font-orbitron">
          {data.missions.filter(m => m.status === "active").length} active
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.missions.map((mission, i) => (
          <motion.div
            key={mission.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4"
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <Target size={16} className={`bg-gradient-to-r ${diffColors[mission.difficulty]} bg-clip-text text-transparent`} />
                <h4 className="text-sm font-semibold text-cosmic-text">{mission.title}</h4>
              </div>
              <div className={`px-2 py-0.5 rounded-full text-[10px] font-orbitron bg-gradient-to-r ${diffColors[mission.difficulty]} text-cosmic-space`}>
                {mission.difficulty}
              </div>
            </div>
            <p className="text-xs text-cosmic-text/60 mb-3">{mission.description}</p>
            <div className="flex items-center justify-between text-xs text-cosmic-text/50 mb-2">
              <span className="flex items-center gap-1"><Zap size={12} className="text-cosmic-gold" /> {mission.xp} XP</span>
              <span>{mission.contributors.length} contributors</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-cosmic-text/40">
                <span>Progress</span>
                <span>{mission.progress}/{mission.maxProgress}</span>
              </div>
              <div className="h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(mission.progress / mission.maxProgress) * 100}%` }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                  className={`h-full rounded-full bg-gradient-to-r ${diffColors[mission.difficulty]}`}
                />
              </div>
            </div>
            {mission.contributors.length > 0 && (
              <div className="flex items-center gap-1.5 mt-3">
                {mission.contributors.slice(0, 5).map((name) => (
                  <div key={name} className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 flex items-center justify-center text-[8px] text-cosmic-text border border-cosmic-gold/20">
                    {name.charAt(0)}
                  </div>
                ))}
                {mission.contributors.length > 5 && (
                  <span className="text-[10px] text-cosmic-text/40">+{mission.contributors.length - 5}</span>
                )}
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Section: About ────────────────────────────────────────────────────────────
function AboutSection({ data }: { data: typeof GUILD_DATA }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-6">
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-4">About {data.name}</h3>
        <p className="text-sm text-cosmic-text/70 leading-relaxed mb-4">{data.longDescription}</p>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
          {[
            { label: "Founded", value: data.founded },
            { label: "Leader", value: data.leader.name },
            { label: "Member Cap", value: `${data.memberCount}/${data.maxMembers}` },
            { label: "Level", value: data.level.toString() },
            { label: "Reputation", value: data.reputation.toString() },
            { label: "Total XP", value: data.totalXP.toLocaleString() },
          ].map((stat) => (
            <div key={stat.label} className="p-3 rounded-lg bg-cosmic-space/20 border border-cosmic-gold/10">
              <div className="text-[10px] text-cosmic-text/40 uppercase tracking-wider">{stat.label}</div>
              <div className="text-sm font-orbitron font-bold text-cosmic-text mt-1">{stat.value}</div>
            </div>
          ))}
        </div>

        <div>
          <h4 className="text-xs font-orbitron font-bold text-cosmic-text mb-2 uppercase tracking-wider">Tags</h4>
          <div className="flex flex-wrap gap-2">
            {data.tags.map(tag => (
              <span key={tag} className="px-2.5 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/10 text-xs text-cosmic-text/60">#{tag}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Join Card */}
      <div className="rounded-xl bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 border border-violet-500/30 p-6 text-center">
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">Join the Collective</h3>
        <p className="text-sm text-cosmic-text/60 mb-4">{data.joinRequirements}</p>
        <button className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-sm font-orbitron hover:opacity-90 transition-all">
          Request to Join
        </button>
      </div>
    </div>
  );
}

// ─── Main Guild Detail Page ─────────────────────────────────────────────────────
export default function GuildDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<Section>("hall");

  const data = GUILD_DATA; // In production, fetch by slug

  const sectionComponents: Record<Section, React.ReactNode> = {
    hall: <GuildHallSection data={data} />,
    council: <CouncilSection data={data} />,
    projects: <ProjectsSection data={data} />,
    events: <EventsSection data={data} />,
    library: <LibrarySection data={data} />,
    voice: <VoiceSection data={data} />,
    gallery: <GallerySection data={data} />,
    missions: <MissionsSection data={data} />,
    about: <AboutSection data={data} />,
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-900/10 via-cosmic-space to-fuchsia-900/10" />
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-0.5 h-0.5 rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400"
              initial={{ x: Math.random() * 100 + "%", y: Math.random() * 100 + "%" }}
              animate={{ opacity: [0, 0.4, 0], scale: [0, 2, 0] }}
              transition={{ duration: 5 + Math.random() * 3, repeat: Infinity, delay: Math.random() * 2 }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-6">
          {/* Back Button */}
          <motion.button
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => navigate("/guilds")}
            className="flex items-center gap-1.5 text-xs text-cosmic-text/50 hover:text-cosmic-gold mb-4 transition-colors"
          >
            <ChevronLeft size={14} /> Back to Guilds
          </motion.button>

          {/* Guild Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden mb-6"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${data.colorBg}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-transparent to-transparent" />
            
            <div className="relative p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br ${data.color} flex items-center justify-center text-3xl md:text-4xl shadow-2xl`}>
                    {data.icon}
                  </div>
                  <div>
                    <h1 className="text-2xl md:text-3xl font-orbitron font-bold text-cosmic-text">{data.name}</h1>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1 text-xs text-cosmic-text/60">
                        <Users size={14} /> {data.memberCount} members
                      </span>
                      <span className="flex items-center gap-1 text-xs text-cosmic-gold">
                        <Zap size={14} /> Lv.{data.level}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-green-400">
                        <Activity size={14} /> {data.weeklyActive} active
                      </span>
                    </div>
                  </div>
                </div>

                <div className="md:ml-auto flex items-center gap-2">
                  <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-xs font-orbitron hover:opacity-90 transition-all">
                    {data.isPublic ? "Join Guild" : "Request Access"}
                  </button>
                  <button className="p-2 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30 transition-all">
                    <Bell size={16} />
                  </button>
                  <button className="p-2 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30 transition-all">
                    <MoreHorizontal size={16} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Navigation Tabs */}
          <div className="mb-6 overflow-x-auto">
            <div className="flex gap-1 min-w-max p-1 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const isActive = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-orbitron whitespace-nowrap transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 border border-violet-500/30 text-cosmic-text"
                        : "text-cosmic-text/50 hover:text-cosmic-text hover:bg-cosmic-space/20"
                    }`}
                  >
                    <Icon size={14} />
                    {section.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {sectionComponents[activeSection]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionWrapper>
  );
}