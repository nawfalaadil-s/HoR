"use strict";
/**
 * Profile Page
 * @route /profile, /profile/:userId
 * Displays the current member's profile, stats, badges, and published creations.
 *
 * Premium implementation with purposeful transitions, distinctive visual hierarchy,
 * and robust state handling. Supabase-integrated queries marked where configuration
 * is required for full backend integration.
 */
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Profile;
var react_1 = require("react");
var react_router_dom_1 = require("react-router-dom");
var react_query_1 = require("@tanstack/react-query");
var AuthContext_1 = require("@/context/AuthContext");
var hooks_1 = require("@/hooks");
var utils_1 = require("@/utils/utils");
var GlassCard_1 = require("@/components/GlassCard");
var GlassButton_1 = require("@/components/GlassButton");
var sonner_1 = require("sonner");
var lucide_react_1 = require("lucide-react");
// ─── Reduce-motion hook ─────────────────────────────────────────────────────
var reduceMotion = (0, hooks_1.useReduceMotion)();
// ─── Animated counter ─────────────────────────────────────────────────────────
// ─── Stat Pill ─────────────────────────────────────────────────────────────────
// ─── Trending Topic ────────────────────────────────────────────────────────────
function TrendingTopic(_a) {
    var topic = _a.topic, posts = _a.posts, trend = _a.trend, onClick = _a.onClick;
    var _b = (0, react_1.useState)(false), isHovered = _b[0], setIsHovered = _b[1];
    var durationClass = reduceMotion ? "duration-0" : "duration-300";
    return (<button type="button" onClick={onClick} className={"w-full text-left flex items-center justify-between p-2 rounded-lg transition-all ".concat(durationClass, " cursor-pointer")} style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : 'transparent' }} onMouseEnter={function () { return setIsHovered(true); }} onMouseLeave={function () { return setIsHovered(false); }}>
      <div className="flex items-center gap-2">
        <lucide_react_1.TrendingUp size={12} className={"transition-all ".concat(durationClass, " ").concat(isHovered ? 'text-cosmic-gold rotate-12' : 'text-muted-foreground')}/>
        <div>
          <p className="font-orbitron text-xs font-semibold text-cosmic-text">#{topic}</p>
          <p className="text-muted-foreground text-[11px]">{posts} creations</p>
        </div>
      </div>
      <span className={"text-[11px] font-sans tabular-nums transition-all ".concat(durationClass, " ").concat(isHovered ? 'text-cosmic-gold' : 'text-muted-foreground')}>
          {trend}
        </span>
    </button>);
}
// ─── Activity Card ─────────────────────────────────────────────────────────────
function ActivityCard(_a) {
    var Icon = _a.icon, label = _a.label, value = _a.value, change = _a.change, color = _a.color, onClick = _a.onClick;
    var _b = (0, react_1.useState)(false), isHovered = _b[0], setIsHovered = _b[1];
    var reduceMotion = (0, hooks_1.useReduceMotion)();
    var durationClass = reduceMotion ? "duration-0" : "duration-300";
    return (<button type="button" onClick={onClick} className={"w-full text-left p-3 rounded-xl transition-all ".concat(durationClass, " cursor-pointer ").concat(reduceMotion ? '' : 'glass-morphism')} style={{ borderColor: isHovered ? "rgba(232, 220, 196, 0.3)" : 'rgba(232, 220, 196, 0.08)' }} onMouseEnter={function () { return setIsHovered(true); }} onMouseLeave={function () { return setIsHovered(false); }}>
      <div className="flex items-center justify-between mb-2">
        <Icon size={16} className={color}/>
        <span className={"text-[11px] font-sans tabular-nums ".concat(change.startsWith('+') ? 'text-green-400' : 'text-cosmic-terracotta')}>
          {change}
        </span>
      </div>
      <p className="font-orbitron text-xl font-bold text-cosmic-text">{value}</p>
      <p className="text-muted-foreground text-[11px] font-sans tabular-nums ">{label}</p>
    </button>);
}
// ─── Notification Item ─────────────────────────────────────────────────────────
function NotificationItem(_a) {
    var Icon = _a.icon, message = _a.message, time = _a.time, isRead = _a.isRead, onClick = _a.onClick;
    var _b = (0, react_1.useState)(false), isHovered = _b[0], setIsHovered = _b[1];
    var reduceMotion = (0, hooks_1.useReduceMotion)();
    var durationClass = reduceMotion ? "duration-0" : "duration-300";
    return (<div className={"flex items-start gap-3 p-3 rounded-xl transition-all ".concat(durationClass, " cursor-pointer ").concat(!isRead ? 'bg-cosmic-gold/5' : '')} style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : !isRead ? 'rgba(232, 220, 196, 0.03)' : 'transparent' }} onMouseEnter={function () { return setIsHovered(true); }} onMouseLeave={function () { return setIsHovered(false); }} onClick={onClick}>
      <div className={"w-8 h-8 rounded-full flex items-center justify-center ".concat(!isRead ? 'bg-cosmic-gold/20' : 'bg-card')}>
        <Icon size={14} className={!isRead ? 'text-cosmic-gold' : 'text-muted-foreground'}/>
      </div>
      <div className="flex-1">
        <p className={"text-xs ".concat(!isRead ? 'text-cosmic-text' : 'text-muted-foreground')}>{message}</p>
        <p className="text-muted-foreground text-[11px] font-sans tabular-nums mt-1">{time}</p>
      </div>
      {!isRead && <div className="w-2 h-2 rounded-full bg-cosmic-gold "/>}
    </div>);
}
// ─── Mini Creation ─────────────────────────────────────────────────────────────
function MiniCreation(_a) {
    var _this = this;
    var _b, _c, _d;
    var creation = _a.creation, index = _a.index, onAuthorClick = _a.onAuthorClick;
    var reduceMotion = (0, hooks_1.useReduceMotion)();
    var navigate = (0, react_router_dom_1.useNavigate)();
    var _e = (0, hooks_1.useLike)(creation.id), liked = _e.liked, toggleLike = _e.toggle;
    var shareCreation = (0, react_1.useCallback)(function () { return __awaiter(_this, void 0, void 0, function () {
        var url, _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    url = "".concat(window.location.origin, "/post/").concat(creation.id);
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 7, , 8]);
                    if (!navigator.share) return [3 /*break*/, 3];
                    return [4 /*yield*/, navigator.share({ title: "House of Ravana dispatch", text: creation.content.slice(0, 120), url: url })];
                case 2:
                    _b.sent();
                    return [3 /*break*/, 6];
                case 3:
                    if (!navigator.clipboard) return [3 /*break*/, 5];
                    return [4 /*yield*/, navigator.clipboard.writeText(url)];
                case 4:
                    _b.sent();
                    sonner_1.toast.success("Link copied to clipboard!");
                    return [3 /*break*/, 6];
                case 5:
                    sonner_1.toast.info(url);
                    _b.label = 6;
                case 6: return [3 /*break*/, 8];
                case 7:
                    _a = _b.sent();
                    sonner_1.toast.error("Unable to share right now.");
                    return [3 /*break*/, 8];
                case 8: return [2 /*return*/];
            }
        });
    }); }, [creation.content, creation.id]);
    return (<div className="pb-4 mb-4 border-b border-border transition-all duration-0" onMouseEnter={function () { return setIsHovered(true); }} onMouseLeave={function () { return setIsHovered(false); }}>
      {index === 0 && (<div className="inline-flex items-center gap-2 px-2 py-1 rounded-full glass-morphism mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold "/>
          <span className="font-sans tabular-nums text-[11px]  text-cosmic-gold ">Top Dispatch</span>
          <lucide_react_1.Star size={8} className="text-cosmic-gold"/>
        </div>)}
      <h3 onClick={function () { return navigate("/post/".concat(creation.id)); }} className={"font-orbitron font-bold text-cosmic-text mb-2 cursor-pointer transition-colors ".concat(isHovered ? 'text-cosmic-gold' : '', " ").concat(index === 0 ? 'text-lg' : 'text-base')}>
        {creation.content.slice(0, 80)}{creation.content.length > 80 ? "…" : ""}
      </h3>
      {index === 0 && creation.content.length > 80 && (<p className="text-muted-foreground text-xs italic mb-2">
          {creation.content.slice(80, 180)}{creation.content.length > 180 ? "…" : ""}
        </p>)}
      {creation.image_url && (<img src={creation.image_url} alt="" loading="lazy" className="mb-3 max-h-56 w-full rounded-xl object-cover border border-border"/>)}
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
        {((_b = creation.profiles) === null || _b === void 0 ? void 0 : _b.avatar_url) && (<img src={creation.profiles.avatar_url} alt="" loading="lazy" className="h-5 w-5 rounded-full object-cover"/>)}
        <span>By <button onClick={function () { return onAuthorClick(creation.user_id); }} className="underline hover:text-cosmic-gold transition-colors">
          {((_c = creation.profiles) === null || _c === void 0 ? void 0 : _c.display_name) || ((_d = creation.profiles) === null || _d === void 0 ? void 0 : _d.username)}
        </button></span>
        <span>·</span>
        <span>{(0, utils_1.formatRelativeTime)(creation.created_at)}</span>
        <span>·</span>
        <button onClick={function () { return toggleLike(); }} className={"flex items-center gap-1 hover:text-cosmic-terracotta transition-colors ".concat(liked ? "text-cosmic-terracotta" : "")}>
          <lucide_react_1.Heart size={10} className={liked ? "fill-current" : ""}/> {creation.likes_count}
        </button>
        <button onClick={function () { return navigate("/post/".concat(creation.id)); }} className="flex items-center gap-1 hover:text-cosmic-gold transition-colors" aria-label="View comments">
          <lucide_react_1.MessageSquare size={10}/> {creation.comments_count}
        </button>
        <button onClick={shareCreation} className="hover:text-cosmic-gold transition-colors" aria-label="Share creation">
          <lucide_react_1.Share2 size={10}/>
        </button>
      </div>
    </div>);
}
// ─── Navigation Item ───────────────────────────────────────────────────────────
function NavItem(_a) {
    var Icon = _a.icon, label = _a.label, active = _a.active, onClick = _a.onClick, badge = _a.badge;
    var _b = (0, react_1.useState)(false), isHovered = _b[0], setIsHovered = _b[1];
    var reduceMotion = (0, hooks_1.useReduceMotion)();
    var durationClass = reduceMotion ? "duration-0" : "duration-300";
    return (<button onClick={onClick} onMouseEnter={function () { return setIsHovered(true); }} onMouseLeave={function () { return setIsHovered(false); }} className={"\n        w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ".concat(durationClass, "\n        ").concat(active ? 'glass-card border-border text-cosmic-gold' : 'text-muted-foreground hover:text-cosmic-text', "\n        ").concat(isHovered ? 'translate-x-1' : '', "\n      ")}>
      <Icon size={18} className={active ? 'text-cosmic-gold' : ''}/>
      <span className="font-sans tabular-nums text-sm tracking-wide">{label}</span>
      {typeof badge === "number" && badge > 0 && (<span className="ml-auto text-[11px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta">
          {badge}
        </span>)}
      {isHovered && <lucide_react_1.ChevronRight size={14} className="ml-auto "/>}
    </button>);
}
// ─── Profile Follow Button ─────────────────────────────────────────────────────
function ProfileFollowButton(_a) {
    var isFollowing = _a.isFollowing, isLoading = _a.isLoading, onToggle = _a.onToggle, targetUserId = _a.targetUserId, currentUserId = _a.currentUserId;
    return (<GlassButton_1.GlassButton variant={isFollowing ? "secondary" : "gradient"} onClick={isFollowing || isLoading ? undefined : onToggle} disabled={isFollowing || isLoading} className={"w-full flex items-center justify-between gap-2 rounded-xl transition-all duration-".concat(reduceMotion ? '0s' : '300', " text-sm")} aria-label={isFollowing ? "Unfollow" : "Follow"}>
      <div className="flex items-center gap-2">
        {isFollowing ? (<UserCheck size={14} className="text-cosmic-terracotta"/>
            ,
                <span>Following</span>) : (<lucide_react_1.UserPlus size={14}/>, <span>Follow</span>)}
      </div>
      {isLoading && (<span className="text-[11px] font-sans tabular-nums text-cosmic-gold/60 animate-spin">Following...</span>)}
    </GlassButton_1.GlassButton>);
}
// ─── MAIN ──────────────────────────────────────────────────────────────────────
function Profile() {
    var _this = this;
    var currentProfile = (0, AuthContext_1.useAuth)().profile;
    var userId = (0, react_router_dom_1.useParams)().userId;
    var navigate = (0, react_router_dom_1.useNavigate)();
    var location = (0, react_router_dom_1.useLocation)();
    var qc = (0, react_query_1.useQueryClient)();
    var reduceMotion = (0, hooks_1.useReduceMotion)();
    // Feed state
    var _a = (0, hooks_1.useUserCreations)(userId || (currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id)), creations = _a.data, creationsLoading = _a.isLoading, refetch = _a.refetch;
    var activityStats = (0, hooks_1.useDashboardActivityStats)(currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id).data;
    var _b = useTrendingTopics().data, trendingTopics = _b === void 0 ? [] : _b;
    var _c = (0, hooks_1.useNotifications)(), _d = _c.data, notificationRows = _d === void 0 ? [] : _d, unreadCount = _c.unreadCount, markAllRead = _c.markAllRead;
    // Profile state
    var _e = (0, react_1.useState)(null), profileUser = _e[0], setProfileUser = _e[1];
    var _f = (0, react_1.useState)(true), profileLoading = _f[0], setProfileLoading = _f[1];
    var _g = (0, react_1.useState)(false), profileError = _g[0], setProfileError = _g[1];
    var _h = (0, react_1.useState)(false), isOwnProfile = _h[0], setIsOwnProfile = _h[1];
    var _j = (0, react_1.useState)(false), isFollowing = _j[0], setIsFollowing = _j[1];
    var _k = (0, react_1.useState)(false), isLoadingFollow = _k[0], setIsLoadingFollow = _k[1];
    var targetUserId = userId || (currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id);
    // Fetch profile data
    (0, react_1.useEffect)(function () {
        var fetchProfile = function () { return __awaiter(_this, void 0, void 0, function () {
            var _a, data, error, own, _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        if (!targetUserId) {
                            setProfileLoading(false);
                            return [2 /*return*/];
                        }
                        setProfileLoading(true);
                        setProfileError(false);
                        _c.label = 1;
                    case 1:
                        _c.trys.push([1, 3, 4, 5]);
                        return [4 /*yield*/, supabase
                                .from("profiles")
                                .select(PUBLIC_PROFILE_COLUMNS)
                                .eq("user_id", targetUserId)
                                .single()];
                    case 2:
                        _a = _c.sent(), data = _a.data, error = _a.error;
                        if (!error && data) {
                            own = targetUserId === (currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id);
                            setProfileUser(own && currentProfile ? __assign(__assign({}, data), currentProfile) : data);
                            setIsOwnProfile(own);
                        }
                        else {
                            setProfileUser(null);
                            setProfileError(true);
                        }
                        return [3 /*break*/, 5];
                    case 3:
                        _b = _c.sent();
                        setProfileUser(null);
                        setProfileError(true);
                        return [3 /*break*/, 5];
                    case 4:
                        setProfileLoading(false);
                        return [7 /*endfinally*/];
                    case 5: return [2 /*return*/];
                }
            });
        }); };
        fetchProfile();
    }, [targetUserId, currentProfile]);
    // Check follow status
    (0, react_1.useEffect)(function () {
        var checkFollowStatus = function () { return __awaiter(_this, void 0, void 0, function () {
            var _a, data, error;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        if (!(currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id) || !targetUserId || isOwnProfile)
                            return [2 /*return*/];
                        return [4 /*yield*/, supabase
                                .from("follows")
                                .select("follower_id")
                                .eq("follower_id", currentProfile.user_id)
                                .eq("following_id", targetUserId)
                                .maybeSingle()];
                    case 1:
                        _a = _b.sent(), data = _a.data, error = _a.error;
                        if (!error && data) {
                            setIsFollowing(true);
                        }
                        return [2 /*return*/];
                }
            });
        }); };
        checkFollowStatus();
    }, [currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id, targetUserId, isOwnProfile]);
    // Follow/unfollow handler
    var handleFollow = function () { return __awaiter(_this, void 0, void 0, function () {
        var error, error;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!(currentProfile === null || currentProfile === void 0 ? void 0 : currentProfile.user_id) || !targetUserId)
                        return [2 /*return*/];
                    setIsLoadingFollow(true);
                    if (!isFollowing) return [3 /*break*/, 2];
                    return [4 /*yield*/, supabase
                            .from("follows")
                            .delete()
                            .eq("follower_id", currentProfile.user_id)
                            .eq("following_id", targetUserId)];
                case 1:
                    error = (_a.sent()).error;
                    if (!error) {
                        setIsFollowing(false);
                    }
                    return [3 /*break*/, 4];
                case 2: return [4 /*yield*/, supabase
                        .from("follows")
                        .insert({ follower_id: currentProfile.user_id, following_id: targetUserId })];
                case 3:
                    error = (_a.sent()).error;
                    if (!error) {
                        setIsFollowing(true);
                    }
                    _a.label = 4;
                case 4:
                    setIsLoadingFollow(false);
                    refetch();
                    return [2 /*return*/];
            }
        });
    }); };
    // ─── Render profile header ──────────────────────────────────────────────────
    var renderProfileHeader = function () {
        if (!profileUser)
            return null;
        return (<header className="relative z-20 mx-6 mt-6">
        <GlassCard_1.GlassCard className="px-6 py-3" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 "/>
                <div className="relative w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                  <lucide_react_1.Sparkles size={18} className="text-cosmic-space"/>
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  {isOwnProfile ? "Your Space" : "".concat(profileUser.username)}
                </span>
                <p className="text-[11px] text-muted-foreground font-sans tabular-nums  flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold "/>
                  {isOwnProfile ? "Your Space" : "@".concat(profileUser.username)}
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold "/>
                </p>
              </div>
            </div>
            {isOwnProfile && (<GlassButton_1.GlassButton variant="secondary" onClick={function () { return navigate("/settings/profile"); }}>
                <lucide_react_1.Settings size={14}/> Edit Profile
              </GlassButton_1.GlassButton>)}
          </div>
        </GlassCard_1.GlassCard>
      </header>);
    };
    // ─── Render journey stats ───────────────────────────────────────────────────
    var renderJourneyStats = function () {
        var _a, _b, _c;
        if (!profileUser || !activityStats)
            return null;
        return (<div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 sm:gap-3 mb-6">
        <div onClick={function () { return navigate("/followers/".concat(profileUser.user_id)); }} className="cursor-pointer">
          <ActivityCard label="FOLLOWERS" value={((_a = profileUser.followers_count) === null || _a === void 0 ? void 0 : _a.toLocaleString()) || "0"} icon={lucide_react_1.Users} onClick={function () { return navigate("/followers/".concat(profileUser.user_id)); }}/>
        </div>
        <div>
          <ActivityCard label="CREATIONS" value={((_b = profileUser.posts_count) === null || _b === void 0 ? void 0 : _b.toLocaleString()) || "0"} icon={Hammer}/>
        </div>
        <div onClick={function () { return navigate("/following/".concat(profileUser.user_id)); }} className="cursor-pointer">
          <ActivityCard label="FOLLOWING" value={((_c = profileUser.following_count) === null || _c === void 0 ? void 0 : _c.toLocaleString()) || "0"} icon={lucide_react_1.Heart}/>
        </div>
      </div>);
    };
    // ─── Render profile cards row ──────────────────────────────────────────────
    var renderProfileCards = function () {
        if (!profileUser)
            return null;
        return (<div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-4 mb-6">
        <GlassCard_1.GlassCard className="p-0 overflow-hidden" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }} cinematic glow>
          <div className="grid md:grid-cols-[0.9fr_1.1fr]">
            <div className="relative min-h-56">
              <img src={profileMedia.community} alt="Community collaboration" className="absolute inset-0 h-full w-full object-cover hdr-enhanced"/>
              <div className="absolute inset-0 bg-cosmic-space/60"/>
              <div className="absolute bottom-4 left-4 right-4">
                <p className="font-sans tabular-nums text-[11px]   text-cosmic-gold">Community Highlights</p>
                <p className="font-orbitron text-lg text-cosmic-text mt-1">Trusted presence in high-signal circles</p>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Trophy size={16} className="text-cosmic-gold"/>
                <span className="font-orbitron text-sm text-cosmic-gold ">Achievement Vault</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {[{ label: "XP Earned", value: "".concat((profileUser.xp || 0).toLocaleString(), " XP"), icon: lucide_react_1.Star }, { label: "Level", value: "Level ".concat(profileUser.level || 1), icon: lucide_react_1.Zap }, { label: "Trust Layer", value: profileUser.is_verified ? "Verified" : "Standard", icon: Shield }, { label: "Login Streak", value: "".concat(profileUser.login_streak || 0, " days"), icon: lucide_react_1.Users }].map(function (_a) {
                var label = _a.label, value = _a.value, Icon = _a.icon;
                return (<div key={label} className="rounded-2xl border border-border bg-card p-3 transition-all hover:border-border">
                    <Icon size={15} className="text-cosmic-gold mb-2"/>
                    <p className="font-orbitron text-sm text-cosmic-text">{value}</p>
                    <p className="text-[11px] font-sans tabular-nums text-muted-foreground">{label}</p>
                  </div>);
            })}
              </div>
            </div>
          </div>
        </GlassCard_1.GlassCard>

        <GlassCard_1.GlassCard className="p-5" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }} glow>
          <div className="flex items-center gap-3 mb-4">
            <div className="h-11 w-11 rounded-2xl border border-border bg-cosmic-gold/10 flex items-center justify-center">
              <lucide_react_1.Sparkles size={20} className="text-cosmic-gold"/>
            </div>
            <div>
              <p className="font-orbitron text-base text-cosmic-text">Legacy & Sanctuary Actions</p>
              <p className="text-xs text-muted-foreground">Jump directly to your progression and tools</p>
            </div>
          </div>
          <div className="space-y-3">
            {[{ label: "Open Personal Legacy & Progression", to: "/journey" }, { label: "Customize Anonymous Avatar & Handle", to: "/settings/profile" }, { label: "Open Appearance & Widget Studio", to: "/theme" }].map(function (item) { return (<button key={item.to} type="button" onClick={function () { return navigate(item.to); }} className="w-full flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 hover:border-cosmic-gold/40 transition-colors text-left">
                <span className="text-xs text-cosmic-text/80">{item.label}</span>
                <lucide_react_1.ChevronRight size={14} className="text-cosmic-gold shrink-0"/>
              </button>); })}
          </div>
        </GlassCard_1.GlassCard>
        </GlassCard_1.GlassCard>);
    };
    div >
    ;
    ;
}
;
// ─── Render creations section ────────────────────────────────────────────────
var renderCreationsSection = function () {
    if (!profileUser)
        return null;
    return (<GlassCard_1.GlassCard className="p-6" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }} glow>
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <lucide_react_1.Sparkles size={12} className="text-cosmic-gold"/>
            <span className="font-orbitron text-xs text-cosmic-gold">
              {isOwnProfile ? "Your Creations" : "".concat(profileUser.username, "'s Creations")}
            </span>
          </div>
          <span className="text-muted-foreground text-[11px] font-sans tabular-nums">
            {(creations === null || creations === void 0 ? void 0 : creations.length) || 0} creations
          </span>
        </div>
        {creationsLoading ? (<div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
            <p className="text-muted-foreground text-xs italic">Loading creations...</p>
          </div>) : !creations || creations.length === 0 ? (<div className="text-center py-12">
            <lucide_react_1.Sparkles size={32} className="text-cosmic-gold/30 mx-auto mb-3"/>
            <p className="font-orbitron text-sm italic text-muted-foreground">
              {isOwnProfile ? "You haven't created anything yet" : "@".concat(profileUser.username, " hasn't created anything yet")}
            </p>
            {isOwnProfile && (<GlassButton_1.GlassButton variant="gradient" className="mt-4" onClick={function () { return navigate("/create"); }}>
                Create Your First Idea →
              </GlassButton_1.GlassButton>)}
          </div>) : (<div className="space-y-4">
            {creations === null || creations === void 0 ? void 0 : creations.map(function (creation, idx) { return (<MiniCreation key={creation.id} creation={creation} index={idx} onAuthorClick={function (userId) { return navigate("/profile/".concat(userId)); }}/>); })}
          </div>)}
      </GlassCard_1.GlassCard>);
};
// ─── Render profile empty state ──────────────────────────────────────────────
var renderEmptyState = function () {
    if (profileLoading) {
        return (<div className="min-h-screen cosmic-bg flex items-center justify-center">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin"/>
            </div>
            <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground text-xs font-sans tabular-nums whitespace-nowrap">
              Loading your cosmos...
            </p>
          </div>
        </div>);
    }
    if (profileError || !profileUser) {
        return (<div className="min-h-screen cosmic-bg flex items-center justify-center px-6">
          <GlassCard_1.GlassCard className="p-8 text-center max-w-md" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
            <lucide_react_1.Sparkles className="mx-auto mb-3 text-cosmic-gold"/>
            <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Profile Unavailable</h2>
            <p className="text-sm text-muted-foreground mb-5">
              This profile could not be loaded or does not exist.
            </p>
            <GlassButton_1.GlassButton variant="secondary" onClick={function () { return navigate("/home"); }} style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
              Back to Sanctuary
            </GlassButton_1.GlassButton>
          </GlassCard_1.GlassCard>
        </div>);
    }
    return null;
};
// ─── Render contact/connect section (own profile only) ───────────────────────
var renderContactSection = function () {
    if (!isOwnProfile || !profileUser)
        return null;
    return (<div className="mt-4">
        <GlassCard_1.GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
            <lucide_react_1.Mail size={12} className="text-cosmic-gold"/>
            <span className="font-sans text-[11px]  text-cosmic-gold ">Connect</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <GlassButton_1.GlassButton variant="secondary" onClick={function () { return navigate("/settings/profile"); }}>
              <Edit3 size={12}/> Edit Profile
            </GlassButton_1.GlassButton>
            <GlassButton_1.GlassButton variant="secondary" onClick={function () { return navigate("/security"); }}>
              <Shield size={12}/> Privacy & Security
            </GlassButton_1.GlassButton>
            <GlassButton_1.GlassButton variant="secondary" onClick={function () { return navigate("/theme"); }}>
              <Globe size={12}/> Theme Settings
            </GlassButton_1.GlassButton>
          </div>
        </GlassCard_1.GlassCard>
      </div>);
};
// ─── Render footer ───────────────────────────────────────────────────────────
var renderFooter = function () { return (<footer className="relative z-10 border-t border-border py-5 px-6 mt-8" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
      <div className="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-4">
        <span className="font-sans tabular-nums text-[11px]  text-muted-foreground  flex items-center gap-2">
          <span className="w-1 h-1 rounded-full bg-cosmic-gold "/> Profile · Creations · Connections <span className="w-1 h-1 rounded-full bg-cosmic-gold "/></span>
        <span className="font-sans tabular-nums text-[11px] text-muted-foreground">
          {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </div>
    </footer>); };
// ─── Render page ────────────────────────────────────────────────────────────
if (profileLoading) {
    return (<div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin"/>
          </div>
          <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground text-xs font-sans tabular-nums whitespace-nowrap">
            Loading your cosmos...
          </p>
        </div>
      </div>);
}
if (profileError || !profileUser) {
    return (<div className="min-h-screen cosmic-bg flex items-center justify-center px-6" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
        <GlassCard_1.GlassCard className="p-8 text-center max-w-md" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <lucide_react_1.Sparkles className="mx-auto mb-3 text-cosmic-gold"/>
          <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Profile Unavailable</h2>
          <p className="text-sm text-muted-foreground mb-5">
            This profile could not be loaded or does not exist.
          </p>
          <GlassButton_1.GlassButton variant="secondary" onClick={function () { return navigate("/home"); }} style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
            Back to Sanctuary
          </GlassButton_1.GlassButton>
        </GlassCard_1.GlassCard>
      </div>);
}
return (<div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundElements_1.BackgroundStars />
      <BackgroundElements_1.FloatingOrbs />

      {/* Profile Header */}
      {renderProfileHeader()}

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {/* Journey Stats */}
        {renderJourneyStats()}

        {/* Profile Cards */}
        {renderProfileCards()}

        {/* Creations Section */}
        {renderCreationsSection()}

        {/* Contact / Connect Section (own profile only) */}
        {renderContactSection()}
      </div>

      {/* Glass Footer */}
      {renderFooter()}
    </div>);
