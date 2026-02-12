import { motion } from "framer-motion";
import { BarChart3, TrendingUp, Calendar, Trophy, Clock, Target, Flame, Medal, Award } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/reportService";
import { Skeleton } from "@/components/ui/skeleton";

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

const Analytics = () => {
  const { data: report, isLoading } = useQuery({
    queryKey: ['weeklyReport'],
    queryFn: reportService.getWeeklyReport,
  });

  // ADD THIS QUERY
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => reportService.getLeaderBoard(10),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  const studyHours = report?.totalStudyHours ?? 0;
  const points = report?.totalPoints ?? 0;
  const consistency = report?.consistency?.toFixed(2) ?? 0;

  // HELPER FUNCTION FOR RANK MEDALS
  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Award className="w-5 h-5 text-amber-700" />;
    return <span className="w-5 h-5 flex items-center justify-center text-xs font-bold text-muted-foreground">#{rank}</span>;
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-3xl font-display font-bold text-foreground">Analytics</h1>
        <p className="text-muted-foreground mt-1">Track your progress over time</p>
      </motion.div>

      {/* Personal Stats */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Clock, label: "Study Hours", value: `${studyHours}h`, color: "bg-primary/15 text-primary" },
          { icon: Flame, label: "Consistency", value: `${consistency}%`, color: "bg-warning/15 text-warning" },
          { icon: Target, label: "Points", value: String(points), color: "bg-accent/15 text-accent" },
          { icon: Trophy, label: "Rank", value: "—", color: "bg-secondary/15 text-secondary" },
        ].map((stat, i) => (
          <div key={i} className="glass rounded-xl p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold text-foreground mt-3">{stat.value}</p>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </motion.div>

 

   

      {/* UPDATED LEADERBOARD SECTION */}
      <motion.div variants={item} className="glass rounded-2xl p-6">
        <h2 className="text-lg font-display font-semibold text-foreground mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-warning" /> Leaderboard
        </h2>
        
        {leaderboardLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : leaderboard && leaderboard.length > 0 ? (
          <div className="space-y-3">
            {leaderboard.map((user) => (
              <div 
                key={user.userId} 
                className={`flex items-center gap-4 p-4 rounded-lg transition-all ${
                  user.rank <= 3 
                    ? 'bg-gradient-to-r from-primary/10 to-transparent border border-primary/20' 
                    : 'bg-background/50 hover:bg-background/70'
                }`}
              >
                {/* Rank Icon */}
                <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center">
                  {getRankIcon(user.rank)}
                </div>
                
                {/* Username */}
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{user.username}</p>
                  <p className="text-xs text-muted-foreground">{user.duration} mins studied</p>
                </div>
                
                {/* Points */}
                <div className="text-right">
                  <p className="text-lg font-bold text-primary">{user.points}</p>
                  <p className="text-xs text-muted-foreground">points</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-24">
            <p className="text-sm text-muted-foreground">No leaderboard data available yet</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default Analytics;