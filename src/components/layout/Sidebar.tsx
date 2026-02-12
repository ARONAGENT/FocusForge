import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Mail,
  User,
  BarChart3,
  Bot,
  Flame,
} from "lucide-react";
import { motion } from "framer-motion";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/rooms", icon: BookOpen, label: "Study Rooms" },
  { to: "/invitations", icon: Mail, label: "Invitations" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/ai-assistant", icon: Bot, label: "AI Assistant" },
  { to: "/profile", icon: User, label: "Profile" },
];

export const Sidebar = () => {
  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-sidebar border-r border-sidebar-border">
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center glow-primary"
             style={{ background: "var(--gradient-primary)" }}>
          <Flame className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">FocusForge</h1>
          <p className="text-xs text-muted-foreground">Study smarter</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 w-1 h-8 rounded-r-full bg-primary"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 mx-3 mb-4 rounded-xl glass">
        <p className="text-xs text-muted-foreground mb-1">🔥 Daily Streak</p>
        <p className="text-2xl font-display font-bold gradient-text">7 Days</p>
        <p className="text-xs text-muted-foreground mt-1">Keep it going!</p>
      </div>
    </aside>
  );
};
