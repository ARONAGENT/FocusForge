import { motion } from "framer-motion";
import { BookOpen, Clock, Youtube, FileText, Save, X, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { studySessionService } from "@/services/studySessionService";
import { toast } from "sonner";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const AddStudySession = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    subject: "",
    platform: "",
    duration: "",
    notes: ""
  });

  const addSessionMutation = useMutation({
    mutationFn: studySessionService.addSession,
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
      queryClient.invalidateQueries(['weeklyReport']);
      toast.success("Study session added successfully!");
      navigate("/dashboard");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.error?.message || 
                          error.response?.data?.message || 
                          error.message || 
                          "Failed to add study session";
      toast.error(errorMessage);
    }
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.subject.trim()) {
      toast.error("Please enter a subject");
      return;
    }
    
    if (!formData.platform.trim()) {
      toast.error("Please enter a platform");
      return;
    }
    
    if (!formData.duration || parseInt(formData.duration) <= 0) {
      toast.error("Please enter a valid duration");
      return;
    }

    // Prepare data for API
    const dataToSubmit = {
      subject: formData.subject.trim(),
      platform: formData.platform.trim(),
      duration: parseInt(formData.duration, 10),
      notes: formData.notes.trim() || undefined
    };

    addSessionMutation.mutate(dataToSubmit);
  };

  const handleCancel = () => {
    navigate("/dashboard");
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <motion.div variants={item}>
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        <h1 className="text-3xl font-display font-bold text-foreground">Add Study Session</h1>
        <p className="text-muted-foreground mt-1">Record your learning progress</p>
      </motion.div>

      {/* Form Card */}
      <motion.div variants={item} className="glass rounded-2xl p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Subject */}
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Subject / Topic
            </label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleInputChange}
              placeholder="e.g., Learn Spring Security and RBAC"
              className="w-full px-4 py-3 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
              required
            />
          </div>

          {/* Platform */}
          <div>
            <label htmlFor="platform" className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <Youtube className="w-4 h-4 text-accent" />
              Platform / Source
            </label>
            <input
              type="text"
              id="platform"
              name="platform"
              value={formData.platform}
              onChange={handleInputChange}
              placeholder="e.g., Anuj Bhaiya from Youtube"
              className="w-full px-4 py-3 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
              required
            />
          </div>

          {/* Duration */}
          <div>
            <label htmlFor="duration" className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4 text-warning" />
              Duration (minutes)
            </label>
            <input
              type="number"
              id="duration"
              name="duration"
              value={formData.duration}
              onChange={handleInputChange}
              placeholder="e.g., 60"
              min="1"
              className="w-full px-4 py-3 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
              required
            />
            {formData.duration && parseInt(formData.duration) > 0 && (
              <p className="text-xs text-muted-foreground mt-1.5">
                That's {Math.floor(parseInt(formData.duration) / 60)}h {parseInt(formData.duration) % 60}m of focused study! 🎯
              </p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-secondary" />
              Notes (Optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              placeholder="e.g., Understand Default Behaviour of Spring Security in Depth with Authorizations"
              rows={4}
              className="w-full px-4 py-3 rounded-lg bg-background/50 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Add key takeaways or important points from this session
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <motion.button
              type="submit"
              disabled={addSessionMutation.isLoading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-medium text-primary-foreground transition-all glow-primary disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Save className="w-4 h-4" />
              {addSessionMutation.isLoading ? "Saving..." : "Save Session"}
            </motion.button>
            
            <motion.button
              type="button"
              onClick={handleCancel}
              disabled={addSessionMutation.isLoading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-3 rounded-xl text-sm font-medium glass-hover text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>
        </form>
      </motion.div>

      {/* Tips Card */}
      <motion.div variants={item} className="glass rounded-xl p-5 border border-primary/20">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
          Tips for tracking your study sessions
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">•</span>
            <span>Be specific with your subject - it helps you track progress better</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">•</span>
            <span>Record sessions regularly to build consistency</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">•</span>
            <span>Add notes to remember key insights and concepts</span>
          </li>
        </ul>
      </motion.div>
    </motion.div>
  );
};

export default AddStudySession;