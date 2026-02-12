import { motion } from "framer-motion";
import {
  Clock,
  Users,
  Mail,
  Zap,
  TrendingUp,
  Plus,
  ArrowRight,
  BookOpen,
  Trophy,
  Target,
  Sparkles,
  MessageSquare,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { reportService, WeeklyReport } from "@/services/reportService";
import { invitationService } from "@/services/invitationService";
import { studyRoomService } from "@/services/studyRoomService";
import { Skeleton } from "@/components/ui/skeleton";


const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const CircularProgress = ({ value, max, label, sublabel }: { value: number; max: number; label: string; sublabel: string }) => {
  const percentage = (value / max) * 100;
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-28">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
          <motion.circle
            cx="50" cy="50" r="45" fill="none"
            stroke="url(#gradient)" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 0.5 }}
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(263, 70%, 58%)" />
              <stop offset="100%" stopColor="hsl(330, 81%, 60%)" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-display font-bold text-foreground">{value}</span>
          <span className="text-[10px] text-muted-foreground">{sublabel}</span>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-foreground">{label}</p>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, trend, color }: { icon: any; label: string; value: string; trend?: string; color: string }) => (
  <motion.div variants={item} className="glass-hover rounded-xl p-4">
    <div className="flex items-start justify-between">
      <div className={`p-2.5 rounded-lg ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      {trend && (
        <span className="text-xs text-success flex items-center gap-1">
          <TrendingUp className="w-3 h-3" /> {trend}
        </span>
      )}
    </div>
    <p className="mt-3 text-2xl font-display font-bold text-foreground">{value}</p>
    <p className="text-sm text-muted-foreground">{label}</p>
  </motion.div>
);

const DashboardSkeleton = () => (
  <div className="space-y-6">
    <Skeleton className="h-10 w-72" />
    <Skeleton className="h-48 w-full rounded-2xl" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
    </div>
    <div className="grid md:grid-cols-2 gap-6">
      <Skeleton className="h-56 rounded-2xl" />
      <Skeleton className="h-56 rounded-2xl" />
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: report, isLoading: reportLoading } = useQuery({
    queryKey: ['weeklyReport'],
    queryFn: reportService.getWeeklyReport,
  });

  const { data: pendingInvites } = useQuery({
    queryKey: ['pendingInvitations'],
    queryFn: invitationService.getPendingInvitations,
  });

  const { data: rooms } = useQuery({
    queryKey: ['participatingRooms'],
    queryFn: studyRoomService.getParticipatingRooms,
  });

  if (reportLoading) {
    return <DashboardSkeleton />;
  }

  const studyHours = report?.totalStudyHours ?? 0;
  const studyHoursGoal = report?.totalStudyHours ? Math.ceil(report.totalStudyHours * 1.5) : 40;
  const points = report?.totalPoints ?? 0;
  const pointsGoal = report?.totalPoints ? Math.ceil(report.totalPoints * 1.2) : 1000;
  const consistency = report?.consistency.toFixed(2) ?? 0;
  const insights = report?.insights ?? [];
  const activities = report?.activities ?? [];
  const pendingCount = pendingInvites?.length ?? 0;
  const activeRoomCount = rooms?.length ?? 0;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Good morning, <span className="gradient-text">{user?.username ?? "there"}</span> 👋
          </h1>
          <p className="text-muted-foreground mt-1">Let's crush today's study goals</p>
        </div>
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/add-session")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-primary-foreground transition-all glow-primary"
            style={{ background: "var(--gradient-primary)" }}
          >
            <Plus className="w-4 h-4" /> Add Study Session
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/invitations")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium glass-hover"
          >
            <Mail className="w-4 h-4" /> Invitations
            {pendingCount > 0 && (
              <span className="bg-secondary text-secondary-foreground text-xs px-2 py-0.5 rounded-full">{pendingCount}</span>
            )}
          </motion.button>
        </div>
      </motion.div>

      {/* Weekly Progress */}
      <motion.div variants={item} className="glass rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <Target className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-display font-semibold text-foreground">Weekly Progress</h2>
        </div>
        <div className="flex flex-wrap justify-around gap-6">
          <CircularProgress value={studyHours} max={studyHoursGoal} label="Study Hours" sublabel={`/ ${studyHoursGoal}h`} />
          <CircularProgress value={points} max={pointsGoal} label="Points" sublabel={`/ ${pointsGoal}`} />
          <CircularProgress value={consistency} max={100} label="Consistency" sublabel="%" />
        </div>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock} label="Study Hours" value={`${studyHours}h`} color="bg-primary/15 text-primary" />
        <StatCard icon={Users} label="Active Rooms" value={String(activeRoomCount)} color="bg-accent/15 text-accent" />
        <StatCard icon={Mail} label="Pending Invites" value={String(pendingCount)} color="bg-secondary/15 text-secondary" />
        <StatCard icon={Zap} label="XP Earned" value={String(points)} color="bg-warning/15 text-warning" />
      </div>

      {/* Activity + AI Insights */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <motion.div variants={item} className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-foreground">Recent Activity</h2>
          </div>
          {activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((act, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + i * 0.1 }}
                  className="flex items-start gap-3"
                >
                  <div className="mt-0.5 text-primary">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{act.text}</p>
                    <p className="text-xs text-muted-foreground">{act.time}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No recent activity yet</p>
            </div>
          )}
        </motion.div>

        {/* AI Insights */}
        <motion.div variants={item} className="glass rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 opacity-10"
               style={{ background: "var(--gradient-primary)", borderRadius: "0 0 0 100%" }} />
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-display font-semibold text-foreground">AI Insights</h2>
          </div>
          {insights.length > 0 ? (
            <div className="space-y-3">
              {insights.map((tip, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1 + i * 0.15 }}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                  <p className="text-sm text-foreground/90">{tip}</p>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Insights will appear as you study more</p>
            </div>
          )}
          <button
            onClick={() => navigate("/ai-assistant")}
            className="mt-4 text-sm text-primary hover:underline flex items-center gap-1"
          >
            Get full analysis <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: BookOpen, label: "Start Session", desc: "Jump into a study room", gradient: "var(--gradient-primary)", to: "/rooms" },
          { icon: Users, label: "Find Study Buddy", desc: "Browse active rooms", gradient: "var(--gradient-accent)", to: "/rooms" },
          { icon: Trophy, label: "View Achievements", desc: "Check your milestones", gradient: "var(--gradient-warm)", to: "/profile" },
        ].map((action, i) => (
          <motion.button
            key={i}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(action.to)}
            className="glass-hover rounded-xl p-5 text-left group"
          >
            <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3"
                 style={{ background: action.gradient }}>
              <action.icon className="w-5 h-5 text-primary-foreground" />
            </div>
            <h3 className="font-semibold text-foreground">{action.label}</h3>
            <p className="text-sm text-muted-foreground mt-1">{action.desc}</p>
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;