import { motion } from "framer-motion";
import { Edit3, Trophy, Clock, BookOpen, Flame, Star, Zap, Award, X, Save, User } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { userService } from "@/services/userService";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { toast } from "sonner";

const badgeDefinitions = [
  { icon: Flame, label: "7-Day Streak", color: "text-warning" },
  { icon: Clock, label: "100 Hours", color: "text-primary" },
  { icon: Star, label: "Top 10%", color: "text-secondary" },
  { icon: Zap, label: "Speed Learner", color: "text-accent" },
  { icon: Trophy, label: "Room Creator", color: "text-success" },
  { icon: Award, label: "Mentor", color: "text-muted-foreground" },
];

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

const Profile = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    age: "",
    goal: "",
    skills: "",
    targetJob: ""
  });

  const { data: profile, isLoading: profileLoading, isError } = useQuery({
    queryKey: ['profile'],
    queryFn: userService.getProfile,
    retry: false, // Don't retry if profile doesn't exist
    refetchOnWindowFocus: false,
  });

  // Debug: Log profile data
  useEffect(() => {
    console.log('Profile data:', profile);
    console.log('Sessions:', profile?.data?.sessions);
  }, [profile]);

  // Sync form data when profile loads
  useEffect(() => {
    // Handle both possible response structures
    const profileData = profile?.data || profile;
    
    if (profileData && profileData.age !== undefined) {
      console.log('Setting form data:', profileData);
      setFormData({
        age: profileData.age || "",
        goal: profileData.goal || "",
        skills: profileData.skills || "",
        targetJob: profileData.targetJob || ""
      });
    }
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: async (profileData) => {
      // Check if profile exists - handle both response structures
      const existingProfileData = profile?.data || profile;
      const profileExists = existingProfileData && (existingProfileData.age !== undefined || existingProfileData.goal || existingProfileData.skills);
      
      if (profileExists) {
        // Profile exists, update it
        const response = await userService.updateProfile(profileData);
        return response;
      } else {
        // Profile doesn't exist, create it
        const userId = user?.id || user?.userId;
        
        if (!userId) {
          throw new Error('User ID not found. Please log in again.');
        }
        
        const response = await userService.createProfile(userId, profileData);
        return response;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
      setIsEditing(false);
      toast.success("Profile saved successfully!");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.error?.message || 
                          error.response?.data?.message || 
                          error.message || 
                          "Failed to save profile";
      toast.error(errorMessage);
      console.error('Profile save error:', error);
    }
  });

  const handleEditClick = () => {
    const data = profile?.data || profile;
    if (data && (data.age !== undefined || data.goal || data.skills)) {
      setFormData({
        age: data.age || "",
        goal: data.goal || "",
        skills: data.skills || "",
        targetJob: data.targetJob || ""
      });
    }
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    const data = profile?.data || profile;
    if (data && (data.age !== undefined || data.goal || data.skills)) {
      setFormData({
        age: data.age || "",
        goal: data.goal || "",
        skills: data.skills || "",
        targetJob: data.targetJob || ""
      });
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Convert age to number if provided
    const dataToSubmit = {
      ...formData,
      age: formData.age ? parseInt(formData.age, 10) : undefined
    };

    updateProfileMutation.mutate(dataToSubmit);
  };

  if (profileLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </div>
    );
  }

  // Handle both possible response structures
  // If profile fetch failed (no profile exists yet), profileData will be undefined
  const profileData = profile?.data || profile;
  
  const displayName = profileData?.user?.username || user?.username || "User";
  const email = profileData?.user?.email || user?.email || "";
  const userId = profileData?.user?.id || user?.id || null;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-3xl font-display font-bold text-foreground">Profile</h1>
        <p className="text-muted-foreground mt-1">Your study identity</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div variants={item} className="glass rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold text-primary-foreground"
               style={{ background: "var(--gradient-primary)" }}>
            {initial}
          </div>
          <div className="flex-1 w-full">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-display font-bold text-foreground">{displayName}</h2>
              {!isEditing && (
                <button 
                  onClick={handleEditClick}
                  className="p-2 rounded-lg glass-hover text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-muted-foreground mt-1">{email}</p>
            {userId && (
              <p className="text-xs text-muted-foreground mt-1">User ID: {userId}</p>
            )}
            
            {/* Edit Form */}
            {isEditing ? (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="age" className="block text-sm font-medium text-foreground mb-1.5">
                      Age
                    </label>
                    <input
                      type="number"
                      id="age"
                      name="age"
                      value={formData.age}
                      onChange={handleInputChange}
                      placeholder="Enter your age"
                      className="w-full px-3 py-2 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="targetJob" className="block text-sm font-medium text-foreground mb-1.5">
                      Target Job
                    </label>
                    <input
                      type="text"
                      id="targetJob"
                      name="targetJob"
                      value={formData.targetJob}
                      onChange={handleInputChange}
                      placeholder="e.g., Backend Dev 2.0"
                      className="w-full px-3 py-2 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="goal" className="block text-sm font-medium text-foreground mb-1.5">
                    Goal
                  </label>
                  <input
                    type="text"
                    id="goal"
                    name="goal"
                    value={formData.goal}
                    onChange={handleInputChange}
                    placeholder="e.g., Crack and Get FAANG Based Company"
                    className="w-full px-3 py-2 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <div>
                  <label htmlFor="skills" className="block text-sm font-medium text-foreground mb-1.5">
                    Skills
                  </label>
                  <textarea
                    id="skills"
                    name="skills"
                    value={formData.skills}
                    onChange={handleInputChange}
                    placeholder="e.g., Spring Boot, Microservices, Docker"
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={updateProfileMutation.isLoading}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save className="w-4 h-4" />
                    {updateProfileMutation.isLoading ? "Saving..." : "Save Profile"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={updateProfileMutation.isLoading}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg glass-hover text-foreground hover:bg-background/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                {profileData && (profileData.age || profileData.goal || profileData.skills || profileData.targetJob) && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {profileData.age && <span className="text-xs px-3 py-1 rounded-full bg-primary/15 text-primary">Age: {profileData.age}</span>}
                    {profileData.targetJob && <span className="text-xs px-3 py-1 rounded-full bg-success/15 text-success">Target: {profileData.targetJob}</span>}
                    {profileData.goal && <span className="text-xs px-3 py-1 rounded-full bg-accent/15 text-accent">Goal: {profileData.goal}</span>}
                    {profileData.skills && <span className="text-xs px-3 py-1 rounded-full bg-secondary/15 text-secondary">{profileData.skills}</span>}
                  </div>
                )}
                {(!profileData || (!profileData.age && !profileData.goal && !profileData.skills && !profileData.targetJob)) && (
                  <div className="mt-3 p-3 rounded-lg bg-primary/10 border border-primary/20">
                    <p className="text-sm text-foreground font-medium">👋 Welcome! Complete your profile to get started</p>
                    <p className="text-xs text-muted-foreground mt-1">Click the edit button above to add your details</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* User Details Card */}
        {profileData && profileData.user && (
          <motion.div variants={item} className="glass rounded-2xl p-6 md:col-span-2">
            <h2 className="text-lg font-display font-semibold text-foreground mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-primary" /> User Details
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-background/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">User ID</p>
                <p className="text-sm font-semibold text-foreground">{profileData.user.id}</p>
              </div>
              <div className="p-4 rounded-lg bg-background/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Username</p>
                <p className="text-sm font-semibold text-foreground truncate" title={profileData.user.username}>
                  {profileData.user.username}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-background/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Email</p>
                <p className="text-sm font-semibold text-foreground truncate" title={profileData.user.email}>
                  {profileData.user.email}
                </p>
              </div>
              {profileData.age && (
                <div className="p-4 rounded-lg bg-background/50 border border-border">
                  <p className="text-xs text-muted-foreground mb-1">Age</p>
                  <p className="text-sm font-semibold text-foreground">{profileData.age} years</p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Achievements - placeholders until API supports it */}
        <motion.div variants={item} className="glass rounded-2xl p-6">
          <h2 className="text-lg font-display font-semibold text-foreground mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-warning" /> Achievements
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {badgeDefinitions.map((badge, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.05 }}
                className="flex flex-col items-center p-3 rounded-xl transition-all opacity-40"
              >
                <badge.icon className={`w-8 h-8 ${badge.color}`} />
                <span className="text-xs text-center mt-2 text-foreground">{badge.label}</span>
              </motion.div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">Badges unlock as you study more</p>
        </motion.div>

        {/* Recent Sessions */}
        <motion.div variants={item} className="glass rounded-2xl p-6">
          <h2 className="text-lg font-display font-semibold text-foreground mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-accent" /> Recent Sessions
          </h2>
          {profileData?.sessions && profileData.sessions.length > 0 ? (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {profileData.sessions.map((session, index) => (
                <div key={index} className="p-4 rounded-lg bg-background/50 border border-border hover:border-accent/50 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground mb-1">
                        {session.subject}
                      </p>
                      {session.platform && (
                        <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                          <span className="inline-block w-1 h-1 rounded-full bg-accent"></span>
                          {session.platform}
                        </p>
                      )}
                      {session.notes && (
                        <p className="text-xs text-muted-foreground italic line-clamp-2">
                          {session.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {session.date && (
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(session.date).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </span>
                      )}
                      {session.duration && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-accent/15 text-accent whitespace-nowrap">
                          {session.duration} min
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No sessions recorded yet</p>
              <p className="text-xs text-muted-foreground mt-1">Join a study room to start tracking</p>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Profile;